import Link from "next/link";
import { getDashboardOverview } from "@/db/raport.ts";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const overview = await getDashboardOverview();
  const { school } = overview;

  return (
    <div className="space-y-8">
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-neutral-500 mb-2">
            <span className="text-xs font-medium">Total Murid</span>
            <i
              className="fa-solid fa-user-graduate text-xs"
              aria-hidden="true"
            />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-neutral-900">
            {overview.studentCount}
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-neutral-500 mb-2">
            <span className="text-xs font-medium">Mata Pelajaran Aktif</span>
            <i className="fa-solid fa-list-check text-xs" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-neutral-900">
            {overview.subjectCount}
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-neutral-500 mb-2">
            <span className="text-xs font-medium">
              Nilai Semester {school.activeSemester}
            </span>
            <i className="fa-solid fa-book-open text-xs" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-neutral-900">
            {overview.activeGradeCount}
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-neutral-500 mb-2">
            <span className="text-xs font-medium">Rata-Rata Nilai</span>
            <i className="fa-solid fa-chart-line text-xs" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-blue-800">
            {overview.averageScore}
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/import"
          className="bg-white border border-neutral-200 rounded-xl p-5 hover:border-blue-800 transition-colors flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between">
            <span className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center text-sm">
              <i className="fa-solid fa-file-excel" aria-hidden="true" />
            </span>
            <i
              className="fa-solid fa-arrow-right text-xs text-neutral-400"
              aria-hidden="true"
            />
          </div>
          <div>
            <h2 className="text-sm font-bold text-neutral-900">
              Import Workbook Excel
            </h2>
            <p className="text-xs text-neutral-500 mt-1">
              Unggah file aplikasi V1.4 (.xlsm/.xlsx) untuk migrasi data otomatis.
            </p>
          </div>
        </Link>

        <Link
          href="/murid"
          className="bg-white border border-neutral-200 rounded-xl p-5 hover:border-blue-800 transition-colors flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between">
            <span className="w-9 h-9 rounded-lg bg-blue-50 text-blue-800 flex items-center justify-center text-sm">
              <i className="fa-solid fa-user-graduate" aria-hidden="true" />
            </span>
            <i
              className="fa-solid fa-arrow-right text-xs text-neutral-400"
              aria-hidden="true"
            />
          </div>
          <div>
            <h2 className="text-sm font-bold text-neutral-900">
              Biodata Dapodik Murid
            </h2>
            <p className="text-xs text-neutral-500 mt-1">
              Kelola NIS/NISN, agama, TTL, alamat, orang tua, dan wali murid.
            </p>
          </div>
        </Link>

        <Link
          href="/nilai"
          className="bg-white border border-neutral-200 rounded-xl p-5 hover:border-blue-800 transition-colors flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between">
            <span className="w-9 h-9 rounded-lg bg-blue-50 text-blue-800 flex items-center justify-center text-sm">
              <i className="fa-solid fa-book-open" aria-hidden="true" />
            </span>
            <i
              className="fa-solid fa-arrow-right text-xs text-neutral-400"
              aria-hidden="true"
            />
          </div>
          <div>
            <h2 className="text-sm font-bold text-neutral-900">
              Nilai TP & Deskripsi KKTP
            </h2>
            <p className="text-xs text-neutral-500 mt-1">
              Input Sumatif Harian & Akhir per TP dengan narasi rapor otomatis.
            </p>
          </div>
        </Link>

        <Link
          href="/raport"
          className="bg-white border border-neutral-200 rounded-xl p-5 hover:border-blue-800 transition-colors flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between">
            <span className="w-9 h-9 rounded-lg bg-blue-50 text-blue-800 flex items-center justify-center text-sm">
              <i className="fa-solid fa-print" aria-hidden="true" />
            </span>
            <i
              className="fa-solid fa-arrow-right text-xs text-neutral-400"
              aria-hidden="true"
            />
          </div>
          <div>
            <h2 className="text-sm font-bold text-neutral-900">
              Cetak 3 Format Raport
            </h2>
            <p className="text-xs text-neutral-500 mt-1">
              Cetak PDF Identitas, Semester 1, dan Semester 2 beserta kenaikan kelas.
            </p>
          </div>
        </Link>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-neutral-900">
              Daftar Murid Terbaru
            </h2>
            <Link
              href="/murid"
              className="text-xs font-semibold text-blue-800 hover:underline"
            >
              Kelola Murid
            </Link>
          </div>
          {overview.recentStudents.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-500">
              Belum ada murid terdaftar.{" "}
              <Link href="/import" className="text-blue-800 font-semibold">
                Import dari Excel V1.4
              </Link>{" "}
              atau{" "}
              <Link href="/murid" className="text-blue-800 font-semibold">
                tambah murid manual
              </Link>
              .
            </div>
          ) : (
            <div className="divide-y divide-neutral-200">
              {overview.recentStudents.map((s) => (
                <div
                  key={s.id}
                  className="px-5 py-3 flex items-center justify-between gap-4 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-neutral-900 truncate">
                      {s.name}
                    </p>
                    <p className="text-xs text-neutral-500 font-mono">
                      {s.nis} · {s.className} · {s.religion}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/nilai?studentId=${s.id}`}
                      className="px-2.5 py-1 text-xs font-medium rounded border border-neutral-200 text-neutral-700 hover:bg-neutral-50"
                    >
                      Nilai
                    </Link>
                    <Link
                      href={`/raport/${s.id}`}
                      className="px-2.5 py-1 text-xs font-medium rounded border border-neutral-200 text-blue-800 hover:bg-blue-50"
                    >
                      Raport
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-neutral-900">
              Profil Sekolah & Wali Kelas
            </h2>
            <Link
              href="/pengaturan"
              className="text-xs font-semibold text-blue-800 hover:underline"
            >
              Ubah Profil
            </Link>
          </div>
          <div className="p-5 space-y-3 text-xs">
            <div className="flex justify-between gap-4">
              <span className="text-neutral-500">Nama Sekolah</span>
              <span className="font-semibold text-neutral-900 text-right">
                {school.schoolName}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-neutral-500">NPSN</span>
              <span className="font-mono text-neutral-800">{school.npsn}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-neutral-500">Fase / Kelas</span>
              <span className="font-semibold text-neutral-900">
                Fase {school.phase} · Kelas {school.className}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-neutral-500">Kepala Sekolah</span>
              <span className="font-medium text-neutral-900 text-right">
                {school.principalName}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-neutral-500">Guru Kelas Aktif</span>
              <span className="font-medium text-neutral-900 text-right">
                {school.homeroomTeacherName || "—"}
              </span>
            </div>
            <div className="flex justify-between gap-4 pt-2 border-t border-neutral-100">
              <span className="text-neutral-500">Tanggal Rapor</span>
              <span className="font-medium text-neutral-800">
                {school.reportPlace ? `${school.reportPlace}, ` : ""}
                {school.reportDate || "Belum diatur"}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
