import TeachersClient from "@/components/teachers/TeachersClient";
import { listTeachers } from "@/db/raport.ts";

export const dynamic = "force-dynamic";

export default async function TeachersPage() {
  const teachers = await listTeachers();
  return <TeachersClient initialTeachers={teachers} />;
}
