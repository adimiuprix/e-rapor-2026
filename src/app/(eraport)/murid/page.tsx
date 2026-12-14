"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatApiErrorMessage } from "@/lib/api-error.ts";
import type {
  GenderType,
  SchoolSettingsDTO,
  StudentDTO,
  TeacherDTO,
} from "@/types/raport";

interface StudentFormState {
  nis: string;
  nisn: string;
  name: string;
  nickname: string;
  gender: GenderType;
  religion: string;
  birthPlace: string;
  birthDate: string;
  className: string;
  academicYear: string;
  homeroomTeacherId: string;
  address: string;
  rt: string;
  rw: string;
  village: string;
  district: string;
  postalCode: string;
  fatherName: string;
  motherName: string;
  fatherJob: string;
  motherJob: string;
  parentAddress: string;
  parentVillage: string;
  parentDistrict: string;
  parentRegency: string;
  parentProvince: string;
  guardianName: string;
  guardianJob: string;
  guardianAddress: string;
  phone: string;
}

const RELIGIONS = ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu"];

function createEmptyStudentForm(defaultAcademicYear: string): StudentFormState {
  return {
    nis: "",
    nisn: "",
    name: "",
    nickname: "",
    gender: "L",
    religion: "Islam",
    birthPlace: "",
    birthDate: "",
    className: "1 (satu)",
    academicYear: defaultAcademicYear,
    homeroomTeacherId: "",
    address: "",
    rt: "",
    rw: "",
    village: "",
    district: "",
    postalCode: "",
    fatherName: "",
    motherName: "",
    fatherJob: "",
    motherJob: "",
    parentAddress: "",
    parentVillage: "",
    parentDistrict: "",
    parentRegency: "",
    parentProvince: "",
    guardianName: "",
    guardianJob: "",
    guardianAddress: "",
    phone: "",
  };
}

export default function StudentsPage() {
  const router = useRouter();
  const [students, setStudents] = useState<StudentDTO[]>([]);
  const [teachers, setTeachers] = useState<TeacherDTO[]>([]);
  const [defaultAcademicYear, setDefaultAcademicYear] = useState("2025-2026");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<StudentFormState>(() =>
    createEmptyStudentForm("2025-2026")
  );
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [settingsRes, studentsRes, teachersRes] = await Promise.all([
        fetch("/api/settings", { cache: "no-store" }),
        fetch("/api/students", { cache: "no-store" }),
        fetch("/api/teachers", { cache: "no-store" }),
      ]);
      const [settingsJson, studentsJson, teachersJson] = await Promise.all([
        settingsRes.json().catch(() => null),
        studentsRes.json().catch(() => null),
        teachersRes.json().catch(() => null),
      ]);

      if (!studentsRes.ok || !studentsJson?.success) {
        setLoadError(
          formatApiErrorMessage(studentsJson, "Gagal memuat data murid.")
        );
        return;
      }

      const school = settingsJson?.data as SchoolSettingsDTO | undefined;
      const year = school?.academicYear || "2025-2026";
      setDefaultAcademicYear(year);
      setStudents((studentsJson.data ?? []) as StudentDTO[]);
      setTeachers(
        teachersRes.ok && teachersJson?.success
          ? ((teachersJson.data ?? []) as TeacherDTO[])
          : []
      );
      setForm(createEmptyStudentForm(year));
    } catch {
      setLoadError("Terjadi kesalahan jaringan saat memuat data murid.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const classOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of students) {
      if (s.className) set.add(s.className);
    }
    return Array.from(set).sort();
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchesClass =
        classFilter === "ALL" || s.className === classFilter;
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.nickname.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q);
      return matchesClass && matchesQuery;
    });
  }, [students, search, classFilter]);

  const openCreateForm = () => {
    setEditingId(null);
    setConfirmDeleteId(null);
    setForm(createEmptyStudentForm(defaultAcademicYear));
    setFeedback(null);
    setFormOpen(true);
  };

  const openEditForm = (student: StudentDTO) => {
    setEditingId(student.id);
    setConfirmDeleteId(null);
    setForm({
      nis: student.nis,
      nisn: student.nisn,
      name: student.name,
      nickname: student.nickname,
      gender: student.gender,
      religion: student.religion || "Islam",
      birthPlace: student.birthPlace,
      birthDate: student.birthDate,
      className: student.className,
      academicYear: student.academicYear,
      homeroomTeacherId: student.homeroomTeacherId
        ? String(student.homeroomTeacherId)
        : "",
      address: student.address,
      rt: student.rt,
      rw: student.rw,
      village: student.village,
      district: student.district,
      postalCode: student.postalCode,
      fatherName: student.fatherName || student.parentName,
      motherName: student.motherName,
      fatherJob: student.fatherJob,
      motherJob: student.motherJob,
      parentAddress: student.parentAddress,
      parentVillage: student.parentVillage,
      parentDistrict: student.parentDistrict,
      parentRegency: student.parentRegency,
      parentProvince: student.parentProvince,
      guardianName: student.guardianName,
      guardianJob: student.guardianJob,
      guardianAddress: student.guardianAddress,
      phone: student.phone,
    });
    setFeedback(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const payload = {
        ...form,
        homeroomTeacherId: form.homeroomTeacherId
          ? Number(form.homeroomTeacherId)
          : null,
        parentName:
          form.fatherName || form.motherName || form.guardianName || "",
      };

      const url =
        editingId !== null ? `/api/students/${editingId}` : "/api/students";
      const method = editingId !== null ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        setFeedback({
          type: "error",
          text: formatApiErrorMessage(json, "Gagal menyimpan data murid."),
        });
        return;
      }

      if (editingId !== null) {
        setStudents((prev) =>
          prev.map((item) => (item.id === editingId ? json.data : item))
        );
      } else {
        setStudents((prev) => [...prev, json.data]);
      }

      setForm(createEmptyStudentForm(defaultAcademicYear));
      setEditingId(null);
      setFormOpen(false);
      setFeedback({
        type: "success",
        text: json.message ?? "Data murid berhasil disimpan.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menyimpan data murid.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    setFeedback(null);
    try {
      const res = await fetch(`/api/students/${id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setFeedback({
          type: "error",
          text: formatApiErrorMessage(json, "Gagal menghapus data murid."),
        });
        return;
      }
      setStudents((prev) => prev.filter((s) => s.id !== id));
      setConfirmDeleteId(null);
      setFeedback({
        type: "success",
        text: json.message ?? "Data murid berhasil dihapus.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menghapus data murid.",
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
          onClick={() => void loadData()}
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <i
              className="fa-solid fa-magnifying-glass text-xs text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari NIS, NISN, atau nama murid..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
            />
          </div>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            aria-label="Filter kelas"
            className="px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
          >
            <option value="ALL">Semua Kelas</option>
            {classOptions.map((cls) => (
              <option key={cls} value={cls}>
                Kelas {cls}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
          <span>Tambah Murid (Dapodik)</span>
        </button>
      </div>

      {/* Create / Edit Full Dapodik Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-neutral-200 rounded-xl p-6 space-y-6"
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-neutral-200">
            <div>
              <h2 className="text-base font-bold text-neutral-900">
                {editingId !== null
                  ? "Edit Biodata Dapodik Murid"
                  : "Input Biodata Dapodik Murid"}
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Digunakan otomatis untuk cetak Rapor Identitas, narasi
                panggilan, dan filter TP Pendidikan Agama.
              </p>
            </div>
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

          {/* Section 1: Identitas Diri */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              1. Identitas Peserta Didik
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  NIS / NIPD *
                </label>
                <input
                  type="text"
                  required
                  value={form.nis}
                  onChange={(e) => setForm({ ...form, nis: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  NISN
                </label>
                <input
                  type="text"
                  value={form.nisn}
                  onChange={(e) => setForm({ ...form, nisn: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Nama Panggilan (Untuk Deskripsi)
                </label>
                <input
                  type="text"
                  value={form.nickname}
                  onChange={(e) =>
                    setForm({ ...form, nickname: e.target.value })
                  }
                  placeholder="Fadhil"
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Jenis Kelamin *
                </label>
                <select
                  value={form.gender}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      gender: e.target.value === "P" ? "P" : "L",
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                >
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Agama *
                </label>
                <select
                  value={form.religion}
                  onChange={(e) =>
                    setForm({ ...form, religion: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                >
                  {RELIGIONS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Tempat Lahir
                </label>
                <input
                  type="text"
                  value={form.birthPlace}
                  onChange={(e) =>
                    setForm({ ...form, birthPlace: e.target.value })
                  }
                  placeholder="Malang"
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Tanggal Lahir
                </label>
                <input
                  type="text"
                  value={form.birthDate}
                  onChange={(e) =>
                    setForm({ ...form, birthDate: e.target.value })
                  }
                  placeholder="5 Februari 2015"
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Kelas *
                </label>
                <input
                  type="text"
                  required
                  value={form.className}
                  onChange={(e) =>
                    setForm({ ...form, className: e.target.value })
                  }
                  placeholder="1 (satu)"
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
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
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Wali Kelas
                </label>
                <select
                  value={form.homeroomTeacherId}
                  onChange={(e) =>
                    setForm({ ...form, homeroomTeacherId: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                >
                  <option value="">-- Pilih Wali Kelas --</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                      {t.homeroomClass ? ` (${t.homeroomClass})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Nomor Telepon
                </label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Alamat Siswa */}
          <div className="space-y-3 pt-3 border-t border-neutral-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              2. Alamat Peserta Didik
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Jalan
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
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
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Desa / Kelurahan
                </label>
                <input
                  type="text"
                  value={form.village}
                  onChange={(e) =>
                    setForm({ ...form, village: e.target.value })
                  }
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
                  onChange={(e) =>
                    setForm({ ...form, district: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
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
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Orang Tua & Wali */}
          <div className="space-y-3 pt-3 border-t border-neutral-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              3. Orang Tua & Wali Peserta Didik
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Nama Ayah
                </label>
                <input
                  type="text"
                  value={form.fatherName}
                  onChange={(e) =>
                    setForm({ ...form, fatherName: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Pekerjaan Ayah
                </label>
                <input
                  type="text"
                  value={form.fatherJob}
                  onChange={(e) =>
                    setForm({ ...form, fatherJob: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Nama Ibu
                </label>
                <input
                  type="text"
                  value={form.motherName}
                  onChange={(e) =>
                    setForm({ ...form, motherName: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Pekerjaan Ibu
                </label>
                <input
                  type="text"
                  value={form.motherJob}
                  onChange={(e) =>
                    setForm({ ...form, motherJob: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Jalan Alamat Orang Tua
                </label>
                <input
                  type="text"
                  value={form.parentAddress}
                  onChange={(e) =>
                    setForm({ ...form, parentAddress: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Desa/Kec. Orang Tua
                </label>
                <input
                  type="text"
                  value={form.parentVillage}
                  onChange={(e) =>
                    setForm({ ...form, parentVillage: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Kabupaten/Kota Orang Tua
                </label>
                <input
                  type="text"
                  value={form.parentRegency}
                  onChange={(e) =>
                    setForm({ ...form, parentRegency: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Provinsi Orang Tua
                </label>
                <input
                  type="text"
                  value={form.parentProvince}
                  onChange={(e) =>
                    setForm({ ...form, parentProvince: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Nama Wali
                </label>
                <input
                  type="text"
                  value={form.guardianName}
                  onChange={(e) =>
                    setForm({ ...form, guardianName: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Pekerjaan Wali
                </label>
                <input
                  type="text"
                  value={form.guardianJob}
                  onChange={(e) =>
                    setForm({ ...form, guardianJob: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Alamat Wali
                </label>
                <input
                  type="text"
                  value={form.guardianAddress}
                  onChange={(e) =>
                    setForm({ ...form, guardianAddress: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-800"
                />
              </div>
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
              <span>{submitting ? "Menyimpan..." : "Simpan Data Murid"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Table */}
      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        {filteredStudents.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-11 h-11 rounded-lg bg-neutral-100 text-neutral-500 flex items-center justify-center mx-auto mb-4">
              <i className="fa-solid fa-user-graduate" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-semibold text-neutral-900 mb-1">
              {students.length === 0
                ? "Belum ada data murid"
                : "Data murid tidak ditemukan"}
            </h3>
            <p className="text-xs text-neutral-500 mb-5">
              {students.length === 0
                ? "Tambahkan data murid manual atau import langsung dari Excel V1.4."
                : "Ubah filter kelas atau kata kunci pencarian Anda."}
            </p>
            {students.length === 0 && (
              <div className="flex items-center justify-center gap-3">
                <Link
                  href="/import"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50"
                >
                  <i
                    className="fa-solid fa-file-excel text-emerald-700"
                    aria-hidden="true"
                  />
                  <span>Import Excel</span>
                </Link>
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-800 text-white hover:bg-blue-900 cursor-pointer"
                >
                  <i className="fa-solid fa-plus" aria-hidden="true" />
                  <span>Tambah Murid</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-600">
                  <th className="py-3 px-4">NIS / NISN</th>
                  <th className="py-3 px-4">Nama Lengkap</th>
                  <th className="py-3 px-4">L/P · Agama</th>
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 px-4">Orang Tua / Wali</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-sm">
                {filteredStudents.map((student) => (
                  <tr
                    key={student.id}
                    className="hover:bg-neutral-50/70 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-neutral-600 whitespace-nowrap">
                      <div>{student.nis}</div>
                      {student.nisn && (
                        <div className="text-neutral-400">{student.nisn}</div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-neutral-900">
                        {student.name}
                      </div>
                      <div className="text-xs text-neutral-500">
                        {student.nickname
                          ? `Panggilan: ${student.nickname}`
                          : ""}
                        {student.birthPlace || student.birthDate
                          ? `${student.nickname ? " · " : ""}${student.birthPlace}${student.birthPlace && student.birthDate ? ", " : ""}${student.birthDate}`
                          : ""}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-700 whitespace-nowrap">
                      <div>{student.gender}</div>
                      <div className="text-neutral-500">{student.religion}</div>
                    </td>
                    <td className="py-3 px-4 text-neutral-700 whitespace-nowrap">
                      <div className="text-xs font-medium">
                        {student.className}
                      </div>
                      <div className="text-xs font-mono text-neutral-400">
                        {student.academicYear}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-700">
                      <div>
                        {student.fatherName ||
                          student.motherName ||
                          student.parentName ||
                          "—"}
                      </div>
                      {student.guardianName && (
                        <div className="text-neutral-400">
                          Wali: {student.guardianName}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {confirmDeleteId === student.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDelete(student.id)}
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
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/nilai?studentId=${student.id}`}
                            className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-neutral-200 text-blue-800 hover:bg-blue-50 whitespace-nowrap"
                          >
                            <i
                              className="fa-solid fa-book-open mr-1"
                              aria-hidden="true"
                            />
                            Nilai
                          </Link>
                          <Link
                            href={`/raport/${student.id}`}
                            className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-neutral-200 text-neutral-700 hover:bg-neutral-100 whitespace-nowrap"
                          >
                            <i
                              className="fa-solid fa-print mr-1 text-neutral-500"
                              aria-hidden="true"
                            />
                            Raport
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditForm(student)}
                            className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-neutral-200 text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                            title="Edit murid"
                          >
                            <i
                              className="fa-solid fa-pen-to-square text-neutral-500"
                              aria-hidden="true"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(student.id)}
                            className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-neutral-200 text-red-700 hover:bg-red-50 cursor-pointer"
                            title="Hapus murid"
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
