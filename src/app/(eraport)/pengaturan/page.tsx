"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { formatApiErrorMessage } from "@/lib/api-error.ts";
import type { SchoolSettingsDTO, SemesterType } from "@/types/raport";

function normalizePhase(raw: string | null | undefined): "A" | "B" | "C" {
  const upper = (raw ?? "").trim().toUpperCase();
  if (upper.includes("C")) return "C";
  if (upper.includes("B")) return "B";
  return "A";
}

function mapSettingsToForm(settings: SchoolSettingsDTO) {
  return {
    schoolName: settings.schoolName ?? "",
    npsn: settings.npsn ?? "",
    address: settings.address ?? "",
    street: settings.street ?? "",
    rt: settings.rt ?? "",
    rw: settings.rw ?? "",
    dusun: settings.dusun ?? "",
    village: settings.village ?? "",
    district: settings.district ?? "",
    regency: settings.regency ?? "",
    province: settings.province ?? "",
    postalCode: settings.postalCode ?? "",
    website: settings.website ?? "",
    email: settings.email ?? "",
    phase: normalizePhase(settings.phase),
    className: settings.className ?? "1 (satu)",
    homeroomTeacherName: settings.homeroomTeacherName ?? "",
    homeroomTeacherNip: settings.homeroomTeacherNip ?? "",
    reportPlace: settings.reportPlace ?? "",
    reportDate: settings.reportDate ?? "",
    principalName: settings.principalName ?? "",
    principalNip: settings.principalNip ?? "",
    academicYear: settings.academicYear ?? "",
    activeSemester: (settings.activeSemester === "Genap"
      ? "Genap"
      : "Ganjil") as SemesterType,
  };
}

export default function SchoolSettingsPage() {
  const router = useRouter();
  const [form, setForm] = useState<ReturnType<typeof mapSettingsToForm> | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success || !json.data) {
        setLoadError(
          formatApiErrorMessage(json, "Gagal memuat profil sekolah.")
        );
        return;
      }
      setForm(mapSettingsToForm(json.data as SchoolSettingsDTO));
    } catch {
      setLoadError("Terjadi kesalahan jaringan saat memuat profil sekolah.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify(form),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setFeedback({
          type: "error",
          text: formatApiErrorMessage(json, "Gagal menyimpan profil sekolah."),
        });
        return;
      }
      if (json.data) {
        setForm(mapSettingsToForm(json.data as SchoolSettingsDTO));
      }
      setFeedback({
        type: "success",
        text: json.message ?? "Profil sekolah berhasil diperbarui.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menyimpan profil sekolah.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-4xl animate-pulse">
        <div className="h-96 bg-white border border-neutral-200 rounded-xl" />
      </div>
    );
  }

  if (loadError || !form) {
    return (
      <div className="max-w-4xl bg-white border border-red-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2.5 text-sm text-red-900">
          <i
            className="fa-solid fa-circle-exclamation text-red-700"
            aria-hidden="true"
          />
          <span>{loadError ?? "Profil sekolah tidak tersedia."}</span>
        </div>
        <button
          type="button"
          onClick={() => void loadSettings()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 cursor-pointer"
        >
          <i className="fa-solid fa-rotate-right" aria-hidden="true" />
          <span>Muat Ulang</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 rounded-lg border text-sm flex items-center justify-between gap-4 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-red-50 border-red-200 text-red-900"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <i
              className={
                feedback.type === "success"
                  ? "fa-solid fa-circle-check text-emerald-700"
                  : "fa-solid fa-circle-exclamation text-red-700"
              }
              aria-hidden="true"
            />
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs opacity-75 hover:opacity-100 cursor-pointer"
            aria-label="Tutup pemberitahuan"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-neutral-200 rounded-xl p-6 space-y-6"
      >
        <div className="pb-4 border-b border-neutral-200">
          <h2 className="text-base font-bold text-neutral-900">
            Identitas Sekolah & Rombel (Sesuai Sheet Sekolah ID)
          </h2>
          <p className="text-xs text-neutral-500 mt-1">
            Seluruh kolom ini digunakan pada halaman Identitas Sekolah, Rapor
            Semester 1, dan Rapor Semester 2.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Nama Sekolah *
            </label>
            <input
              type="text"
              required
              value={form.schoolName}
              onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              NPSN *
            </label>
            <input
              type="text"
              required
              value={form.npsn}
              onChange={(e) => setForm({ ...form, npsn: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Alamat Lengkap Kop Sekolah *
            </label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Jalan
            </label>
            <input
              type="text"
              value={form.street}
              onChange={(e) => setForm({ ...form, street: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Dusun
            </label>
            <input
              type="text"
              value={form.dusun}
              onChange={(e) => setForm({ ...form, dusun: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                RT
              </label>
              <input
                type="text"
                value={form.rt}
                onChange={(e) => setForm({ ...form, rt: e.target.value })}
                className="w-full px-2.5 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                RW
              </label>
              <input
                type="text"
                value={form.rw}
                onChange={(e) => setForm({ ...form, rw: e.target.value })}
                className="w-full px-2.5 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Kode Pos
              </label>
              <input
                type="text"
                value={form.postalCode}
                onChange={(e) =>
                  setForm({ ...form, postalCode: e.target.value })
                }
                className="w-full px-2.5 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Desa / Kelurahan
            </label>
            <input
              type="text"
              value={form.village}
              onChange={(e) => setForm({ ...form, village: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Kecamatan
            </label>
            <input
              type="text"
              value={form.district}
              onChange={(e) => setForm({ ...form, district: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Kabupaten / Kota
            </label>
            <input
              type="text"
              value={form.regency}
              onChange={(e) => setForm({ ...form, regency: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Provinsi
            </label>
            <input
              type="text"
              value={form.province}
              onChange={(e) => setForm({ ...form, province: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Website Sekolah
            </label>
            <input
              type="text"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              E-mail Sekolah
            </label>
            <input
              type="text"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-neutral-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Fase Kurikulum
            </label>
            <select
              value={form.phase}
              onChange={(e) =>
                setForm({ ...form, phase: normalizePhase(e.target.value) })
              }
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            >
              <option value="A">Fase A (Kelas 1–2)</option>
              <option value="B">Fase B (Kelas 3–4)</option>
              <option value="C">Fase C (Kelas 5–6)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Kelas Aktif
            </label>
            <input
              type="text"
              value={form.className}
              onChange={(e) => setForm({ ...form, className: e.target.value })}
              placeholder="1 (satu)"
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Semester Aktif *
            </label>
            <select
              value={form.activeSemester}
              onChange={(e) =>
                setForm({
                  ...form,
                  activeSemester:
                    e.target.value === "Genap" ? "Genap" : "Ganjil",
                })
              }
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            >
              <option value="Ganjil">1 (Ganjil)</option>
              <option value="Genap">2 (Genap)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Tahun Pelajaran *
            </label>
            <input
              type="text"
              required
              value={form.academicYear}
              onChange={(e) =>
                setForm({ ...form, academicYear: e.target.value })
              }
              placeholder="2025-2026"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Tempat Penetapan Rapor
            </label>
            <input
              type="text"
              value={form.reportPlace}
              onChange={(e) =>
                setForm({ ...form, reportPlace: e.target.value })
              }
              placeholder="Tumpang"
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Tanggal Rapor
            </label>
            <input
              type="text"
              value={form.reportDate}
              onChange={(e) => setForm({ ...form, reportDate: e.target.value })}
              placeholder="20 Desember 2025"
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Nama Kepala Sekolah *
            </label>
            <input
              type="text"
              required
              value={form.principalName}
              onChange={(e) =>
                setForm({ ...form, principalName: e.target.value })
              }
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              NIP Kepala Sekolah
            </label>
            <input
              type="text"
              value={form.principalNip}
              onChange={(e) =>
                setForm({ ...form, principalNip: e.target.value })
              }
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div className="hidden lg:block" />

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              Nama Guru Kelas
            </label>
            <input
              type="text"
              value={form.homeroomTeacherName}
              onChange={(e) =>
                setForm({ ...form, homeroomTeacherName: e.target.value })
              }
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              NIP / NIPPPK Guru Kelas
            </label>
            <input
              type="text"
              value={form.homeroomTeacherNip}
              onChange={(e) =>
                setForm({ ...form, homeroomTeacherNip: e.target.value })
              }
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 disabled:opacity-60 cursor-pointer"
          >
            <i className="fa-solid fa-floppy-disk" aria-hidden="true" />
            <span>{saving ? "Menyimpan..." : "Simpan Profil Sekolah"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
