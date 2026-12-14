"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { formatApiErrorMessage } from "@/lib/api-error.ts";
import type {
  LeggerSummaryDTO,
  SemesterType,
  StudentDTO,
} from "@/types/raport";

export default function LeggerPage() {
  const [legger, setLegger] = useState<LeggerSummaryDTO | null>(null);
  const [classOptions, setClassOptions] = useState<string[]>([]);
  const [semester, setSemester] = useState<SemesterType>("Ganjil");
  const [academicYear, setAcademicYear] = useState<string>("2025-2026");
  const [className, setClassName] = useState<string>("");
  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadInitialLegger = useCallback(async () => {
    setInitialLoading(true);
    setError(null);
    try {
      const [leggerRes, studentsRes] = await Promise.all([
        fetch("/api/legger", { cache: "no-store" }),
        fetch("/api/students", { cache: "no-store" }),
      ]);
      const [leggerJson, studentsJson] = await Promise.all([
        leggerRes.json().catch(() => null),
        studentsRes.json().catch(() => null),
      ]);

      if (!leggerRes.ok || !leggerJson?.success || !leggerJson.data) {
        setError(
          formatApiErrorMessage(leggerJson, "Gagal memuat data legger nilai.")
        );
        return;
      }

      const loadedLegger = leggerJson.data as LeggerSummaryDTO;
      const loadedStudents =
        studentsRes.ok && studentsJson?.success
          ? ((studentsJson.data ?? []) as StudentDTO[])
          : [];

      const classes = Array.from(
        new Set(loadedStudents.map((s) => s.className).filter(Boolean))
      ).sort();

      setLegger(loadedLegger);
      setClassOptions(classes);
      setSemester(loadedLegger.semester);
      setAcademicYear(loadedLegger.academicYear);
      setClassName(
        loadedLegger.className === "Semua Kelas" ? "" : loadedLegger.className
      );
    } catch {
      setError("Terjadi kesalahan jaringan saat memuat legger nilai.");
    } finally {
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInitialLegger();
  }, [loadInitialLegger]);

  const handleFilter = async (
    nextSem: SemesterType,
    nextYear: string,
    nextClass: string
  ) => {
    const trimmedYear = nextYear.trim();
    if (trimmedYear.length < 4) {
      setError("Tahun pelajaran minimal 4 karakter (contoh: 2025-2026).");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        semester: nextSem,
        academicYear: trimmedYear,
      });
      if (nextClass) params.set("className", nextClass);
      const res = await fetch(`/api/legger?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setLegger(json.data as LeggerSummaryDTO);
      } else {
        setError(json?.message ?? "Gagal memuat data legger nilai.");
      }
    } catch {
      setError("Terjadi kesalahan jaringan saat memuat legger nilai.");
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 bg-white border border-neutral-200 rounded-xl" />
        <div className="h-80 bg-white border border-neutral-200 rounded-xl" />
      </div>
    );
  }

  if (!legger) {
    return (
      <div className="bg-white border border-red-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2.5 text-sm text-red-900">
          <i
            className="fa-solid fa-circle-exclamation text-red-700"
            aria-hidden="true"
          />
          <span>{error ?? "Gagal memuat data legger nilai."}</span>
        </div>
        <button
          type="button"
          onClick={() => void loadInitialLegger()}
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
      {error && (
        <div
          role="alert"
          className="px-4 py-3 rounded-lg border bg-red-50 border-red-200 text-red-900 text-sm flex items-center gap-2.5 print:hidden"
        >
          <i
            className="fa-solid fa-circle-exclamation text-red-700"
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      )}

      {/* Toolbar */}
      <div className="bg-white border border-neutral-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4 print:hidden">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Kelas
            </label>
            <select
              value={className}
              onChange={(e) => {
                setClassName(e.target.value);
                void handleFilter(semester, academicYear, e.target.value);
              }}
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg"
            >
              <option value="">Semua Kelas</option>
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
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
              onChange={(e) => {
                const next = e.target.value === "Genap" ? "Genap" : "Ganjil";
                setSemester(next);
                void handleFilter(next, academicYear, className);
              }}
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg"
            >
              <option value="Ganjil">1 (Ganjil)</option>
              <option value="Genap">2 (Genap)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Tahun Pelajaran
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg"
              />
              <button
                type="button"
                onClick={() =>
                  void handleFilter(semester, academicYear, className)
                }
                className="px-3 py-2 text-xs font-semibold rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 cursor-pointer"
              >
                Terapkan
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 cursor-pointer shrink-0"
        >
          <i className="fa-solid fa-print" aria-hidden="true" />
          <span>Cetak Legger PDF</span>
        </button>
      </div>

      {/* Legger Matrix */}
      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden print:border-0">
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-neutral-900">
              Legger Nilai Semester {legger.semester} ({legger.academicYear})
            </h2>
            <p className="text-xs text-neutral-500">
              Kelas: {legger.className} · {legger.rows.length} peserta didik
            </p>
          </div>
          {loading && (
            <span className="text-xs text-neutral-500">Memuat...</span>
          )}
        </div>

        {legger.rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-neutral-500">
            Belum ada murid atau nilai pada filter ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200 font-semibold text-neutral-700">
                  <th className="py-2.5 px-3 text-center w-10">No</th>
                  <th className="py-2.5 px-3 min-w-[170px]">Nama Siswa</th>
                  {legger.subjects.map((subj) => (
                    <th
                      key={subj.code}
                      title={subj.name}
                      className="py-2.5 px-2 text-right whitespace-nowrap"
                    >
                      {subj.shortName || subj.code}
                    </th>
                  ))}
                  <th className="py-2.5 px-2.5 text-right bg-blue-50/60">
                    Jumlah
                  </th>
                  <th className="py-2.5 px-2.5 text-right bg-blue-50/60">
                    Rata
                  </th>
                  <th className="py-2.5 px-2.5 text-center bg-blue-50/60">
                    Rank
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {legger.rows.map((row, idx) => (
                  <tr key={row.studentId} className="hover:bg-neutral-50/70">
                    <td className="py-2 px-3 text-center font-mono tabular-nums text-neutral-500">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-3">
                      <Link
                        href={`/raport/${row.studentId}?semester=${legger.semester}&academicYear=${encodeURIComponent(legger.academicYear)}`}
                        className="font-medium text-neutral-900 hover:text-blue-800 print:text-black"
                      >
                        {row.name}
                      </Link>
                      <div className="text-[11px] font-mono text-neutral-400">
                        {row.nis}
                      </div>
                    </td>
                    {legger.subjects.map((subj) => {
                      const val = row.scoresBySubject[subj.code];
                      return (
                        <td
                          key={subj.code}
                          className="py-2 px-2 text-right font-mono tabular-nums text-neutral-700"
                        >
                          {val !== null && val !== undefined ? val : "—"}
                        </td>
                      );
                    })}
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums font-semibold text-neutral-900 bg-blue-50/30">
                      {row.totalScore > 0 ? row.totalScore : "—"}
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums font-bold text-blue-800 bg-blue-50/30">
                      {row.averageScore > 0 ? row.averageScore : "—"}
                    </td>
                    <td className="py-2 px-2.5 text-center font-mono tabular-nums font-bold text-neutral-900 bg-blue-50/30">
                      {row.rank > 0 ? row.rank : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
