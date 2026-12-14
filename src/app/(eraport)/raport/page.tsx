import Link from "next/link";
import ReportPrintView from "@/components/raport/ReportPrintView";
import {
  getSchoolSettings,
  getStudentReportData,
  listStudents,
} from "@/db/raport.ts";

export const dynamic = "force-dynamic";

export default async function RaportIndexPage() {
  const [school, students] = await Promise.all([
    getSchoolSettings(),
    listStudents(),
  ]);

  const firstStudent = students[0];
  const report = firstStudent
    ? await getStudentReportData(
        firstStudent.id,
        school.activeSemester,
        firstStudent.academicYear || school.academicYear
      )
    : null;

  const generatedDate = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  if (!report) {
    return (
      <div className="bg-white border border-neutral-200 rounded-xl p-12 text-center">
        <div className="w-11 h-11 rounded-lg bg-neutral-100 text-neutral-500 flex items-center justify-center mx-auto mb-4">
          <i className="fa-solid fa-print" aria-hidden="true" />
        </div>
        <h2 className="text-base font-bold text-neutral-900 mb-1">
          Belum ada murid untuk dicetak
        </h2>
        <p className="text-sm text-neutral-600 mb-6">
          Tambahkan data murid dan input nilai semester terlebih dahulu untuk
          mencetak lembar raport.
        </p>
        <Link
          href="/murid"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900"
        >
          <i className="fa-solid fa-plus" aria-hidden="true" />
          <span>Input Data Murid</span>
        </Link>
      </div>
    );
  }

  return (
    <ReportPrintView
      report={report}
      students={students}
      generatedDate={generatedDate}
    />
  );
}
