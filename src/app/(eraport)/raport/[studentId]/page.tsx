import { notFound } from "next/navigation";
import ReportPrintView from "@/components/raport/ReportPrintView";
import { getStudentReportData, listStudents } from "@/db/raport.ts";
import type { SemesterType } from "@/types/raport";

export const dynamic = "force-dynamic";

interface RaportDetailPageProps {
  params: Promise<{ studentId: string }>;
  searchParams: Promise<{ semester?: string; academicYear?: string }>;
}

export default async function RaportDetailPage({
  params,
  searchParams,
}: RaportDetailPageProps) {
  const [{ studentId }, resolvedSearch] = await Promise.all([
    params,
    searchParams,
  ]);

  const numericId = Number(studentId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    notFound();
  }

  const semester: SemesterType | undefined =
    resolvedSearch.semester === "Ganjil" || resolvedSearch.semester === "Genap"
      ? resolvedSearch.semester
      : undefined;

  const [students, report] = await Promise.all([
    listStudents(),
    getStudentReportData(numericId, semester, resolvedSearch.academicYear),
  ]);

  if (!report) {
    notFound();
  }

  const generatedDate = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <ReportPrintView
      report={report}
      students={students}
      generatedDate={generatedDate}
    />
  );
}
