import AppShell from "@/components/shared/AppShell";
import { isDatabaseConfigured } from "@/db/index.ts";
import { getSchoolSettings } from "@/db/raport.ts";

export const dynamic = "force-dynamic";

export default async function EraportLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  if (process.env.NODE_ENV === "production" && !isDatabaseConfigured()) {
    return (
      <main className="min-h-screen bg-[#FAFAFA] flex items-center justify-center px-6">
        <div className="max-w-lg w-full bg-white border border-red-200 rounded-xl p-8 space-y-4">
          <div className="w-11 h-11 rounded-lg bg-red-50 text-red-700 flex items-center justify-center">
            <i className="fa-solid fa-database text-base" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-neutral-900">
            Koneksi Database Cloud Belum Terpasang
          </h1>
          <p className="text-sm text-neutral-700 leading-relaxed">
            Aplikasi pada mode publish belum menerima variabel{" "}
            <code className="font-mono text-xs bg-neutral-100 px-1.5 py-0.5 rounded">
              DATABASE_URL
            </code>
            . Tambahkan{" "}
            <code className="font-mono text-xs bg-neutral-100 px-1.5 py-0.5 rounded">
              DATABASE_URL
            </code>{" "}
            Supabase yang sama dengan mode dev pada konfigurasi environment
            publish agar seluruh data tersinkronisasi di satu database cloud.
          </p>
        </div>
      </main>
    );
  }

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
