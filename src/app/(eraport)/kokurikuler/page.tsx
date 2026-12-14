"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatApiErrorMessage } from "@/lib/api-error.ts";
import {
  buildKokurikulerNarrative,
  getDisplayCallName,
} from "@/lib/raport-engine.ts";
import type {
  ExtracurricularBankDTO,
  KokurikulerLevelType,
  KokurikulerProgramDTO,
  KokurikulerScoreDTO,
  SchoolSettingsDTO,
  SemesterType,
  StudentDTO,
  StudentExtracurricularDTO,
} from "@/types/raport";

interface EkskulSlot {
  slotOrder: number;
  name: string;
  predicate: "A" | "B" | "C";
  description: string;
}

function emptySlots(): EkskulSlot[] {
  return Array.from({ length: 8 }, (_, idx) => ({
    slotOrder: idx + 1,
    name: idx === 0 ? "Pramuka" : "",
    predicate: "B",
    description: "",
  }));
}

export default function KokurikulerPage() {
  const router = useRouter();
  const [students, setStudents] = useState<StudentDTO[]>([]);
  const [programs, setPrograms] = useState<KokurikulerProgramDTO[]>([]);
  const [scores, setScores] = useState<KokurikulerScoreDTO[]>([]);
  const [bank, setBank] = useState<ExtracurricularBankDTO[]>([]);
  const [dimensionOptions, setDimensionOptions] = useState<string[]>([]);
  const [programTypeOptions, setProgramTypeOptions] = useState<string[]>([]);

  const [initialLoading, setInitialLoading] = useState(true);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [semester, setSemester] = useState<SemesterType>("Ganjil");
  const [academicYear, setAcademicYear] = useState<string>("2025-2026");

  // Add Program Form
  const [progOpen, setProgOpen] = useState(false);
  const [progForm, setProgForm] = useState({
    dimension: "",
    programType: "",
    theme: "",
    aspect: "",
    criteriaVeryGood: "",
    criteriaGood: "",
    criteriaFair: "",
    criteriaPoor: "",
  });
  const [savingProg, setSavingProg] = useState(false);

  // Student Kokurikuler Score Form
  const [selectedProgramId, setSelectedProgramId] = useState<string>("");
  const [kokoDimension, setKokoDimension] = useState<string>("");
  const [kokoAspect, setKokoAspect] = useState<string>("");
  const [kokoLevel, setKokoLevel] = useState<KokurikulerLevelType>("Baik");
  const [kokoNarrative, setKokoNarrative] = useState<string>("");
  const [savingKokoScore, setSavingKokoScore] = useState(false);

  // Student Extracurriculars 1..8
  const [ekskulSlots, setEkskulSlots] = useState<EkskulSlot[]>(emptySlots);
  const [savingEkskul, setSavingEkskul] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadInitialData = useCallback(async () => {
    setInitialLoading(true);
    setLoadError(null);
    try {
      const [settingsRes, studentsRes, ekRes, koRes] = await Promise.all([
        fetch("/api/settings", { cache: "no-store" }),
        fetch("/api/students", { cache: "no-store" }),
        fetch("/api/extracurriculars", { cache: "no-store" }),
        fetch("/api/kokurikuler", { cache: "no-store" }),
      ]);
      const [settingsJson, studentsJson, ekJson, koJson] = await Promise.all([
        settingsRes.json().catch(() => null),
        studentsRes.json().catch(() => null),
        ekRes.json().catch(() => null),
        koRes.json().catch(() => null),
      ]);

      if (!studentsRes.ok || !studentsJson?.success) {
        setLoadError(
          formatApiErrorMessage(studentsJson, "Gagal memuat data murid.")
        );
        return;
      }

      const school = settingsJson?.data as SchoolSettingsDTO | undefined;
      const loadedStudents = (studentsJson.data ?? []) as StudentDTO[];
      const loadedPrograms =
        koRes.ok && koJson?.success
          ? ((koJson.data?.programs ?? []) as KokurikulerProgramDTO[])
          : [];
      const loadedDimensions =
        koRes.ok && koJson?.success
          ? ((koJson.data?.dimensions ?? []) as string[])
          : [];
      const loadedTypes =
        koRes.ok && koJson?.success
          ? ((koJson.data?.programTypes ?? []) as string[])
          : [];
      const loadedBank =
        ekRes.ok && ekJson?.success
          ? ((ekJson.data?.bank ?? []) as ExtracurricularBankDTO[])
          : [];

      setStudents(loadedStudents);
      setPrograms(loadedPrograms);
      setDimensionOptions(loadedDimensions);
      setProgramTypeOptions(loadedTypes);
      setBank(loadedBank);
      setSelectedStudentId(loadedStudents[0] ? String(loadedStudents[0].id) : "");
      setSemester(school?.activeSemester === "Genap" ? "Genap" : "Ganjil");
      setAcademicYear(school?.academicYear || "2025-2026");

      setProgForm((prev) => ({
        ...prev,
        dimension: prev.dimension || loadedDimensions[0] || "",
        programType: prev.programType || loadedTypes[0] || "",
      }));

      if (loadedPrograms[0]) {
        setSelectedProgramId(String(loadedPrograms[0].id));
        setKokoDimension(loadedPrograms[0].dimension);
        setKokoAspect(loadedPrograms[0].aspect);
      } else if (loadedDimensions[0]) {
        setKokoDimension(loadedDimensions[0]);
      }

      setInitialLoaded(true);
    } catch {
      setLoadError("Terjadi kesalahan jaringan saat memuat data kokurikuler.");
    } finally {
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  const selectedStudent = useMemo(
    () => students.find((s) => String(s.id) === selectedStudentId) ?? null,
    [students, selectedStudentId]
  );

  const studentKokoScores = useMemo(
    () =>
      scores.filter(
        (s) =>
          String(s.studentId) === selectedStudentId &&
          s.semester === semester &&
          s.academicYear === academicYear
      ),
    [scores, selectedStudentId, semester, academicYear]
  );

  // Load Ekstrakurikuler & Kokurikuler when student/semester changes
  useEffect(() => {
    if (!initialLoaded || !selectedStudentId || academicYear.trim().length < 4)
      return;
    let cancelled = false;
    setKokoNarrative("");

    const loadData = async () => {
      try {
        const params = new URLSearchParams({
          studentId: selectedStudentId,
          semester,
          academicYear: academicYear.trim(),
        });
        const [ekRes, koRes] = await Promise.all([
          fetch(`/api/extracurriculars?${params.toString()}`, {
            cache: "no-store",
          }),
          fetch(`/api/kokurikuler?${params.toString()}`, {
            cache: "no-store",
          }),
        ]);
        const [ekJson, koJson] = await Promise.all([
          ekRes.json().catch(() => null),
          koRes.json().catch(() => null),
        ]);
        if (!cancelled) {
          if (ekRes.ok && ekJson?.success) {
            const nextSlots = emptySlots();
            const items = (ekJson.data.items ??
              []) as StudentExtracurricularDTO[];
            if (items.length > 0) {
              for (const item of items) {
                const idx = Math.max(0, Math.min(7, item.slotOrder - 1));
                nextSlots[idx] = {
                  slotOrder: idx + 1,
                  name: item.name,
                  predicate:
                    item.predicate === "A" || item.predicate === "C"
                      ? item.predicate
                      : "B",
                  description: item.description,
                };
              }
            }
            setEkskulSlots(nextSlots);
          }
          if (koRes.ok && koJson?.success && koJson.data?.scores) {
            setScores(koJson.data.scores as KokurikulerScoreDTO[]);
          }
        }
      } catch {
        // Silent fallback
      }
    };
    void loadData();
    return () => {
      cancelled = true;
    };
  }, [initialLoaded, selectedStudentId, semester, academicYear]);

  const handleAddProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProg(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/kokurikuler", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...progForm,
          sortOrder: programs.length + 1,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setFeedback({
          type: "error",
          text: formatApiErrorMessage(
            json,
            "Gagal menambah program kokurikuler."
          ),
        });
        return;
      }
      const created: KokurikulerProgramDTO = json.data;
      setPrograms((prev) => [...prev, created]);
      setSelectedProgramId(String(created.id));
      setKokoDimension(created.dimension);
      setKokoAspect(created.aspect);
      setProgOpen(false);
      setProgForm({
        dimension: dimensionOptions[0] ?? "",
        programType: programTypeOptions[0] ?? "",
        theme: "",
        aspect: "",
        criteriaVeryGood: "",
        criteriaGood: "",
        criteriaFair: "",
        criteriaPoor: "",
      });
      setFeedback({
        type: "success",
        text: "Program kokurikuler baru berhasil ditambahkan.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Gagal menyimpan program kokurikuler.",
      });
    } finally {
      setSavingProg(false);
    }
  };

  const handleDeleteProgram = async (id: number) => {
    setFeedback(null);
    try {
      const res = await fetch(`/api/kokurikuler?id=${id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setFeedback({
          type: "error",
          text: formatApiErrorMessage(
            json,
            "Gagal menghapus program kokurikuler."
          ),
        });
        return;
      }
      const nextPrograms = programs.filter((p) => p.id !== id);
      setPrograms(nextPrograms);
      if (String(id) === selectedProgramId) {
        setSelectedProgramId(nextPrograms[0] ? String(nextPrograms[0].id) : "");
      }
      setFeedback({
        type: "success",
        text: json.message ?? "Program kokurikuler berhasil dihapus.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menghapus program kokurikuler.",
      });
    }
  };

  const handleDeleteKokoScore = async (scoreId: number) => {
    setFeedback(null);
    try {
      const res = await fetch(`/api/kokurikuler?scoreId=${scoreId}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setFeedback({
          type: "error",
          text: formatApiErrorMessage(
            json,
            "Gagal menghapus capaian kokurikuler."
          ),
        });
        return;
      }
      setScores((prev) => prev.filter((s) => s.id !== scoreId));
      setFeedback({
        type: "success",
        text: json.message ?? "Capaian kokurikuler murid berhasil dihapus.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menghapus capaian kokurikuler.",
      });
    }
  };

  const handleSaveKokoScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) return;
    setSavingKokoScore(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/kokurikuler", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: Number(selectedStudentId),
          programId: selectedProgramId ? Number(selectedProgramId) : null,
          semester,
          academicYear: academicYear.trim(),
          dimension: kokoDimension,
          aspect: kokoAspect,
          level: kokoLevel,
          narrative: kokoNarrative,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setFeedback({
          type: "error",
          text: formatApiErrorMessage(
            json,
            "Gagal menyimpan capaian kokurikuler."
          ),
        });
        return;
      }
      const saved: KokurikulerScoreDTO = json.data;
      setScores((prev) => {
        const idx = prev.findIndex((s) => s.id === saved.id);
        if (idx >= 0) {
          return prev.map((s) => (s.id === saved.id ? saved : s));
        }
        return [...prev, saved];
      });
      setKokoNarrative(saved.narrative);
      setFeedback({
        type: "success",
        text: "Capaian kokurikuler murid berhasil disimpan.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Gagal menyimpan capaian kokurikuler murid.",
      });
    } finally {
      setSavingKokoScore(false);
    }
  };

  const handleSaveEkskul = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) return;
    setSavingEkskul(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/extracurriculars", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: Number(selectedStudentId),
          semester,
          academicYear: academicYear.trim(),
          items: ekskulSlots,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setFeedback({
          type: "error",
          text: formatApiErrorMessage(
            json,
            "Gagal menyimpan data ekstrakurikuler."
          ),
        });
        return;
      }
      setFeedback({
        type: "success",
        text: "Daftar ekstrakurikuler murid (1–8) berhasil disimpan.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menyimpan ekstrakurikuler.",
      });
    } finally {
      setSavingEkskul(false);
    }
  };

  const applyBankTemplate = (slotIndex: number, name: string, pred: string) => {
    const match =
      bank.find(
        (b) =>
          b.name.toLowerCase() === name.toLowerCase() && b.predicate === pred
      ) ?? bank.find((b) => b.name.toLowerCase() === name.toLowerCase());

    const callName = selectedStudent
      ? getDisplayCallName(selectedStudent.name, selectedStudent.nickname)
      : "Ananda";

    const desc = match
      ? match.description.replace(/\[Nama Siswa\]/gi, callName)
      : `Ananda ${callName} menunjukkan capaian ${
          pred === "A" ? "sangat baik" : pred === "B" ? "baik" : "cukup baik"
        } dalam kegiatan ${name}.`;

    setEkskulSlots((prev) =>
      prev.map((slot, idx) =>
        idx === slotIndex ? { ...slot, description: desc } : slot
      )
    );
  };

  if (initialLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 bg-white border border-neutral-200 rounded-xl" />
        <div className="h-96 bg-white border border-neutral-200 rounded-xl" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="bg-white border border-red-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2.5 text-sm text-red-900">
          <i
            className="fa-solid fa-circle-exclamation text-red-700"
            aria-hidden="true"
          />
          <span>{loadError}</span>
        </div>
        <button
          type="button"
          onClick={() => void loadInitialData()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 cursor-pointer"
        >
          <i className="fa-solid fa-rotate-right" aria-hidden="true" />
          <span>Muat Ulang</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 rounded-lg border text-sm flex items-center justify-between gap-4 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-red-50 border-red-200 text-red-900"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <i
              className={
                feedback.type === "success"
                  ? "fa-solid fa-circle-check text-emerald-700"
                  : "fa-solid fa-circle-exclamation text-red-700"
              }
              aria-hidden="true"
            />
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs opacity-75 hover:opacity-100 cursor-pointer"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-neutral-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-6">
          <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
            Pilih Murid
          </label>
          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — {s.className} ({s.nis})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
            Semester
          </label>
          <select
            value={semester}
            onChange={(e) =>
              setSemester(e.target.value === "Genap" ? "Genap" : "Ganjil")
            }
            className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
          >
            <option value="Ganjil">1 (Ganjil)</option>
            <option value="Genap">2 (Genap)</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
            Tahun Pelajaran
          </label>
          <input
            type="text"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
          />
        </div>
      </div>

      {/* Bagian 1: Program & Capaian Kokurikuler */}
      <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200">
          <div>
            <h2 className="text-base font-bold text-neutral-900">
              1. Program &amp; Capaian Kokurikuler (8 Dimensi Lulusan)
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Menggantikan sheet Program Kokurikuler &amp; narasi otomatis pada
              Rapor Semester 1 dan 2.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setProgOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 cursor-pointer shrink-0"
          >
            <i className="fa-solid fa-plus" aria-hidden="true" />
            <span>
              {progOpen ? "Tutup Form Program" : "Tambah Program Kokurikuler"}
            </span>
          </button>
        </div>

        {progOpen && (
          <form
            onSubmit={handleAddProgram}
            className="bg-neutral-50 border border-neutral-200 rounded-lg p-4 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Dimensi Lulusan *
                </label>
                <select
                  value={progForm.dimension}
                  onChange={(e) =>
                    setProgForm({ ...progForm, dimension: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-200 rounded-lg"
                >
                  {dimensionOptions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Jenis Kokurikuler
                </label>
                <select
                  value={progForm.programType}
                  onChange={(e) =>
                    setProgForm({ ...progForm, programType: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-200 rounded-lg"
                >
                  {programTypeOptions.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Tema
                </label>
                <input
                  type="text"
                  value={progForm.theme}
                  onChange={(e) =>
                    setProgForm({ ...progForm, theme: e.target.value })
                  }
                  placeholder="Gaya Hidup Berkelanjutan"
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-200 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Aspek yang Dinilai *
                </label>
                <input
                  type="text"
                  required
                  value={progForm.aspect}
                  onChange={(e) =>
                    setProgForm({ ...progForm, aspect: e.target.value })
                  }
                  placeholder="kedisiplinan beribadah dan kepedulian terhadap lingkungan sekolah"
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-200 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProg}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 cursor-pointer"
              >
                {savingProg ? "Menyimpan..." : "Simpan Program"}
              </button>
            </div>
          </form>
        )}

        {programs.length > 0 && (
          <div className="space-y-2">
            {programs.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 border border-neutral-200 rounded-lg text-xs"
              >
                <div>
                  <span className="font-semibold text-neutral-900">
                    {p.dimension}
                  </span>{" "}
                  <span className="text-neutral-500">
                    · {p.programType} {p.theme ? `(${p.theme})` : ""}
                  </span>
                  <p className="text-neutral-600 mt-0.5">{p.aspect}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteProgram(p.id)}
                  className="text-neutral-400 hover:text-red-700 cursor-pointer"
                  title="Hapus program"
                >
                  <i
                    className="fa-solid fa-trash text-[11px]"
                    aria-hidden="true"
                  />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Input Capaian Kokurikuler Murid */}
        <form
          onSubmit={handleSaveKokoScore}
          className="pt-4 border-t border-neutral-200 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {programs.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Pilih Program Terdaftar
                </label>
                <select
                  value={selectedProgramId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    setSelectedProgramId(pid);
                    const found = programs.find((p) => String(p.id) === pid);
                    if (found) {
                      setKokoDimension(found.dimension);
                      setKokoAspect(found.aspect);
                    }
                  }}
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg"
                >
                  <option value="">-- Custom --</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.dimension}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Dimensi
              </label>
              <select
                value={kokoDimension}
                onChange={(e) => setKokoDimension(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg"
              >
                {dimensionOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Tingkat Capaian
              </label>
              <select
                value={kokoLevel}
                onChange={(e) =>
                  setKokoLevel(e.target.value as KokurikulerLevelType)
                }
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg"
              >
                <option value="Sangat Baik">Sangat Baik</option>
                <option value="Baik">Baik</option>
                <option value="Cukup">Cukup</option>
                <option value="Kurang">Kurang</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Aspek / Deskripsi Singkat
              </label>
              <input
                type="text"
                value={kokoAspect}
                onChange={(e) => setKokoAspect(e.target.value)}
                placeholder="kebiasaan baik dan kolaborasi"
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-neutral-700">
                  Narasi Kokurikuler Rapor
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const callName = selectedStudent
                      ? getDisplayCallName(
                          selectedStudent.name,
                          selectedStudent.nickname
                        )
                      : "Peserta Didik";
                    setKokoNarrative(
                      buildKokurikulerNarrative({
                        studentCallName: callName,
                        dimension: kokoDimension,
                        level: kokoLevel,
                        aspect: kokoAspect,
                      })
                    );
                  }}
                  className="text-xs font-semibold text-blue-800 hover:underline cursor-pointer"
                >
                  Buat Narasi Otomatis
                </button>
              </div>
              <textarea
                rows={2}
                value={kokoNarrative}
                onChange={(e) => setKokoNarrative(e.target.value)}
                placeholder="Kosongkan untuk mengisi otomatis saat disimpan..."
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingKokoScore}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 disabled:opacity-60 cursor-pointer"
            >
              <i className="fa-solid fa-floppy-disk" aria-hidden="true" />
              <span>
                {savingKokoScore
                  ? "Menyimpan..."
                  : "Simpan Capaian Kokurikuler"}
              </span>
            </button>
          </div>
        </form>

        {studentKokoScores.length > 0 && (
          <div className="pt-3 border-t border-neutral-100 space-y-2">
            <h3 className="text-xs font-semibold text-neutral-700">
              Capaian Kokurikuler Tersimpan ({selectedStudent?.name})
            </h3>
            {studentKokoScores.map((sc) => (
              <div
                key={sc.id}
                className="p-3 rounded-lg bg-neutral-50 border border-neutral-200 text-xs flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-neutral-900">
                    {sc.dimension} — {sc.level}
                  </p>
                  <p className="text-neutral-700 mt-1">{sc.narrative}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProgramId(
                        sc.programId ? String(sc.programId) : ""
                      );
                      setKokoDimension(sc.dimension);
                      setKokoAspect(sc.aspect);
                      setKokoLevel(sc.level);
                      setKokoNarrative(sc.narrative);
                    }}
                    className="px-2 py-1 text-[11px] font-medium rounded border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                    title="Muat ke form"
                  >
                    <i
                      className="fa-solid fa-pen-to-square"
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteKokoScore(sc.id)}
                    className="px-2 py-1 text-[11px] font-medium rounded border border-neutral-200 bg-white text-red-700 hover:bg-red-50 cursor-pointer"
                    title="Hapus capaian kokurikuler"
                  >
                    <i className="fa-solid fa-trash" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bagian 2: Ekstrakurikuler 1-8 (Wajib + Pilihan 1-7) */}
      <form
        onSubmit={handleSaveEkskul}
        className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5"
      >
        <div className="pb-4 border-b border-neutral-200">
          <h2 className="text-base font-bold text-neutral-900">
            2. Ekstrakurikuler Murid (Slot 1–8 · Wajib &amp; Pilihan)
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Pilih nama kegiatan &amp; predikat, lalu klik Template Deskripsi
            untuk mengisi narasi dari bank `Deskripsi Ekstrakurikuler.xlsx`.
          </p>
        </div>

        <div className="space-y-3">
          {ekskulSlots.map((slot, idx) => (
            <div
              key={slot.slotOrder}
              className="grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 rounded-lg border border-neutral-200 bg-neutral-50/50 items-start"
            >
              <div className="lg:col-span-3">
                <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                  {idx === 0
                    ? "1. Ekskul Wajib"
                    : `${slot.slotOrder}. Pilihan ${idx}`}
                </label>
                <input
                  type="text"
                  list="ekskul-bank-names"
                  value={slot.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEkskulSlots((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, name: val } : item
                      )
                    );
                  }}
                  placeholder="Contoh: Pramuka, Banjari, Karate..."
                  className="w-full px-3 py-1.5 text-xs sm:text-sm bg-white border border-neutral-200 rounded-lg"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                  Predikat
                </label>
                <select
                  value={slot.predicate}
                  onChange={(e) => {
                    const pred =
                      e.target.value === "A" || e.target.value === "C"
                        ? e.target.value
                        : "B";
                    setEkskulSlots((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, predicate: pred } : item
                      )
                    );
                  }}
                  className="w-full px-3 py-1.5 text-xs sm:text-sm bg-white border border-neutral-200 rounded-lg"
                >
                  <option value="A">A (Sangat Baik)</option>
                  <option value="B">B (Baik)</option>
                  <option value="C">C (Cukup Baik)</option>
                </select>
              </div>

              <div className="lg:col-span-7 space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-neutral-600">
                    Keterangan Rapor
                  </label>
                  {slot.name && (
                    <button
                      type="button"
                      onClick={() =>
                        applyBankTemplate(idx, slot.name, slot.predicate)
                      }
                      className="text-[11px] font-semibold text-blue-800 hover:underline cursor-pointer"
                    >
                      Isi dari Bank Deskripsi
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={slot.description}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEkskulSlots((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, description: val } : item
                      )
                    );
                  }}
                  placeholder="Narasi capaian kegiatan ekstrakurikuler..."
                  className="w-full px-3 py-1.5 text-xs sm:text-sm bg-white border border-neutral-200 rounded-lg"
                />
              </div>
            </div>
          ))}
        </div>

        <datalist id="ekskul-bank-names">
          {Array.from(new Set(bank.map((b) => b.name))).map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingEkskul}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 disabled:opacity-60 cursor-pointer"
          >
            <i className="fa-solid fa-floppy-disk" aria-hidden="true" />
            <span>
              {savingEkskul ? "Menyimpan..." : "Simpan Ekstrakurikuler (1–8)"}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
