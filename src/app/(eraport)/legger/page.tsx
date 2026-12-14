import LeggerClient from "@/components/legger/LeggerClient";
import { getLeggerSummary, listStudents } from "@/db/raport.ts";

export const dynamic = "force-dynamic";

export default async function LeggerPage() {
  const [legger, students] = await Promise.all([
    getLeggerSummary(),
    listStudents(),
  ]);

  const classOptions = Array.from(
    new Set(students.map((s) => s.className).filter(Boolean))
  ).sort();

  return <LeggerClient initialLegger={legger} classOptions={classOptions} />;
}
