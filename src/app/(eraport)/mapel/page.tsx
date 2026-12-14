import SubjectsTpClient from "@/components/mapel/SubjectsTpClient";
import {
  getSchoolSettings,
  listLearningObjectives,
  listSubjects,
} from "@/db/raport.ts";

export const dynamic = "force-dynamic";

export default async function MapelPage() {
  const [school, subjects, objectives] = await Promise.all([
    getSchoolSettings(),
    listSubjects(),
    listLearningObjectives(),
  ]);

  return (
    <SubjectsTpClient
      initialSubjects={subjects}
      initialObjectives={objectives}
      defaultSemester={school.activeSemester}
    />
  );
}
