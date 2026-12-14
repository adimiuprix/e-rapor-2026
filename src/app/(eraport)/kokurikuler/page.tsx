import KokurikulerClient from "@/components/kokurikuler/KokurikulerClient";
import {
  getSchoolSettings,
  listExtracurricularBank,
  listKokurikulerPrograms,
  listKokurikulerScores,
  listStudents,
} from "@/db/raport.ts";

export const dynamic = "force-dynamic";

export default async function KokurikulerPage() {
  const school = await getSchoolSettings();
  const [students, programs, scores, bank] = await Promise.all([
    listStudents(),
    listKokurikulerPrograms(),
    listKokurikulerScores({
      semester: school.activeSemester,
      academicYear: school.academicYear,
    }),
    listExtracurricularBank(),
  ]);

  return (
    <KokurikulerClient
      students={students}
      initialPrograms={programs}
      initialScores={scores}
      initialBank={bank}
      defaultSemester={school.activeSemester}
      defaultAcademicYear={school.academicYear}
    />
  );
}
