"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { formatApiErrorMessage } from "@/lib/api-error.ts";
import { formatSemesterLabel } from "@/lib/raport-engine.ts";
import {
  attemptNativePrint,
  generateRaportPdf,
  type PrintFormatTab,
  triggerPdfDownload,
} from "@/lib/raport-pdf.ts";
import type {
  GradeDTO,
  SemesterType,
  StudentDTO,
  StudentReportDTO,
  SubjectDTO,
} from "@/types/raport";

function findGradeForSubject(
  grades: GradeDTO[],
  subject: SubjectDTO
): GradeDTO | undefined {
  return grades.find(
    (g) =>
      (g.subjectCode && g.subjectCode === subject.code) ||
      g.subject.toLowerCase() === subject.name.toLowerCase()
  );
}

function RaportSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-32 bg-white border border-neutral-200 rounded-xl" />
      <div className="h-96 bg-white border border-neutral-200 rounded-xl" />
    </div>
  );
}

function RaportDetailContent() {
  const router = useRouter();
  const params = useParams<{ studentId: string }>();
  const searchParams = useSearchParams();

  const studentIdParam = params?.studentId ?? "";
  const semesterParam = searchParams.get("semester");
  const academicYearParam = searchParams.get("academicYear");

  const [report, setReport] = useState<StudentReportDTO | null>(null);
  const [students, setStudents] = useState<StudentDTO[]>([]);
  const [generatedDate, setGeneratedDate] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [notFoundState, setNotFoundState] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedStudentId, setSelectedStudentId] = useState(studentIdParam);
  const [semester, setSemester] = useState<SemesterType>(
    semesterParam === "Genap" ? "Genap" : "Ganjil"
  );
  const [academicYear, setAcademicYear] = useState(
    academicYearParam ?? "2025-2026"
  );
  const [activeTab, setActiveTab] = useState<PrintFormatTab>(
    semesterParam === "Genap" ? "semester2" : "semester1"
  );
  const [printingAction, setPrintingAction] = useState<
    "print" | "download" | null
  >(null);
  const [pdfNotice, setPdfNotice] = useState<{
    url: string;
    filename: string;
    isFallback: boolean;
  } | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const pdfUrlRef = useRef<string | null>(null);

  useEffect(() => {
    setGeneratedDate(
      new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date())
    );
  }, []);

  useEffect(() => {
    return () => {
      if (pdfUrlRef.current) {
        URL.revokeObjectURL(pdfUrlRef.current);
      }
    };
  }, []);

  const loadReport = useCallback(async () => {
    const numericId = Number(studentIdParam);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      setNotFoundState(true);
      setLoading(false);
      return;
    }

    setLoading(true);
    setNotFoundState(false);
    setLoadError(null);

    try {
      const query = new URLSearchParams();
      if (semesterParam === "Ganjil" || semesterParam === "Genap") {
        query.set("semester", semesterParam);
      }
      if (academicYearParam) {
        query.set("academicYear", academicYearParam);
      }

      const qs = query.toString();
      const [studentsRes, reportRes] = await Promise.all([
        fetch("/api/students", { cache: "no-store" }),
        fetch(`/api/reports/${numericId}${qs ? `?${qs}` : ""}`, {
          cache: "no-store",
        }),
      ]);

      const [studentsJson, reportJson] = await Promise.all([
        studentsRes.json().catch(() => null),
        reportRes.json().catch(() => null),
      ]);

      if (reportRes.status === 404 || reportRes.status === 400) {
        setNotFoundState(true);
        return;
      }

      if (!reportRes.ok || !reportJson?.success || !reportJson.data) {
        setLoadError(
          formatApiErrorMessage(reportJson, "Gagal memuat data raport.")
        );
        return;
      }

      const loadedReport = reportJson.data as StudentReportDTO;
      setStudents(
        studentsRes.ok && studentsJson?.success
          ? ((studentsJson.data ?? []) as StudentDTO[])
          : []
      );
      setReport(loadedReport);
      setSelectedStudentId(String(loadedReport.student.id));
      setSemester(loadedReport.semester);
      setAcademicYear(loadedReport.academicYear);
      setActiveTab((prev) =>
        prev === "identitas"
          ? "identitas"
          : loadedReport.semester === "Genap"
            ? "semester2"
            : "semester1"
      );
    } catch {
      setLoadError("Terjadi kesalahan jaringan saat memuat data raport.");
    } finally {
      setLoading(false);
    }
  }, [studentIdParam, semesterParam, academicYearParam]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const navigateReport = (
    nextStudentId: string,
    nextSemester: SemesterType,
    nextYear: string
  ) => {
    const nextParams = new URLSearchParams({
      semester: nextSemester,
      academicYear: nextYear,
    });
    router.push(`/raport/${nextStudentId}?${nextParams.toString()}`);
  };

  const clearPdfNotice = () => {
    if (pdfUrlRef.current) {
      URL.revokeObjectURL(pdfUrlRef.current);
      pdfUrlRef.current = null;
    }
    setPdfNotice(null);
    setPdfError(null);
    setShowPdfPreview(false);
  };

  const handleTabChange = (tab: PrintFormatTab) => {
    setActiveTab(tab);
    clearPdfNotice();
    if (tab === "semester1" && semester !== "Ganjil") {
      setSemester("Ganjil");
      navigateReport(selectedStudentId, "Ganjil", academicYear);
    } else if (tab === "semester2" && semester !== "Genap") {
      setSemester("Genap");
      navigateReport(selectedStudentId, "Genap", academicYear);
    }
  };

  const createAndDownloadPdf = async (isFallback: boolean) => {
    if (!report) return;
    setPdfError(null);
    try {
      const { blob, filename } = await generateRaportPdf({
        report,
        format: activeTab,
        generatedDate,
      });
      if (pdfUrlRef.current) {
        URL.revokeObjectURL(pdfUrlRef.current);
      }
      const url = triggerPdfDownload(blob, filename);
      pdfUrlRef.current = url;
      setPdfNotice({ url, filename, isFallback });
    } catch {
      setPdfError("Gagal membuat file PDF raport. Silakan coba lagi.");
    }
  };

  const handlePrint = async () => {
    if (!report || printingAction) return;
    setPrintingAction("print");
    setPdfError(null);
    try {
      const nativeOpened = await attemptNativePrint();
      if (!nativeOpened) {
        await createAndDownloadPdf(true);
      }
    } finally {
      setPrintingAction(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (!report || printingAction) return;
    setPrintingAction("download");
    try {
      await createAndDownloadPdf(false);
    } finally {
      setPrintingAction(null);
    }
  };

  const groupedSubjects = useMemo(() => {
    if (!report) {
      return {
        wajibMain: [] as SubjectDTO[],
        seniList: [] as SubjectDTO[],
        pilihan: [] as SubjectDTO[],
        mulok: [] as SubjectDTO[],
        extraManualGrades: [] as GradeDTO[],
      };
    }

    const active = report.subjects.filter((s) => s.isActive);
    const wajibMain = active.filter(
      (s) => s.category === "Wajib" && s.subGroup !== "Seni (Pilihan)"
    );
    const seniList = active.filter(
      (s) => s.category === "Wajib" && s.subGroup === "Seni (Pilihan)"
    );
    const pilihan = active.filter((s) => s.category === "Pilihan");
    const mulok = active.filter((s) => s.category === "Muatan Lokal");

    const matchedIds = new Set<number>();
    for (const s of active) {
      const g = findGradeForSubject(report.grades, s);
      if (g) matchedIds.add(g.id);
    }
    const extraManualGrades = report.grades.filter(
      (g) => !matchedIds.has(g.id)
    );

    return { wajibMain, seniList, pilihan, mulok, extraManualGrades };
  }, [report]);

  if (loading) {
    return <RaportSkeleton />;
  }

  if (notFoundState) {
    return (
      <div className="bg-white border border-neutral-200 rounded-xl p-12 text-center">
        <div className="w-11 h-11 rounded-lg bg-neutral-100 text-neutral-500 flex items-center justify-center mx-auto mb-4">
          <i className="fa-solid fa-user-slash" aria-hidden="true" />
        </div>
        <h2 className="text-base font-bold text-neutral-900 mb-1">
          Data raport murid tidak ditemukan
        </h2>
        <p className="text-sm text-neutral-600 mb-6">
          Pastikan murid terdaftar pada sistem e-Raport sebelum mencetak
          raport.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/raport"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50"
          >
            <span>Kembali ke Cetak Raport</span>
          </Link>
          <Link
            href="/murid"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900"
          >
            <span>Lihat Data Murid</span>
          </Link>
        </div>
      </div>
    );
  }

  if (loadError || !report) {
    return (
      <div className="bg-white border border-red-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2.5 text-sm text-red-900">
          <i
            className="fa-solid fa-circle-exclamation text-red-700"
            aria-hidden="true"
          />
          <span>{loadError ?? "Data raport tidak tersedia."}</span>
        </div>
        <button
          type="button"
          onClick={() => void loadReport()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 cursor-pointer"
        >
          <i className="fa-solid fa-rotate-right" aria-hidden="true" />
          <span>Muat Ulang</span>
        </button>
      </div>
    );
  }

  const birthTtl = [report.student.birthPlace, report.student.birthDate]
    .filter(Boolean)
    .join(", ");

  const studentAddressFull = [
    report.student.address,
    report.student.rt ? `RT ${report.student.rt}` : "",
    report.student.rw ? `RW ${report.student.rw}` : "",
    report.student.village,
    report.student.district,
    report.student.postalCode ? `Kode Pos ${report.student.postalCode}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const reportSignatureLocation = [
    report.school.reportPlace || report.school.district || report.school.regency,
    report.school.reportDate || generatedDate,
  ]
    .filter(Boolean)
    .join(", ");

  const homeroomTeacherDisplay =
    report.school.homeroomTeacherName ||
    report.student.homeroomTeacherName ||
    "........................";

  const parentDisplay =
    report.student.fatherName ||
    report.student.motherName ||
    report.student.parentName ||
    "........................";

  return (
    <div className="space-y-6">
      {/* Toolbar (hidden when printing) */}
      <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4 print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Murid
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => {
                  setSelectedStudentId(e.target.value);
                  navigateReport(e.target.value, semester, academicYear);
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.className})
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
                  const nextSem =
                    e.target.value === "Genap" ? "Genap" : "Ganjil";
                  setSemester(nextSem);
                  if (activeTab !== "identitas") {
                    setActiveTab(
                      nextSem === "Genap" ? "semester2" : "semester1"
                    );
                  }
                  navigateReport(selectedStudentId, nextSem, academicYear);
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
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
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
                <button
                  type="button"
                  onClick={() =>
                    navigateReport(selectedStudentId, semester, academicYear)
                  }
                  className="px-3 py-2 text-xs font-semibold rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 whitespace-nowrap cursor-pointer"
                >
                  Terapkan
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleDownloadPdf()}
              disabled={printingAction !== null}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-blue-800 text-blue-800 bg-white hover:bg-blue-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <i
                className={
                  printingAction === "download"
                    ? "fa-solid fa-spinner fa-spin text-xs"
                    : "fa-solid fa-file-pdf text-xs"
                }
                aria-hidden="true"
              />
              <span>
                {printingAction === "download" ? "Membuat PDF..." : "Unduh PDF"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handlePrint()}
              disabled={printingAction !== null}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <i
                className={
                  printingAction === "print"
                    ? "fa-solid fa-spinner fa-spin text-xs"
                    : "fa-solid fa-print text-xs"
                }
                aria-hidden="true"
              />
              <span>
                {printingAction === "print"
                  ? "Menyiapkan..."
                  : "Cetak PDF / Print"}
              </span>
            </button>
          </div>
        </div>

        {/* 3 Official Print Format Tabs */}
        <div className="flex flex-wrap gap-2 pt-3 border-t border-neutral-200">
          <button
            type="button"
            onClick={() => handleTabChange("identitas")}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              activeTab === "identitas"
                ? "bg-blue-800 text-white border-blue-800"
                : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50"
            }`}
          >
            <i className="fa-solid fa-id-card" aria-hidden="true" />
            <span>1. Rapor Identitas</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange("semester1")}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              activeTab === "semester1"
                ? "bg-blue-800 text-white border-blue-800"
                : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50"
            }`}
          >
            <i className="fa-solid fa-file-lines" aria-hidden="true" />
            <span>2. Rapor Semester 1 (Ganjil)</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange("semester2")}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              activeTab === "semester2"
                ? "bg-blue-800 text-white border-blue-800"
                : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50"
            }`}
          >
            <i className="fa-solid fa-award" aria-hidden="true" />
            <span>3. Rapor Semester 2 (Genap + Kenaikan)</span>
          </button>
        </div>

        {pdfError && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs bg-red-50 border border-red-200 text-red-900 rounded-lg">
            <div className="flex items-center gap-2">
              <i className="fa-solid fa-circle-exclamation text-red-700" aria-hidden="true" />
              <span>{pdfError}</span>
            </div>
            <button
              type="button"
              onClick={() => setPdfError(null)}
              className="text-red-700 hover:text-red-900 font-semibold cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {pdfNotice && (
          <div className="space-y-3 bg-blue-50/70 border border-blue-200 rounded-lg p-3.5 text-xs text-blue-950">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <i
                  className="fa-solid fa-circle-check text-blue-800 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  {pdfNotice.isFallback
                    ? `Dialog print browser tidak tersedia di mode pratinjau, file PDF "${pdfNotice.filename}" telah dibuat dan diunduh otomatis.`
                    : `File PDF "${pdfNotice.filename}" berhasil dibuat dan diunduh.`}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={pdfNotice.url}
                  download={pdfNotice.filename}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-800 text-white font-semibold hover:bg-blue-900 transition-colors"
                >
                  <i className="fa-solid fa-download text-[11px]" aria-hidden="true" />
                  <span>Unduh Ulang</span>
                </a>
                <button
                  type="button"
                  onClick={() => setShowPdfPreview((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-blue-300 bg-white text-blue-900 font-semibold hover:bg-blue-50 transition-colors cursor-pointer"
                >
                  <i className="fa-solid fa-eye text-[11px]" aria-hidden="true" />
                  <span>{showPdfPreview ? "Tutup PDF" : "Pratinjau PDF"}</span>
                </button>
              </div>
            </div>

            {showPdfPreview && (
              <div className="border border-blue-200 rounded-md overflow-hidden bg-white">
                <iframe
                  src={pdfNotice.url}
                  title="Pratinjau PDF Raport"
                  className="w-full h-[640px]"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* FORMAT 1: RAPOR IDENTITAS */}
      {activeTab === "identitas" ? (
        <div className="space-y-8 print:space-y-0">
          <article className="bg-white border border-neutral-300 rounded-xl p-10 sm:p-16 min-h-[780px] flex flex-col justify-between text-center print:border-0 print:rounded-none print:p-8 print:min-h-[260mm]">
            <div className="pt-10 space-y-2">
              <div className="w-16 h-16 rounded-full border-2 border-neutral-800 flex items-center justify-center mx-auto mb-6 text-2xl text-neutral-800">
                <i className="fa-solid fa-graduation-cap" aria-hidden="true" />
              </div>
              <h2 className="text-2xl font-bold tracking-wide uppercase">
                RAPOR
              </h2>
              <p className="text-lg font-bold tracking-wide uppercase">
                PESERTA DIDIK
              </p>
              <p className="text-lg font-bold tracking-wide uppercase">
                SEKOLAH DASAR (SD)
              </p>
            </div>

            <div className="max-w-md mx-auto w-full space-y-5 py-10">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                  Nama Peserta Didik:
                </p>
                <div className="border-2 border-neutral-800 py-3 px-4 font-bold text-base">
                  {report.student.name}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                  NISN:
                </p>
                <div className="border-2 border-neutral-800 py-2.5 px-4 font-mono font-bold text-base">
                  {report.student.nisn || report.student.nis}
                </div>
              </div>
            </div>

            <div className="pb-6 space-y-1">
              <p className="text-sm font-bold uppercase tracking-wide">
                KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH
              </p>
              <p className="text-sm font-bold uppercase tracking-wide">
                REPUBLIK INDONESIA
              </p>
            </div>
          </article>

          <article className="bg-white border border-neutral-300 rounded-xl p-8 sm:p-10 text-neutral-900 print:border-0 print:rounded-none print:p-4 print:break-before-page space-y-6">
            <div className="text-center border-b-2 border-neutral-900 pb-3">
              <h2 className="text-base font-bold uppercase">
                RAPOR PESERTA DIDIK SEKOLAH DASAR (SD)
              </h2>
            </div>

            <table className="w-full text-xs sm:text-sm border-collapse">
              <tbody>
                {[
                  ["Nama Sekolah", report.school.schoolName],
                  ["NPSN", report.school.npsn],
                  ["Alamat Sekolah", report.school.address],
                  ["Kode Pos", report.school.postalCode || "—"],
                  ["Desa / Kelurahan", report.school.village || "—"],
                  ["Kecamatan", report.school.district || "—"],
                  ["Kabupaten / Kota", report.school.regency || "—"],
                  ["Provinsi", report.school.province || "—"],
                  ["Website", report.school.website || "—"],
                  ["e-mail", report.school.email || "—"],
                ].map(([label, value]) => (
                  <tr key={label} className="border-b border-neutral-100">
                    <td className="py-1.5 pr-4 w-48 text-neutral-600">
                      {label}
                    </td>
                    <td className="py-1.5 w-4">:</td>
                    <td className="py-1.5 font-medium">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="pt-2">
              <h3 className="text-sm font-bold uppercase text-center mb-3">
                IDENTITAS PESERTA DIDIK
              </h3>
              <table className="w-full text-xs sm:text-sm border-collapse">
                <tbody>
                  {[
                    ["1.", "Nama Peserta Didik", report.student.name],
                    [
                      "2.",
                      "NISN / NIS",
                      `${report.student.nisn || "—"} / ${report.student.nis}`,
                    ],
                    ["3.", "Tempat, Tanggal Lahir", birthTtl || "—"],
                    [
                      "4.",
                      "Jenis Kelamin",
                      report.student.gender === "P"
                        ? "Perempuan"
                        : "Laki-laki",
                    ],
                    ["5.", "Agama", report.student.religion || "Islam"],
                    [
                      "6.",
                      "Alamat Peserta Didik",
                      studentAddressFull || "—",
                    ],
                    ["7.", "Nama Orang Tua", ""],
                    ["", "a. Ayah", report.student.fatherName || "—"],
                    ["", "b. Ibu", report.student.motherName || "—"],
                    ["8.", "Pekerjaan Orang Tua", ""],
                    ["", "a. Ayah", report.student.fatherJob || "—"],
                    ["", "b. Ibu", report.student.motherJob || "—"],
                    ["9.", "Alamat Orang Tua", ""],
                    ["", "a. Jalan", report.student.parentAddress || "—"],
                    [
                      "",
                      "b. Desa / Kelurahan",
                      report.student.parentVillage || "—",
                    ],
                    [
                      "",
                      "c. Kecamatan",
                      report.student.parentDistrict || "—",
                    ],
                    [
                      "",
                      "d. Kabupaten / Kota",
                      report.student.parentRegency || "—",
                    ],
                    [
                      "",
                      "e. Provinsi",
                      report.student.parentProvince || "—",
                    ],
                    ["10.", "Wali Peserta Didik", ""],
                    ["", "a. Nama", report.student.guardianName || "—"],
                    ["", "b. Pekerjaan", report.student.guardianJob || "—"],
                    ["", "c. Alamat", report.student.guardianAddress || "—"],
                  ].map(([no, label, val], i) => (
                    <tr key={i} className="border-b border-neutral-100">
                      <td className="py-1 w-8 text-neutral-500">{no}</td>
                      <td className="py-1 pr-3 w-48 text-neutral-700">
                        {label}
                      </td>
                      <td className="py-1 w-4">{val !== "" ? ":" : ""}</td>
                      <td className="py-1 font-medium">{val}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-6">
              <div className="w-64 text-xs sm:text-sm space-y-16">
                <div>
                  <p>{reportSignatureLocation}</p>
                  <p className="font-semibold">Kepala Sekolah,</p>
                </div>
                <div>
                  <p className="font-bold underline">
                    {report.school.principalName}
                  </p>
                  {report.school.principalNip && (
                    <p className="font-mono text-xs">
                      NIP. {report.school.principalNip}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </article>
        </div>
      ) : (
        /* FORMAT 2 & 3: RAPOR SEMESTER 1 & SEMESTER 2 */
        <article className="bg-white border border-neutral-300 rounded-xl p-8 sm:p-10 print:border-0 print:rounded-none print:p-0 text-neutral-900 space-y-5">
          <div className="text-center border-b-2 border-neutral-900 pb-3">
            <h2 className="text-base sm:text-lg font-bold uppercase tracking-wide">
              LAPORAN HASIL BELAJAR (RAPOR)
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1 text-xs">
            <table className="w-full border-collapse">
              <tbody>
                <tr>
                  <td className="py-0.5 w-36 text-neutral-600">
                    Nama Peserta Didik
                  </td>
                  <td className="py-0.5 w-3">:</td>
                  <td className="py-0.5 font-semibold">
                    {report.student.name}
                  </td>
                </tr>
                <tr>
                  <td className="py-0.5 text-neutral-600">NISN / NIS</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5 font-mono">
                    {report.student.nisn || "—"} / {report.student.nis}
                  </td>
                </tr>
                <tr>
                  <td className="py-0.5 text-neutral-600">Sekolah</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5 font-semibold">
                    {report.school.schoolName}
                  </td>
                </tr>
                <tr>
                  <td className="py-0.5 text-neutral-600 align-top">Alamat</td>
                  <td className="py-0.5 align-top">:</td>
                  <td className="py-0.5">{report.school.address}</td>
                </tr>
              </tbody>
            </table>

            <table className="w-full border-collapse">
              <tbody>
                <tr>
                  <td className="py-0.5 w-32 text-neutral-600">Kelas</td>
                  <td className="py-0.5 w-3">:</td>
                  <td className="py-0.5 font-semibold">
                    {report.student.className}
                  </td>
                </tr>
                <tr>
                  <td className="py-0.5 text-neutral-600">Fase</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5 font-semibold">
                    {report.school.phase}
                  </td>
                </tr>
                <tr>
                  <td className="py-0.5 text-neutral-600">Semester</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5 font-semibold">
                    {formatSemesterLabel(
                      activeTab === "semester2" ? "Genap" : "Ganjil"
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="py-0.5 text-neutral-600">Tahun Pelajaran</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5 font-mono font-semibold">
                    {report.academicYear}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full border border-neutral-800 text-xs border-collapse">
              <thead>
                <tr className="bg-neutral-100 text-neutral-900">
                  <th className="border border-neutral-800 py-2 px-2 text-center w-9">
                    No
                  </th>
                  <th className="border border-neutral-800 py-2 px-2.5 text-left w-52">
                    Muatan Pelajaran
                  </th>
                  <th className="border border-neutral-800 py-2 px-2 text-center w-16">
                    Nilai Akhir
                  </th>
                  <th className="border border-neutral-800 py-2 px-2.5 text-left">
                    Capaian Kompetensi
                  </th>
                </tr>
              </thead>
              <tbody>
                {groupedSubjects.wajibMain.map((subj, idx) => {
                  const grade = findGradeForSubject(report.grades, subj);
                  return (
                    <tr key={subj.code}>
                      <td className="border border-neutral-800 py-1.5 px-2 text-center font-mono tabular-nums align-top">
                        {idx + 1}.
                      </td>
                      <td className="border border-neutral-800 py-1.5 px-2.5 font-medium align-top">
                        {subj.name}
                      </td>
                      <td className="border border-neutral-800 py-1.5 px-2 text-center font-mono tabular-nums font-bold align-top">
                        {grade ? grade.finalScore : ""}
                      </td>
                      <td className="border border-neutral-800 py-1.5 px-2.5 text-neutral-800 align-top">
                        {grade?.notes || ""}
                      </td>
                    </tr>
                  );
                })}

                {groupedSubjects.seniList.length > 0 && (
                  <>
                    <tr>
                      <td className="border border-neutral-800 py-1.5 px-2 text-center font-mono align-top">
                        {groupedSubjects.wajibMain.length + 1}.
                      </td>
                      <td
                        colSpan={3}
                        className="border border-neutral-800 py-1.5 px-2.5 font-medium"
                      >
                        Seni (Pilihan)
                      </td>
                    </tr>
                    {groupedSubjects.seniList.map((subj) => {
                      const grade = findGradeForSubject(report.grades, subj);
                      return (
                        <tr key={subj.code}>
                          <td className="border border-neutral-800 py-1.5 px-2 text-center align-top" />
                          <td className="border border-neutral-800 py-1.5 pl-6 pr-2.5 align-top">
                            {subj.name}
                          </td>
                          <td className="border border-neutral-800 py-1.5 px-2 text-center font-mono tabular-nums font-bold align-top">
                            {grade ? grade.finalScore : ""}
                          </td>
                          <td className="border border-neutral-800 py-1.5 px-2.5 text-neutral-800 align-top">
                            {grade?.notes || ""}
                          </td>
                        </tr>
                      );
                    })}
                  </>
                )}

                {groupedSubjects.pilihan.length > 0 && (
                  <>
                    <tr className="bg-neutral-100 font-bold">
                      <td
                        colSpan={4}
                        className="border border-neutral-800 py-1.5 px-2.5 uppercase"
                      >
                        Mata Pelajaran Pilihan
                      </td>
                    </tr>
                    {groupedSubjects.pilihan.map((subj, idx) => {
                      const grade = findGradeForSubject(report.grades, subj);
                      return (
                        <tr key={subj.code}>
                          <td className="border border-neutral-800 py-1.5 px-2 text-center font-mono tabular-nums align-top">
                            {idx + 1}.
                          </td>
                          <td className="border border-neutral-800 py-1.5 px-2.5 font-medium align-top">
                            {subj.name}
                          </td>
                          <td className="border border-neutral-800 py-1.5 px-2 text-center font-mono tabular-nums font-bold align-top">
                            {grade ? grade.finalScore : ""}
                          </td>
                          <td className="border border-neutral-800 py-1.5 px-2.5 text-neutral-800 align-top">
                            {grade?.notes || ""}
                          </td>
                        </tr>
                      );
                    })}
                  </>
                )}

                {groupedSubjects.mulok.length > 0 && (
                  <>
                    <tr className="bg-neutral-100 font-bold">
                      <td
                        colSpan={4}
                        className="border border-neutral-800 py-1.5 px-2.5 uppercase"
                      >
                        Muatan Lokal
                      </td>
                    </tr>
                    {groupedSubjects.mulok.map((subj, idx) => {
                      const grade = findGradeForSubject(report.grades, subj);
                      return (
                        <tr key={subj.code}>
                          <td className="border border-neutral-800 py-1.5 px-2 text-center font-mono tabular-nums align-top">
                            {idx + 1}.
                          </td>
                          <td className="border border-neutral-800 py-1.5 px-2.5 font-medium align-top">
                            {subj.name}
                          </td>
                          <td className="border border-neutral-800 py-1.5 px-2 text-center font-mono tabular-nums font-bold align-top">
                            {grade ? grade.finalScore : ""}
                          </td>
                          <td className="border border-neutral-800 py-1.5 px-2.5 text-neutral-800 align-top">
                            {grade?.notes || ""}
                          </td>
                        </tr>
                      );
                    })}
                  </>
                )}

                {groupedSubjects.extraManualGrades.map((g, idx) => (
                  <tr key={g.id}>
                    <td className="border border-neutral-800 py-1.5 px-2 text-center font-mono tabular-nums align-top">
                      +{idx + 1}
                    </td>
                    <td className="border border-neutral-800 py-1.5 px-2.5 font-medium align-top">
                      {g.subject}
                    </td>
                    <td className="border border-neutral-800 py-1.5 px-2 text-center font-mono tabular-nums font-bold align-top">
                      {g.finalScore}
                    </td>
                    <td className="border border-neutral-800 py-1.5 px-2.5 text-neutral-800 align-top">
                      {g.notes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-bold uppercase">KOKURIKULER</h3>
            <div className="border border-neutral-800 p-3 text-xs space-y-1.5 min-h-[48px]">
              {report.kokurikuler.length > 0 ? (
                report.kokurikuler.map((k) => <p key={k.id}>{k.narrative}</p>)
              ) : (
                <p className="text-neutral-500">
                  Belum ada catatan capaian kokurikuler untuk semester ini.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-bold uppercase">EKSTRAKURIKULER</h3>
            <table className="w-full border border-neutral-800 text-xs border-collapse">
              <thead>
                <tr className="bg-neutral-100">
                  <th className="border border-neutral-800 py-1.5 px-2 w-9 text-center">
                    No
                  </th>
                  <th className="border border-neutral-800 py-1.5 px-2.5 text-left w-44">
                    Bidang
                  </th>
                  <th className="border border-neutral-800 py-1.5 px-2 text-center w-20">
                    Predikat
                  </th>
                  <th className="border border-neutral-800 py-1.5 px-2.5 text-left">
                    Keterangan
                  </th>
                </tr>
              </thead>
              <tbody>
                {report.extracurriculars.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="border border-neutral-800 py-2 px-3 text-center text-neutral-500"
                    >
                      {report.attendance.extracurricular || "—"}
                    </td>
                  </tr>
                ) : (
                  report.extracurriculars.map((ek, idx) => (
                    <tr key={ek.id}>
                      <td className="border border-neutral-800 py-1.5 px-2 text-center font-mono tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="border border-neutral-800 py-1.5 px-2.5 font-medium">
                        {ek.name}
                      </td>
                      <td className="border border-neutral-800 py-1.5 px-2 text-center font-mono font-bold">
                        {ek.predicate}
                      </td>
                      <td className="border border-neutral-800 py-1.5 px-2.5">
                        {ek.description}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {activeTab === "semester2" && (
            <div className="border border-neutral-800 p-3 text-xs space-y-1 bg-neutral-50/50">
              <p className="font-bold">Keputusan:</p>
              <p>
                Berdasarkan pencapaian seluruh kompetensi, peserta didik
                dinyatakan:
              </p>
              <p className="font-bold pt-0.5">
                {report.attendance.promotionStatus === "Tinggal"
                  ? "Tinggal di kelas"
                  : report.attendance.promotionStatus === "Naik"
                    ? "Naik ke kelas"
                    : "Naik / Tinggal*) kelas"}
                :{" "}
                <span className="underline">
                  {report.attendance.promotionTargetClass ||
                    report.student.className}
                </span>
              </p>
              <p className="text-[11px] text-neutral-600 italic">
                *) Coret yang tidak perlu
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-5 space-y-1.5">
              <h3 className="text-xs font-bold uppercase">KETIDAKHADIRAN</h3>
              <table className="w-full border border-neutral-800 text-xs border-collapse">
                <tbody>
                  <tr>
                    <td className="border border-neutral-800 py-1 px-2.5 w-8 text-center font-mono">
                      1
                    </td>
                    <td className="border border-neutral-800 py-1 px-2.5">
                      Sakit
                    </td>
                    <td className="border border-neutral-800 py-1 px-2.5 text-right font-mono tabular-nums w-20">
                      {report.attendance.sickDays} hari
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-neutral-800 py-1 px-2.5 text-center font-mono">
                      2
                    </td>
                    <td className="border border-neutral-800 py-1 px-2.5">
                      Izin
                    </td>
                    <td className="border border-neutral-800 py-1 px-2.5 text-right font-mono tabular-nums">
                      {report.attendance.permitDays} hari
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-neutral-800 py-1 px-2.5 text-center font-mono">
                      3
                    </td>
                    <td className="border border-neutral-800 py-1 px-2.5">
                      Tanpa Keterangan
                    </td>
                    <td className="border border-neutral-800 py-1 px-2.5 text-right font-mono tabular-nums">
                      {report.attendance.absentDays} hari
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="md:col-span-7 space-y-3">
              <div className="space-y-1">
                <h3 className="text-xs font-bold uppercase">
                  CATATAN WALI KELAS
                </h3>
                <div className="border border-neutral-800 p-2.5 text-xs min-h-[44px]">
                  {report.attendance.homeroomNotes ||
                    "Pertahankan prestasimu, tetap semangat, jangan lupa berdoa dan selalu berbakti kepada orang tua."}
                </div>
              </div>

              <div className="space-y-1">
                <h3 className="text-xs font-bold uppercase">
                  TANGGAPAN ORANG TUA/WALI MURID
                </h3>
                <div className="border border-neutral-800 p-2.5 text-xs min-h-[44px]">
                  {report.attendance.parentResponse || ""}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 text-xs space-y-8">
            <div className="grid grid-cols-2 gap-8">
              <div className="pl-4 space-y-14">
                <div>
                  <p className="text-neutral-600">&nbsp;</p>
                  <p className="font-semibold">Orang Tua,</p>
                </div>
                <p className="font-bold underline">{parentDisplay}</p>
              </div>

              <div className="pl-12 space-y-14">
                <div>
                  <p>{reportSignatureLocation}</p>
                  <p className="font-semibold">Wali Kelas,</p>
                </div>
                <div>
                  <p className="font-bold underline">
                    {homeroomTeacherDisplay}
                  </p>
                  {report.school.homeroomTeacherNip && (
                    <p className="font-mono text-[11px]">
                      NIP. {report.school.homeroomTeacherNip}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="text-center space-y-14 pt-2">
              <div>
                <p>Mengetahui,</p>
                <p className="font-semibold">Kepala Sekolah</p>
              </div>
              <div>
                <p className="font-bold underline">
                  {report.school.principalName}
                </p>
                {report.school.principalNip && (
                  <p className="font-mono text-[11px]">
                    NIP. {report.school.principalNip}
                  </p>
                )}
              </div>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}

export default function RaportDetailPage() {
  return (
    <Suspense fallback={<RaportSkeleton />}>
      <RaportDetailContent />
    </Suspense>
  );
}
