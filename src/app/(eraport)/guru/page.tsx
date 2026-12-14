"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatApiErrorMessage } from "@/lib/api-error.ts";
import type { TeacherDTO } from "@/types/raport";

interface TeacherFormState {
  nip: string;
  name: string;
  subject: string;
  homeroomClass: string;
  phone: string;
  email: string;
}

const EMPTY_FORM: TeacherFormState = {
  nip: "",
  name: "",
  subject: "",
  homeroomClass: "",
  phone: "",
  email: "",
};

export default function TeachersPage() {
  const router = useRouter();
  const [teachers, setTeachers] = useState<TeacherDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<TeacherFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/teachers", { cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setLoadError(formatApiErrorMessage(json, "Gagal memuat data guru."));
        return;
      }
      setTeachers((json.data ?? []) as TeacherDTO[]);
    } catch {
      setLoadError("Terjadi kesalahan jaringan saat memuat data guru.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTeachers();
  }, [loadTeachers]);

  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.nip.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.homeroomClass.toLowerCase().includes(q)
    );
  }, [teachers, search]);

  const openCreateForm = () => {
    setEditingId(null);
    setConfirmDeleteId(null);
    setForm(EMPTY_FORM);
    setFeedback(null);
    setFormOpen(true);
  };

  const openEditForm = (teacher: TeacherDTO) => {
    setEditingId(teacher.id);
    setConfirmDeleteId(null);
    setForm({
      nip: teacher.nip,
      name: teacher.name,
      subject: teacher.subject,
      homeroomClass: teacher.homeroomClass,
      phone: teacher.phone,
      email: teacher.email,
    });
    setFeedback(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const url =
        editingId !== null ? `/api/teachers/${editingId}` : "/api/teachers";
      const method = editingId !== null ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        setFeedback({
          type: "error",
          text: formatApiErrorMessage(json, "Gagal menyimpan data guru."),
        });
        return;
      }

      if (editingId !== null) {
        setTeachers((prev) =>
          prev.map((item) => (item.id === editingId ? json.data : item))
        );
      } else {
        setTeachers((prev) => [...prev, json.data]);
      }

      setForm(EMPTY_FORM);
      setEditingId(null);
      setFormOpen(false);
      setFeedback({
        type: "success",
        text: json.message ?? "Data guru berhasil disimpan.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menyimpan data guru.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    setFeedback(null);
    try {
      const res = await fetch(`/api/teachers/${id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setFeedback({
          type: "error",
          text: formatApiErrorMessage(json, "Gagal menghapus data guru."),
        });
        return;
      }
      setTeachers((prev) => prev.filter((t) => t.id !== id));
      setConfirmDeleteId(null);
      setFeedback({
        type: "success",
        text: json.message ?? "Data guru berhasil dihapus.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menghapus data guru.",
      });
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-white border border-neutral-200 rounded-lg max-w-md" />
        <div className="h-64 bg-white border border-neutral-200 rounded-xl" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="bg-white border border-red-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2.5 text-sm text-red-900">
          <i
            className="fa-solid fa-circle-exclamation text-red-700"
            aria-hidden="true"
          />
          <span>{loadError}</span>
        </div>
        <button
          type="button"
          onClick={() => void loadTeachers()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 cursor-pointer"
        >
          <i className="fa-solid fa-rotate-right" aria-hidden="true" />
          <span>Muat Ulang</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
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
            className="text-xs font-medium opacity-75 hover:opacity-100 cursor-pointer"
            aria-label="Tutup pemberitahuan"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <i
            className="fa-solid fa-magnifying-glass text-xs text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari NIP, nama guru, mapel, atau wali kelas..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
          />
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
          <span>Tambah Guru</span>
        </button>
      </div>

      {/* Create / Edit Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-neutral-200">
            <h2 className="text-base font-bold text-neutral-900">
              {editingId !== null ? "Edit Data Guru" : "Input Data Guru Baru"}
            </h2>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setEditingId(null);
              }}
              className="text-xs font-medium text-neutral-500 hover:text-neutral-900 cursor-pointer"
            >
              Batal
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                NIP / Kode Guru *
              </label>
              <input
                type="text"
                required
                value={form.nip}
                onChange={(e) => setForm({ ...form, nip: e.target.value })}
                placeholder="198501012010011001"
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Nama Lengkap & Gelar *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Budi Santoso, S.Pd."
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Mata Pelajaran Utama *
              </label>
              <input
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="Matematika"
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Wali Kelas (Opsional)
              </label>
              <input
                type="text"
                value={form.homeroomClass}
                onChange={(e) =>
                  setForm({ ...form, homeroomClass: e.target.value })
                }
                placeholder="X-A"
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Nomor HP
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="081234567890"
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="budi@sekolah.sch.id"
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 disabled:opacity-60 cursor-pointer"
            >
              <i className="fa-solid fa-floppy-disk" aria-hidden="true" />
              <span>{submitting ? "Menyimpan..." : "Simpan Data Guru"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Table */}
      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        {filteredTeachers.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-11 h-11 rounded-lg bg-neutral-100 text-neutral-500 flex items-center justify-center mx-auto mb-4">
              <i className="fa-solid fa-chalkboard-user" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-semibold text-neutral-900 mb-1">
              {teachers.length === 0
                ? "Belum ada data guru"
                : "Data guru tidak ditemukan"}
            </h3>
            <p className="text-xs text-neutral-500 mb-5">
              {teachers.length === 0
                ? "Tambahkan data guru pengampu dan wali kelas untuk mulai mengelola penilaian."
                : "Coba ubah kata kunci pencarian NIP atau nama guru."}
            </p>
            {teachers.length === 0 && (
              <button
                type="button"
                onClick={openCreateForm}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 cursor-pointer"
              >
                <i className="fa-solid fa-plus" aria-hidden="true" />
                <span>Tambah Guru Pertama</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-600">
                  <th className="py-3 px-4">NIP</th>
                  <th className="py-3 px-4">Nama Guru</th>
                  <th className="py-3 px-4">Mata Pelajaran</th>
                  <th className="py-3 px-4">Wali Kelas</th>
                  <th className="py-3 px-4">Kontak</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-sm">
                {filteredTeachers.map((teacher) => (
                  <tr
                    key={teacher.id}
                    className="hover:bg-neutral-50/70 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-neutral-600 whitespace-nowrap">
                      {teacher.nip}
                    </td>
                    <td className="py-3 px-4 font-medium text-neutral-900">
                      {teacher.name}
                    </td>
                    <td className="py-3 px-4 text-neutral-700">
                      {teacher.subject}
                    </td>
                    <td className="py-3 px-4 text-neutral-700">
                      {teacher.homeroomClass || "—"}
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-500">
                      <div>{teacher.phone || "—"}</div>
                      {teacher.email && <div>{teacher.email}</div>}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {confirmDeleteId === teacher.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDelete(teacher.id)}
                            className="px-2.5 py-1 text-xs font-semibold rounded bg-red-700 text-white hover:bg-red-800 cursor-pointer"
                          >
                            Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 text-xs font-medium rounded border border-neutral-200 text-neutral-600 hover:bg-neutral-100 cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditForm(teacher)}
                            className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-neutral-200 text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                            title="Edit guru"
                          >
                            <i
                              className="fa-solid fa-pen-to-square mr-1.5 text-neutral-500"
                              aria-hidden="true"
                            />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(teacher.id)}
                            className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-neutral-200 text-red-700 hover:bg-red-50 cursor-pointer"
                            title="Hapus guru"
                          >
                            <i
                              className="fa-solid fa-trash text-[11px]"
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
