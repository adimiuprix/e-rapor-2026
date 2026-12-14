import GradesClient from "@/components/grades/GradesClient";
import {
  getSchoolSettings,
  listGrades,
  listStudents,
  listSubjects,
  listTeachers,
} from "@/db/raport.ts";

export const dynamic = "force-dynamic";

interface GradesPageProps {
  searchParams: Promise<{ studentId?: string }>;
}

export default async function GradesPage({ searchParams }: GradesPageProps) {
  const resolvedSearchParams = await searchParams;
  const initialStudentId = resolvedSearchParams.studentId
    ? Number(resolvedSearchParams.studentId)
    : undefined;

  const [school, students, teachers, subjects, grades] = await Promise.all([
    getSchoolSettings(),
    listStudents(),
    listTeachers(),
    listSubjects(),
    listGrades(),
  ]);

  return (
    <GradesClient
      students={students}
      teachers={teachers}
      subjects={subjects}
      initialGrades={grades}
      defaultSemester={school.activeSemester}
      defaultAcademicYear={school.academicYear}
      initialStudentId={
        initialStudentId && Number.isInteger(initialStudentId)
          ? initialStudentId
          : undefined
      }
    />
  );
}
