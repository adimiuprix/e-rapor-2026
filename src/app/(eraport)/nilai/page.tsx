"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatApiErrorMessage } from "@/lib/api-error.ts";
import {
  buildCompetencyDescription,
  computeTpScore,
  getDisplayCallName,
  normalizeReligion,
  parseGradeLevel,
  scoreToPredicate,
} from "@/lib/raport-engine.ts";
import type {
  AttendanceSummaryDTO,
  GradeDTO,
  LearningObjectiveDTO,
  SchoolSettingsDTO,
  SemesterType,
  StudentDTO,
  SubjectDTO,
  TpGradeDTO,
} from "@/types/raport";

interface TpRowState {
  tpNumber: number;
  dailyScore: string;
  finalExamScore: string;
}

function createEmptyTpRows(): TpRowState[] {
  return Array.from({ length: 10 }, (_, i) => ({
    tpNumber: i + 1,
    dailyScore: "",
    finalExamScore: "",
  }));
}

function GradesSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-24 bg-white border border-neutral-200 rounded-xl" />
      <div className="h-96 bg-white border border-neutral-200 rounded-xl" />
    </div>
  );
}

function GradesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialStudentParam = searchParams.get("studentId");
  const initialStudentId = initialStudentParam
    ? Number(initialStudentParam)
    : undefined;

  const [students, setStudents] = useState<StudentDTO[]>([]);
  const [subjects, setSubjects] = useState<SubjectDTO[]>([]);
  const [grades, setGrades] = useState<GradeDTO[]>([]);
  const gradesRef = useRef<GradeDTO[]>([]);

  const [initialLoading, setInitialLoading] = useState(true);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [semester, setSemester] = useState<SemesterType>("Ganjil");
  const [academicYear, setAcademicYear] = useState<string>("2025-2026");
  const [selectedSubjectCode, setSelectedSubjectCode] = useState<string>("AGM");

  // TP Matrix state
  const [tpRows, setTpRows] = useState<TpRowState[]>(createEmptyTpRows);
  const [tpCatalog, setTpCatalog] = useState<LearningObjectiveDTO[]>([]);
  const [kktpMin, setKktpMin] = useState<string>("70");
  const [kktpMax, setKktpMax] = useState<string>("85");
  const [customNotes, setCustomNotes] = useState<string>("");
  const [loadingTpMatrix, setLoadingTpMatrix] = useState(false);
  const [savingTp, setSavingTp] = useState(false);

  // Attendance, Homeroom Notes, Parent Response, Promotion Status
  const [sickDays, setSickDays] = useState<string>("0");
  const [permitDays, setPermitDays] = useState<string>("0");
  const [absentDays, setAbsentDays] = useState<string>("0");
  const [extracurricular, setExtracurricular] = useState<string>("");
  const [homeroomNotes, setHomeroomNotes] = useState<string>("");
  const [parentResponse, setParentResponse] = useState<string>("");
  const [promotionStatus, setPromotionStatus] = useState<string>("");
  const [promotionTargetClass, setPromotionTargetClass] = useState<string>("");
  const [savingAttendance, setSavingAttendance] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    gradesRef.current = grades;
  }, [grades]);

  const loadInitialData = useCallback(async () => {
    setInitialLoading(true);
    setLoadError(null);
    try {
      const [settingsRes, studentsRes, subjectsRes, gradesRes] =
        await Promise.all([
          fetch("/api/settings", { cache: "no-store" }),
          fetch("/api/students", { cache: "no-store" }),
          fetch("/api/subjects", { cache: "no-store" }),
          fetch("/api/grades", { cache: "no-store" }),
        ]);

      const [settingsJson, studentsJson, subjectsJson, gradesJson] =
        await Promise.all([
          settingsRes.json().catch(() => null),
          studentsRes.json().catch(() => null),
          subjectsRes.json().catch(() => null),
          gradesRes.json().catch(() => null),
        ]);

      if (!studentsRes.ok || !studentsJson?.success) {
        setLoadError(
          formatApiErrorMessage(studentsJson, "Gagal memuat data murid.")
        );
        return;
      }
      if (!subjectsRes.ok || !subjectsJson?.success) {
        setLoadError(
          formatApiErrorMessage(
            subjectsJson,
            "Gagal memuat daftar mata pelajaran."
          )
        );
        return;
      }

      const school = settingsJson?.data as SchoolSettingsDTO | undefined;
      const loadedStudents = (studentsJson.data ?? []) as StudentDTO[];
      const loadedSubjects = (subjectsJson.data ?? []) as SubjectDTO[];
      const loadedGrades =
        gradesRes.ok && gradesJson?.success
          ? ((gradesJson.data ?? []) as GradeDTO[])
          : [];

      const active = loadedSubjects.filter((s) => s.isActive);
      const validRequestedStudentId =
        initialStudentId &&
        Number.isInteger(initialStudentId) &&
        loadedStudents.some((s) => s.id === initialStudentId)
          ? String(initialStudentId)
          : loadedStudents[0]
            ? String(loadedStudents[0].id)
            : "";

      setStudents(loadedStudents);
      setSubjects(loadedSubjects);
      setGrades(loadedGrades);
      gradesRef.current = loadedGrades;
      setSelectedStudentId(validRequestedStudentId);
      setSemester(school?.activeSemester === "Genap" ? "Genap" : "Ganjil");
      setAcademicYear(school?.academicYear || "2025-2026");
      setSelectedSubjectCode(
        active[0]?.code ?? loadedSubjects[0]?.code ?? "AGM"
      );
      setInitialLoaded(true);
    } catch {
      setLoadError("Terjadi kesalahan jaringan saat memuat data penilaian.");
    } finally {
      setInitialLoading(false);
    }
  }, [initialStudentId]);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  const selectedStudent = useMemo(
    () => students.find((s) => String(s.id) === selectedStudentId) ?? null,
    [students, selectedStudentId]
  );

  const selectedSubject = useMemo(
    () =>
      subjects.find((s) => s.code === selectedSubjectCode) ??
      subjects[0] ??
      null,
    [subjects, selectedSubjectCode]
  );

  const filteredGrades = useMemo(() => {
    if (!selectedStudentId) return [];
    return grades.filter(
      (g) =>
        String(g.studentId) === selectedStudentId &&
        g.semester === semester &&
        g.academicYear === academicYear
    );
  }, [grades, selectedStudentId, semester, academicYear]);

  const studentAverage = useMemo(() => {
    if (filteredGrades.length === 0) return 0;
    const total = filteredGrades.reduce((acc, g) => acc + g.finalScore, 0);
    return Math.round((total / filteredGrades.length) * 10) / 10;
  }, [filteredGrades]);

  // Load Attendance & Notes
  useEffect(() => {
    if (!initialLoaded || !selectedStudentId || academicYear.trim().length < 4)
      return;
    let cancelled = false;
    const loadAttendance = async () => {
      try {
        const params = new URLSearchParams({
          studentId: selectedStudentId,
          semester,
          academicYear: academicYear.trim(),
        });
        const res = await fetch(`/api/attendance?${params.toString()}`, {
          cache: "no-store",
        });
        const json = await res.json().catch(() => null);
        if (!cancelled && res.ok && json?.success && json.data) {
          const data: AttendanceSummaryDTO = json.data;
          setSickDays(String(data.sickDays));
          setPermitDays(String(data.permitDays));
          setAbsentDays(String(data.absentDays));
          setExtracurricular(data.extracurricular);
          setHomeroomNotes(data.homeroomNotes);
          setParentResponse(data.parentResponse || "");
          setPromotionStatus(data.promotionStatus || "");
          setPromotionTargetClass(data.promotionTargetClass || "");
        }
      } catch {
        // Silent fallback
      }
    };
    void loadAttendance();
    return () => {
      cancelled = true;
    };
  }, [initialLoaded, selectedStudentId, semester, academicYear]);

  // Load TP Descriptions & TP Scores for selected Student + Subject
  useEffect(() => {
    if (
      !initialLoaded ||
      !selectedStudent ||
      !selectedSubjectCode ||
      academicYear.trim().length < 4
    ) {
      return;
    }
    let cancelled = false;
    setConfirmDeleteId(null);

    const loadTpData = async () => {
      setLoadingTpMatrix(true);
      try {
        const gradeLevel = parseGradeLevel(selectedStudent.className);
        const religionKey =
          selectedSubjectCode === "AGM"
            ? normalizeReligion(selectedStudent.religion)
            : "";

        const [tpRes, scoreRes] = await Promise.all([
          fetch(
            `/api/tp?${new URLSearchParams({
              subjectCode: selectedSubjectCode,
              gradeLevel: String(gradeLevel),
              semester,
              religion: religionKey,
            }).toString()}`,
            { cache: "no-store" }
          ),
          fetch(
            `/api/tp-grades?${new URLSearchParams({
              studentId: String(selectedStudent.id),
              subjectCode: selectedSubjectCode,
              semester,
              academicYear,
            }).toString()}`,
            { cache: "no-store" }
          ),
        ]);

        const [tpJson, scoreJson] = await Promise.all([
          tpRes.json().catch(() => null),
          scoreRes.json().catch(() => null),
        ]);

        if (!cancelled) {
          if (tpRes.ok && tpJson?.success) {
            setTpCatalog(tpJson.data as LearningObjectiveDTO[]);
          }
          const rows = createEmptyTpRows();
          if (scoreRes.ok && scoreJson?.success) {
            for (const item of scoreJson.data as TpGradeDTO[]) {
              if (item.tpNumber >= 1 && item.tpNumber <= 10) {
                rows[item.tpNumber - 1] = {
                  tpNumber: item.tpNumber,
                  dailyScore: String(item.dailyScore),
                  finalExamScore: String(item.finalExamScore),
                };
              }
            }
          }
          setTpRows(rows);

          const existingGrade = gradesRef.current.find(
            (g) =>
              g.studentId === selectedStudent.id &&
              g.subjectCode === selectedSubjectCode &&
              g.semester === semester &&
              g.academicYear === academicYear.trim()
          );
          if (existingGrade) {
            setKktpMin(String(existingGrade.kktpMin || 70));
            setKktpMax(String(existingGrade.kktpMax || 85));
            setCustomNotes(existingGrade.notes || "");
          } else {
            setKktpMin(String(selectedSubject?.defaultKktpMin ?? 70));
            setKktpMax(String(selectedSubject?.defaultKktpMax ?? 85));
            setCustomNotes("");
          }
        }
      } catch {
        // Silent
      } finally {
        if (!cancelled) setLoadingTpMatrix(false);
      }
    };

    void loadTpData();
    return () => {
      cancelled = true;
    };
  }, [
    initialLoaded,
    selectedStudent,
    selectedSubjectCode,
    semester,
    academicYear,
    selectedSubject,
  ]);

  // Live Excel V1.4 calculation preview
  const liveComputation = useMemo(() => {
    const minThreshold = Number(kktpMin) || 70;
    const maxThreshold = Number(kktpMax) || 85;
    const computed = tpRows.map((row) => {
      const hasInput =
        row.dailyScore.trim() !== "" || row.finalExamScore.trim() !== "";
      const daily = Number(row.dailyScore) || 0;
      const exam = Number(row.finalExamScore) || 0;
      const tpFinal = hasInput ? computeTpScore(daily, exam) : 0;
      const desc =
        tpCatalog.find((t) => t.tpNumber === row.tpNumber)?.description ||
        `tujuan pembelajaran ${row.tpNumber}`;
      return {
        tpNumber: row.tpNumber,
        hasInput,
        daily,
        exam,
        tpFinal,
        description: desc,
      };
    });

    const active = computed.filter((c) => c.hasInput);
    const finalScore =
      active.length > 0
        ? Math.round(
            active.reduce((s, c) => s + c.tpFinal, 0) / active.length
          )
        : 0;
    const predicate = scoreToPredicate(finalScore);
    const callName = selectedStudent
      ? getDisplayCallName(selectedStudent.name, selectedStudent.nickname)
      : "Peserta Didik";

    const autoDescription = buildCompetencyDescription({
      studentCallName: callName,
      kktpMin: minThreshold,
      kktpMax: maxThreshold,
      items: active.map((a) => ({
        tpNumber: a.tpNumber,
        tpFinalScore: a.tpFinal,
        description: a.description,
      })),
    });

    return {
      computed,
      activeCount: active.length,
      finalScore,
      predicate,
      autoDescription,
    };
  }, [tpRows, tpCatalog, kktpMin, kktpMax, selectedStudent]);

  const handleSaveTpGrades = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) return;
    const activeItems = liveComputation.computed
      .filter((c) => c.hasInput)
      .map((c) => ({
        tpNumber: c.tpNumber,
        dailyScore: Math.max(0, Math.min(100, c.daily)),
        finalExamScore: Math.max(0, Math.min(100, c.exam)),
      }));

    if (activeItems.length === 0) {
      setFeedback({
        type: "error",
        text: "Isi minimal satu nilai TP (Sumatif Harian atau Akhir) sebelum menyimpan.",
      });
      return;
    }

    setSavingTp(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/tp-grades", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: Number(selectedStudentId),
          subjectCode: selectedSubjectCode,
          semester,
          academicYear,
          kktpMin: Number(kktpMin) || 70,
          kktpMax: Number(kktpMax) || 85,
          customNotes: customNotes.trim() || undefined,
          items: activeItems,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setFeedback({
          type: "error",
          text: formatApiErrorMessage(json, "Gagal menyimpan nilai TP."),
        });
        return;
      }

      const savedSummary: GradeDTO = json.data.summaryGrade;
      setGrades((prev) => {
        const exists = prev.some((g) => g.id === savedSummary.id);
        if (exists) {
          return prev.map((g) => (g.id === savedSummary.id ? savedSummary : g));
        }
        return [...prev, savedSummary];
      });

      setCustomNotes(savedSummary.notes);
      setFeedback({
        type: "success",
        text: `Nilai TP & deskripsi KKTP ${selectedSubject?.name ?? selectedSubjectCode} berhasil disimpan (Nilai Rapor: ${savedSummary.finalScore}).`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menyimpan nilai TP.",
      });
    } finally {
      setSavingTp(false);
    }
  };

  const handleDeleteGrade = async (id: number) => {
    setFeedback(null);
    const targetGrade = grades.find((g) => g.id === id);
    try {
      const res = await fetch(`/api/grades/${id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setFeedback({
          type: "error",
          text: formatApiErrorMessage(json, "Gagal menghapus nilai."),
        });
        return;
      }
      setGrades((prev) => prev.filter((g) => g.id !== id));
      if (targetGrade && targetGrade.subjectCode === selectedSubjectCode) {
        setTpRows(createEmptyTpRows());
        setCustomNotes("");
      }
      setConfirmDeleteId(null);
      setFeedback({
        type: "success",
        text: json.message ?? "Nilai mata pelajaran berhasil dihapus.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menghapus nilai.",
      });
    }
  };

  const handleSaveAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) return;
    setSavingAttendance(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/attendance", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: Number(selectedStudentId),
          semester,
          academicYear: academicYear.trim(),
          sickDays: Number(sickDays) || 0,
          permitDays: Number(permitDays) || 0,
          absentDays: Number(absentDays) || 0,
          homeroomNotes,
          extracurricular,
          parentResponse,
          promotionStatus,
          promotionTargetClass,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setFeedback({
          type: "error",
          text: formatApiErrorMessage(
            json,
            "Gagal menyimpan kehadiran & catatan."
          ),
        });
        return;
      }
      setFeedback({
        type: "success",
        text:
          json.message ??
          "Kehadiran, catatan wali kelas, dan status kenaikan kelas tersimpan.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menyimpan catatan.",
      });
    } finally {
      setSavingAttendance(false);
    }
  };

  if (initialLoading) {
    return <GradesSkeleton />;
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

  if (students.length === 0) {
    return (
      <div className="bg-white border border-neutral-200 rounded-xl p-12 text-center">
        <div className="w-11 h-11 rounded-lg bg-neutral-100 text-neutral-500 flex items-center justify-center mx-auto mb-4">
          <i className="fa-solid fa-user-graduate" aria-hidden="true" />
        </div>
        <h2 className="text-base font-bold text-neutral-900 mb-1">
          Data murid belum tersedia
        </h2>
        <p className="text-sm text-neutral-600 mb-6">
          Tambahkan data murid atau import workbook Excel V1.4 terlebih dahulu.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/import"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50"
          >
            <i
              className="fa-solid fa-file-excel text-emerald-700"
              aria-hidden="true"
            />
            <span>Import Excel</span>
          </Link>
          <Link
            href="/murid"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900"
          >
            <i className="fa-solid fa-plus" aria-hidden="true" />
            <span>Input Data Murid</span>
          </Link>
        </div>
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
        <div className="md:col-span-5">
          <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
            Pilih Murid (Agama: {selectedStudent?.religion || "Islam"})
          </label>
          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — {s.className} ({s.religion})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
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

        <div className="md:col-span-2">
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

        <div className="md:col-span-3 flex justify-end">
          {selectedStudent && (
            <Link
              href={`/raport/${selectedStudent.id}?semester=${semester}&academicYear=${encodeURIComponent(academicYear)}`}
              className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-blue-800 text-blue-800 hover:bg-blue-50 transition-colors whitespace-nowrap"
            >
              <i className="fa-solid fa-print" aria-hidden="true" />
              <span>Cetak Raport Murid</span>
            </Link>
          )}
        </div>
      </div>

      {/* Matriks Penilaian TP1-TP10 (60% Sumatif Harian + 40% Sumatif Akhir) */}
      <form
        onSubmit={handleSaveTpGrades}
        className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
          <div>
            <h2 className="text-base font-bold text-neutral-900">
              Penilaian Berbasis TP & Deskripsi KKTP Otomatis
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Rumus Excel V1.4: Nilai TP = (60% Sumatif Harian + 40% Sumatif
              Akhir) · Nilai Rapor = Rata-rata TP terisi.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono text-neutral-700">
            <span>
              Nilai Akhir:{" "}
              <strong className="text-blue-800 text-base tabular-nums">
                {liveComputation.finalScore}
              </strong>
            </span>
            <span>
              Predikat:{" "}
              <strong className="text-neutral-900">
                {liveComputation.predicate}
              </strong>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Mata Pelajaran
            </label>
            <select
              value={selectedSubjectCode}
              onChange={(e) => setSelectedSubjectCode(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            >
              {subjects.map((subj) => (
                <option key={subj.code} value={subj.code}>
                  {subj.name} ({subj.category}
                  {!subj.isActive ? " · Nonaktif" : ""})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Batas Bawah KKTP (&lt; Perlu Bimbingan)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={kktpMin}
              onChange={(e) => setKktpMin(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Batas Atas KKTP (&gt; Sangat Baik)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={kktpMax}
              onChange={(e) => setKktpMax(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-neutral-200 rounded-lg">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-xs font-semibold text-neutral-600">
                <th className="py-2.5 px-3 w-14">TP</th>
                <th className="py-2.5 px-3">Tujuan Pembelajaran</th>
                <th className="py-2.5 px-3 w-32 text-right">
                  Sumatif Harian (60%)
                </th>
                <th className="py-2.5 px-3 w-32 text-right">
                  Sumatif Akhir (40%)
                </th>
                <th className="py-2.5 px-3 w-24 text-right">Nilai TP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 text-xs sm:text-sm">
              {tpRows.map((row, index) => {
                const tpInfo = tpCatalog.find(
                  (t) => t.tpNumber === row.tpNumber
                );
                const comp = liveComputation.computed[index];
                return (
                  <tr key={row.tpNumber} className="hover:bg-neutral-50/70">
                    <td className="py-2 px-3 font-mono font-semibold text-neutral-600">
                      TP{row.tpNumber}
                    </td>
                    <td className="py-2 px-3 text-xs text-neutral-600 max-w-md">
                      {tpInfo?.description ? (
                        tpInfo.description
                      ) : (
                        <span className="text-neutral-400 italic">
                          Belum ada teks TP{row.tpNumber} — atur di menu Mapel
                          &amp; TP
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.1"
                        placeholder="—"
                        value={row.dailyScore}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTpRows((prev) =>
                            prev.map((item) =>
                              item.tpNumber === row.tpNumber
                                ? { ...item, dailyScore: val }
                                : item
                            )
                          );
                        }}
                        className="w-full px-2.5 py-1.5 text-right text-sm font-mono tabular-nums bg-white border border-neutral-200 rounded focus:outline-none focus:border-blue-800"
                      />
                    </td>
                    <td className="py-2 px-3">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.1"
                        placeholder="—"
                        value={row.finalExamScore}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTpRows((prev) =>
                            prev.map((item) =>
                              item.tpNumber === row.tpNumber
                                ? { ...item, finalExamScore: val }
                                : item
                            )
                          );
                        }}
                        className="w-full px-2.5 py-1.5 text-right text-sm font-mono tabular-nums bg-white border border-neutral-200 rounded focus:outline-none focus:border-blue-800"
                      />
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-neutral-900">
                      {comp.hasInput ? comp.tpFinal : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Deskripsi Otomatis KKTP */}
        <div className="space-y-2 bg-neutral-50 border border-neutral-200 rounded-lg p-4">
          <div className="flex items-center justify-between gap-3">
            <label className="text-xs font-semibold text-neutral-700">
              Capaian Kompetensi (Otomatis dari Nilai TP Tertinggi &amp;
              Terendah)
            </label>
            <button
              type="button"
              onClick={() => setCustomNotes(liveComputation.autoDescription)}
              className="text-xs font-semibold text-blue-800 hover:underline cursor-pointer"
            >
              Terapkan Deskripsi Otomatis
            </button>
          </div>
          <p className="text-xs text-neutral-600 italic">
            Pratinjau otomatis:{" "}
            {liveComputation.autoDescription ||
              "Masukkan nilai TP di atas untuk melihat narasi KKTP otomatis."}
          </p>
          <textarea
            rows={2}
            value={customNotes}
            onChange={(e) => setCustomNotes(e.target.value)}
            placeholder="Kosongkan untuk memakai deskripsi otomatis saat disimpan, atau sunting manual di sini..."
            className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-neutral-500">
            {loadingTpMatrix
              ? "Memuat data TP..."
              : `${liveComputation.activeCount} TP terisi untuk ${selectedSubject?.name ?? selectedSubjectCode}`}
          </span>
          <button
            type="submit"
            disabled={savingTp}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 disabled:opacity-60 cursor-pointer"
          >
            <i className="fa-solid fa-floppy-disk" aria-hidden="true" />
            <span>
              {savingTp ? "Menyimpan..." : "Simpan Nilai TP & Sinkron Rapor"}
            </span>
          </button>
        </div>
      </form>

      {/* Rekap Nilai Murid Terpilih */}
      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-neutral-900">
              Rekap Nilai Rapor — {selectedStudent?.name}
            </h3>
            <p className="text-xs text-neutral-500">
              Kelas {selectedStudent?.className} · Semester {semester} ·{" "}
              {academicYear}
            </p>
          </div>
          <div className="text-xs font-mono text-neutral-700">
            Rata-rata Semester:{" "}
            <strong className="text-blue-800 tabular-nums">
              {studentAverage}
            </strong>
          </div>
        </div>

        {filteredGrades.length === 0 ? (
          <div className="p-10 text-center text-sm text-neutral-500">
            Belum ada nilai mata pelajaran yang tersimpan untuk semester ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-600">
                  <th className="py-3 px-4">Mata Pelajaran</th>
                  <th className="py-3 px-4">Kelompok</th>
                  <th className="py-3 px-4 text-right">Nilai Akhir</th>
                  <th className="py-3 px-4 text-center">Predikat</th>
                  <th className="py-3 px-4">Capaian Kompetensi</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-sm">
                {filteredGrades.map((g) => (
                  <tr
                    key={g.id}
                    className="hover:bg-neutral-50/70 transition-colors"
                  >
                    <td className="py-3 px-4 font-medium text-neutral-900">
                      {g.subject}
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-500 whitespace-nowrap">
                      {g.category}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-neutral-900">
                      {g.finalScore}
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-semibold text-blue-800">
                      {g.predicate}
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-600 max-w-md">
                      {g.notes || "—"}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {confirmDeleteId === g.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDeleteGrade(g.id)}
                            className="px-2.5 py-1 text-xs font-semibold rounded bg-red-700 text-white hover:bg-red-800 cursor-pointer"
                          >
                            Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 text-xs font-medium rounded border border-neutral-200 text-neutral-600 hover:bg-neutral-100 cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          {g.subjectCode && (
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedSubjectCode(g.subjectCode)
                              }
                              className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-neutral-200 text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                              title="Muat TP mapel ini"
                            >
                              <i
                                className="fa-solid fa-pen-to-square text-neutral-500"
                                aria-hidden="true"
                              />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(g.id)}
                            className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-neutral-200 text-red-700 hover:bg-red-50 cursor-pointer"
                            title="Hapus nilai"
                          >
                            <i
                              className="fa-solid fa-trash text-[11px]"
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Ketidakhadiran, Catatan Wali Kelas, Tanggapan Ortu, Kenaikan Kelas */}
      <form
        onSubmit={handleSaveAttendance}
        className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5"
      >
        <div className="pb-3 border-b border-neutral-200">
          <h3 className="text-base font-bold text-neutral-900">
            Ketidakhadiran, Catatan Wali Kelas &amp; Keputusan Kenaikan Kelas
          </h3>
          <p className="text-xs text-neutral-500">
            Tampil pada bagian akhir Rapor Semester 1 dan Rapor Semester 2.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Sakit (Hari)
            </label>
            <input
              type="number"
              min={0}
              max={365}
              value={sickDays}
              onChange={(e) => setSickDays(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Izin (Hari)
            </label>
            <input
              type="number"
              min={0}
              max={365}
              value={permitDays}
              onChange={(e) => setPermitDays(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Tanpa Keterangan (Hari)
            </label>
            <input
              type="number"
              min={0}
              max={365}
              value={absentDays}
              onChange={(e) => setAbsentDays(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Catatan Wali Kelas
            </label>
            <textarea
              rows={2}
              value={homeroomNotes}
              onChange={(e) => setHomeroomNotes(e.target.value)}
              placeholder="Pertahankan prestasimu, tetap semangat, jangan lupa berdoa dan selalu berbakti kepada orang tua."
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Tanggapan Orang Tua / Wali Murid
            </label>
            <textarea
              rows={2}
              value={parentResponse}
              onChange={(e) => setParentResponse(e.target.value)}
              placeholder="Catatan/tanggapan orang tua murid..."
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-neutral-100">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Keputusan Akhir Tahun (Khusus Cetak Semester 2)
            </label>
            <select
              value={promotionStatus}
              onChange={(e) => setPromotionStatus(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            >
              <option value="">-- Belum Ditetapkan / Coret Manual --</option>
              <option value="Naik">Naik Kelas</option>
              <option value="Tinggal">Tinggal Kelas</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Ke Kelas / Tinggal di Kelas
            </label>
            <input
              type="text"
              value={promotionTargetClass}
              onChange={(e) => setPromotionTargetClass(e.target.value)}
              placeholder="2 (dua)"
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingAttendance}
            className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 disabled:opacity-60 cursor-pointer"
          >
            <i className="fa-solid fa-check" aria-hidden="true" />
            <span>
              {savingAttendance
                ? "Menyimpan..."
                : "Simpan Catatan & Kehadiran"}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default function GradesPage() {
  return (
    <Suspense fallback={<GradesSkeleton />}>
      <GradesContent />
    </Suspense>
  );
}
