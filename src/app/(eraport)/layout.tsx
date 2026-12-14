import AppShell from "@/components/shared/AppShell";
import { getSchoolSettings } from "@/db/raport.ts";

export const dynamic = "force-dynamic";

export default async function EraportLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const school = await getSchoolSettings();

  return (
    <AppShell
      schoolName={school.schoolName || "e-Raport SD"}
      activeSemester={school.activeSemester}
      academicYear={school.academicYear}
    >
      {children}
    </AppShell>
  );
}
