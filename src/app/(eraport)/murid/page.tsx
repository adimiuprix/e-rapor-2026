import StudentsClient from "@/components/students/StudentsClient";
import {
  getSchoolSettings,
  listStudents,
  listTeachers,
} from "@/db/raport.ts";

export const dynamic = "force-dynamic";

export default async function StudentsPage() {
  const [school, students, teachers] = await Promise.all([
    getSchoolSettings(),
    listStudents(),
    listTeachers(),
  ]);

  return (
    <StudentsClient
      initialStudents={students}
      teachers={teachers}
      defaultAcademicYear={school.academicYear}
    />
  );
}
