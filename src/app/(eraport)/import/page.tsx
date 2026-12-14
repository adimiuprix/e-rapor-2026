"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ExcelImportSummary } from "@/lib/excel-importer.ts";

export default function ImportPage() {
  const router = useRouter();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ExcelImportSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError("Pilih file Excel (.xlsm atau .xlsx) terlebih dahulu.");
      return;
    }

    setImporting(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await fetch("/api/import-excel", {
        method: "POST",
        body: formData,
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setError(json?.message ?? "Gagal mengimport file Excel.");
        return;
      }
      setResult(json.data as ExcelImportSummary);
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan saat mengunggah file Excel.");
    } finally {
      setImporting(false);
    }
  };

  const handleSampleImport = async (
    preset: "aplikasi_v14" | "deskripsi_ekskul"
  ) => {
    setImporting(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/import-excel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preset }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setError(json?.message ?? "Gagal memproses workbook sampel.");
        return;
      }
      setResult(json.data as ExcelImportSummary);
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan saat memproses sampel Excel.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {error && (
        <div
          role="alert"
          className="px-4 py-3 rounded-lg border bg-red-50 border-red-200 text-red-900 text-sm flex items-center gap-2.5"
        >
          <i
            className="fa-solid fa-circle-exclamation text-red-700"
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      )}

      {/* Upload Box */}
      <form
        onSubmit={handleUploadSubmit}
        className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5"
      >
        <div className="pb-4 border-b border-neutral-200">
          <h2 className="text-base font-bold text-neutral-900">
            Unggah File Excel e-Rapor (`.xlsm` / `.xlsx`)
          </h2>
          <p className="text-xs text-neutral-500 mt-1">
            Mendukung workbook makro `aplikasi V1.4.xlsm` (Sekolah ID, Siswa
            Dapodik, Mapel, Bank TP `PENCARI`, Nilai TP per mapel, Kokurikuler,
            Absensi &amp; Ekskul) serta file `Deskripsi Ekstrakurikuler.xlsx`.
          </p>
        </div>

        <label className="block border-2 border-dashed border-neutral-300 rounded-xl p-8 text-center hover:border-blue-800 transition-colors cursor-pointer bg-neutral-50/50">
          <input
            type="file"
            accept=".xlsx,.xlsm"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              setSelectedFile(file);
              setError(null);
            }}
            className="hidden"
          />
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-3 text-lg">
            <i className="fa-solid fa-file-excel" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-neutral-900">
            {selectedFile
              ? selectedFile.name
              : "Klik untuk memilih file .xlsm atau .xlsx"}
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            {selectedFile
              ? `${(selectedFile.size / 1024).toFixed(1)} KB siap diimport`
              : "Maksimal ukuran file 15 MB · Diproses aman di server"}
          </p>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={importing}
              onClick={() => handleSampleImport("aplikasi_v14")}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 disabled:opacity-60 cursor-pointer"
            >
              <i
                className="fa-solid fa-bolt text-amber-600"
                aria-hidden="true"
              />
              <span>Import Sampel aplikasi V1.4.xlsm</span>
            </button>
            <button
              type="button"
              disabled={importing}
              onClick={() => handleSampleImport("deskripsi_ekskul")}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 disabled:opacity-60 cursor-pointer"
            >
              <i className="fa-solid fa-book text-blue-700" aria-hidden="true" />
              <span>Import Bank Deskripsi Ekskul</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={importing || !selectedFile}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 disabled:opacity-60 cursor-pointer"
          >
            <i className="fa-solid fa-cloud-arrow-up" aria-hidden="true" />
            <span>
              {importing ? "Memproses Workbook..." : "Import File Terpilih"}
            </span>
          </button>
        </div>
      </form>

      {/* Import Result Summary */}
      {result && (
        <div className="bg-white border border-emerald-300 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-neutral-200">
            <span className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <i className="fa-solid fa-circle-check" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-neutral-900">
                Migrasi Data Excel Selesai
              </h3>
              <p className="text-xs text-neutral-500">
                {result.schoolName
                  ? `Sekolah: ${result.schoolName}`
                  : "Bank deskripsi ekstrakurikuler berhasil dimuat."}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-neutral-50 border border-neutral-200">
              <p className="text-neutral-500">Siswa Dapodik</p>
              <p className="text-lg font-bold font-mono tabular-nums text-neutral-900 mt-0.5">
                {result.studentsImported}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-neutral-50 border border-neutral-200">
              <p className="text-neutral-500">Bank TP (PENCARI)</p>
              <p className="text-lg font-bold font-mono tabular-nums text-neutral-900 mt-0.5">
                {result.learningObjectivesImported}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-neutral-50 border border-neutral-200">
              <p className="text-neutral-500">Nilai TP &amp; Mapel</p>
              <p className="text-lg font-bold font-mono tabular-nums text-blue-800 mt-0.5">
                {result.tpGradesImported} / {result.subjectGradesSynced}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-neutral-50 border border-neutral-200">
              <p className="text-neutral-500">Ekskul &amp; Absensi</p>
              <p className="text-lg font-bold font-mono tabular-nums text-neutral-900 mt-0.5">
                {result.studentExtracurricularsImported} /{" "}
                {result.attendanceImported}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/murid"
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50"
            >
              Lihat Data Murid
            </Link>
            <Link
              href="/legger"
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50"
            >
              Buka Legger Nilai
            </Link>
            <Link
              href="/raport"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900"
            >
              Cetak Rapor (3 Format)
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
