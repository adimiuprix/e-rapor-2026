import SchoolSettingsClient from "@/components/settings/SchoolSettingsClient";
import { getSchoolSettings } from "@/db/raport.ts";

export const dynamic = "force-dynamic";

export default async function SchoolSettingsPage() {
  const school = await getSchoolSettings();
  return <SchoolSettingsClient initialSettings={school} />;
}
