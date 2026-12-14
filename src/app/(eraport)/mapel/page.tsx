"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatApiErrorMessage } from "@/lib/api-error.ts";
import type {
  LearningObjectiveDTO,
  SchoolSettingsDTO,
  SemesterType,
  SubjectCategoryType,
  SubjectDTO,
} from "@/types/raport";

const RELIGION_OPTIONS = ["Islam", "Kristen", "Katolik", "Hindu", "Buddha"];

export default function MapelPage() {
  const router = useRouter();
  const [subjects, setSubjects] = useState<SubjectDTO[]>([]);
  const objectivesStoreRef = useRef<LearningObjectiveDTO[]>([]);
  const [selectedSubjectCode, setSelectedSubjectCode] = useState<string>("AGM");
  const [gradeLevel, setGradeLevel] = useState<number>(1);
  const [semester, setSemester] = useState<SemesterType>("Ganjil");
  const [religion, setReligion] = useState<string>("Islam");

  const [initialLoading, setInitialLoading] = useState(true);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [tpDescriptions, setTpDescriptions] = useState<Record<number, string>>(
    {}
  );
  const [loadingTps, setLoadingTps] = useState(false);
  const [savingTps, setSavingTps] = useState(false);

  const [editingSubj, setEditingSubj] = useState<SubjectDTO | null>(null);
  const [savingSubj, setSavingSubj] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadInitialData = useCallback(async () => {
    setInitialLoading(true);
    setLoadError(null);
    try {
      const [settingsRes, subjectsRes, tpRes] = await Promise.all([
        fetch("/api/settings", { cache: "no-store" }),
        fetch("/api/subjects", { cache: "no-store" }),
        fetch("/api/tp", { cache: "no-store" }),
      ]);
      const [settingsJson, subjectsJson, tpJson] = await Promise.all([
        settingsRes.json().catch(() => null),
        subjectsRes.json().catch(() => null),
        tpRes.json().catch(() => null),
      ]);

      if (!subjectsRes.ok || !subjectsJson?.success) {
        setLoadError(
          formatApiErrorMessage(
            subjectsJson,
            "Gagal memuat daftar mata pelajaran."
          )
        );
        return;
      }

      const loadedSubjects = (subjectsJson.data ?? []) as SubjectDTO[];
      const loadedObjectives =
        tpRes.ok && tpJson?.success
          ? ((tpJson.data ?? []) as LearningObjectiveDTO[])
          : [];
      const school = settingsJson?.data as SchoolSettingsDTO | undefined;

      setSubjects(loadedSubjects);
      objectivesStoreRef.current = loadedObjectives;
      setSelectedSubjectCode(loadedSubjects[0]?.code ?? "AGM");
      setSemester(school?.activeSemester === "Genap" ? "Genap" : "Ganjil");
      setInitialLoaded(true);
    } catch {
      setLoadError(
        "Terjadi kesalahan jaringan saat memuat mata pelajaran dan TP."
      );
    } finally {
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  const activeSubject =
    subjects.find((s) => s.code === selectedSubjectCode) ?? subjects[0];

  useEffect(() => {
    if (!initialLoaded) return;

    const effectiveReligion = selectedSubjectCode === "AGM" ? religion : "";
    let cancelled = false;

    const map: Record<number, string> = {};
    for (let i = 1; i <= 10; i++) map[i] = "";
    for (const row of objectivesStoreRef.current) {
      if (
        row.subjectCode === selectedSubjectCode &&
        row.gradeLevel === gradeLevel &&
        row.semester === semester &&
        row.religion === effectiveReligion
      ) {
        map[row.tpNumber] = row.description;
      }
    }
    setTpDescriptions(map);

    const loadTps = async () => {
      setLoadingTps(true);
      try {
        const params = new URLSearchParams({
          subjectCode: selectedSubjectCode,
          gradeLevel: String(gradeLevel),
          semester,
          religion: effectiveReligion,
        });
        const res = await fetch(`/api/tp?${params.toString()}`, {
          cache: "no-store",
        });
        const json = await res.json().catch(() => null);
        if (!cancelled && res.ok && json?.success) {
          const loaded = json.data as LearningObjectiveDTO[];
          const nextMap: Record<number, string> = {};
          for (let i = 1; i <= 10; i++) nextMap[i] = "";
          for (const row of loaded) {
            nextMap[row.tpNumber] = row.description;
          }
          setTpDescriptions(nextMap);
          objectivesStoreRef.current = [
            ...objectivesStoreRef.current.filter(
              (o) =>
                !(
                  o.subjectCode === selectedSubjectCode &&
                  o.gradeLevel === gradeLevel &&
                  o.semester === semester &&
                  o.religion === effectiveReligion
                )
            ),
            ...loaded,
          ];
        }
      } catch {
        // Keep hydrated objectives if network fails
      } finally {
        if (!cancelled) setLoadingTps(false);
      }
    };

    void loadTps();

    return () => {
      cancelled = true;
    };
  }, [initialLoaded, selectedSubjectCode, gradeLevel, semester, religion]);

  const handleSaveTps = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTps(true);
    setFeedback(null);

    try {
      const effectiveReligion = selectedSubjectCode === "AGM" ? religion : "";
      const items = Array.from({ length: 10 }, (_, idx) => ({
        tpNumber: idx + 1,
        description: tpDescriptions[idx + 1] ?? "",
      }));

      const res = await fetch("/api/tp", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectCode: selectedSubjectCode,
          gradeLevel,
          semester,
          religion: effectiveReligion,
          items,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setFeedback({
          type: "error",
          text: formatApiErrorMessage(
            json,
            "Gagal menyimpan Tujuan Pembelajaran."
          ),
        });
        return;
      }

      const savedRows = (json.data ?? []) as LearningObjectiveDTO[];
      objectivesStoreRef.current = [
        ...objectivesStoreRef.current.filter(
          (o) =>
            !(
              o.subjectCode === selectedSubjectCode &&
              o.gradeLevel === gradeLevel &&
              o.semester === semester &&
              o.religion === effectiveReligion
            )
        ),
        ...savedRows,
      ];

      setFeedback({
        type: "success",
        text: `Tujuan Pembelajaran ${activeSubject?.name ?? selectedSubjectCode} Kelas ${gradeLevel} (${semester}) berhasil disimpan.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menyimpan Tujuan Pembelajaran.",
      });
    } finally {
      setSavingTps(false);
    }
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubj) return;
    setSavingSubj(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/subjects", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: editingSubj.code,
          name: editingSubj.name,
          shortName: editingSubj.shortName,
          category: editingSubj.category,
          subGroup: editingSubj.subGroup,
          sortOrder: editingSubj.sortOrder,
          isActive: editingSubj.isActive,
          defaultKktpMin: editingSubj.defaultKktpMin,
          defaultKktpMax: editingSubj.defaultKktpMax,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setFeedback({
          type: "error",
          text: formatApiErrorMessage(
            json,
            "Gagal menyimpan perubahan mata pelajaran."
          ),
        });
        return;
      }

      const saved: SubjectDTO = json.data;
      setSubjects((prev) =>
        prev.map((s) => (s.code === saved.code ? saved : s))
      );
      setEditingSubj(null);
      setFeedback({
        type: "success",
        text: `Mata pelajaran ${saved.name} berhasil diperbarui.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menyimpan mata pelajaran.",
      });
    } finally {
      setSavingSubj(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
        <div className="lg:col-span-5 h-96 bg-white border border-neutral-200 rounded-xl" />
        <div className="lg:col-span-7 h-96 bg-white border border-neutral-200 rounded-xl" />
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

      {/* Edit Subject Inline Form */}
      {editingSubj && (
        <form
          onSubmit={handleSaveSubject}
          className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
            <h2 className="text-sm font-bold text-neutral-900">
              Edit Mata Pelajaran ({editingSubj.code})
            </h2>
            <button
              type="button"
              onClick={() => setEditingSubj(null)}
              className="text-xs text-neutral-500 hover:text-neutral-900 cursor-pointer"
            >
              Batal
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Nama Mata Pelajaran
              </label>
              <input
                type="text"
                required
                value={editingSubj.name}
                onChange={(e) =>
                  setEditingSubj({ ...editingSubj, name: e.target.value })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Singkatan (Legger)
              </label>
              <input
                type="text"
                value={editingSubj.shortName}
                onChange={(e) =>
                  setEditingSubj({ ...editingSubj, shortName: e.target.value })
                }
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Kelompok
              </label>
              <select
                value={editingSubj.category}
                onChange={(e) =>
                  setEditingSubj({
                    ...editingSubj,
                    category: e.target.value as SubjectCategoryType,
                  })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
              >
                <option value="Wajib">Wajib</option>
                <option value="Pilihan">Pilihan</option>
                <option value="Muatan Lokal">Muatan Lokal</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  KKTP Bawah
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={editingSubj.defaultKktpMin}
                  onChange={(e) =>
                    setEditingSubj({
                      ...editingSubj,
                      defaultKktpMin: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  KKTP Atas
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={editingSubj.defaultKktpMax}
                  onChange={(e) =>
                    setEditingSubj({
                      ...editingSubj,
                      defaultKktpMax: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingSubj.isActive}
                  onChange={(e) =>
                    setEditingSubj({
                      ...editingSubj,
                      isActive: e.target.checked,
                    })
                  }
                  className="rounded border-neutral-300"
                />
                <span>Aktif di Rapor</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={savingSubj}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 disabled:opacity-60 cursor-pointer"
            >
              {savingSubj ? "Menyimpan..." : "Simpan Mapel"}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Master Mata Pelajaran */}
        <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-200">
            <h2 className="text-sm font-bold text-neutral-900">
              Daftar Mata Pelajaran & KKTP
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Klik mata pelajaran untuk menyunting Tujuan Pembelajaran
              (TP1–TP10).
            </p>
          </div>
          <div className="divide-y divide-neutral-200 max-h-[680px] overflow-y-auto">
            {subjects.map((subj) => {
              const selected = subj.code === selectedSubjectCode;
              return (
                <div
                  key={subj.code}
                  className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                    selected ? "bg-blue-50/70" : "hover:bg-neutral-50"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedSubjectCode(subj.code)}
                    className="text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-neutral-500">
                        {subj.code}
                      </span>
                      <span
                        className={`text-sm font-medium truncate ${
                          subj.isActive ? "text-neutral-900" : "text-neutral-400"
                        }`}
                      >
                        {subj.name}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 mt-0.5">
                      {subj.category}
                      {subj.subGroup ? ` · ${subj.subGroup}` : ""} · KKTP{" "}
                      <span className="font-mono tabular-nums">
                        {subj.defaultKktpMin}–{subj.defaultKktpMax}
                      </span>
                      {!subj.isActive ? " · Nonaktif" : ""}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingSubj(subj)}
                    className="px-2.5 py-1.5 text-xs rounded-md border border-neutral-200 text-neutral-600 hover:bg-white cursor-pointer shrink-0"
                    title="Ubah nama mapel & KKTP"
                  >
                    <i
                      className="fa-solid fa-pen text-[11px]"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Editor TP1-TP10 */}
        <form
          onSubmit={handleSaveTps}
          className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200">
            <div>
              <h2 className="text-base font-bold text-neutral-900">
                Tujuan Pembelajaran — {activeSubject?.name}
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Teks TP digunakan otomatis oleh generator kalimat Capaian
                Kompetensi KKTP.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Tingkat Kelas
              </label>
              <select
                value={gradeLevel}
                onChange={(e) => setGradeLevel(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
              >
                {[1, 2, 3, 4, 5, 6].map((lvl) => (
                  <option key={lvl} value={lvl}>
                    Kelas {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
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

            {selectedSubjectCode === "AGM" && (
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Agama
                </label>
                <select
                  value={religion}
                  onChange={(e) => setReligion(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                >
                  {RELIGION_OPTIONS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {loadingTps ? (
            <p className="text-xs text-neutral-500 py-4">
              Memuat Tujuan Pembelajaran...
            </p>
          ) : (
            <div className="space-y-3">
              {Array.from({ length: 10 }, (_, idx) => {
                const tpNum = idx + 1;
                return (
                  <div key={tpNum} className="flex items-start gap-3">
                    <span className="w-12 pt-2 text-xs font-mono font-semibold text-neutral-500 shrink-0">
                      TP{tpNum}
                    </span>
                    <textarea
                      rows={2}
                      value={tpDescriptions[tpNum] ?? ""}
                      onChange={(e) =>
                        setTpDescriptions((prev) => ({
                          ...prev,
                          [tpNum]: e.target.value,
                        }))
                      }
                      placeholder={`Deskripsi Tujuan Pembelajaran ${tpNum} (awali huruf kecil, contoh: memahami dan menjelaskan...)`}
                      className="flex-1 px-3 py-2 text-xs sm:text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                    />
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingTps}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 disabled:opacity-60 cursor-pointer"
            >
              <i className="fa-solid fa-floppy-disk" aria-hidden="true" />
              <span>
                {savingTps ? "Menyimpan..." : "Simpan Tujuan Pembelajaran"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
