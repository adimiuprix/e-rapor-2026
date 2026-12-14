import { z } from "zod";

export const teacherInputSchema = z.object({
  nip: z.string().trim().min(1, "NIP / Kode guru wajib diisi").max(40),
  name: z.string().trim().min(2, "Nama guru minimal 2 karakter").max(120),
  subject: z.string().trim().min(1, "Mata pelajaran wajib diisi").max(100),
  homeroomClass: z.string().trim().max(30).default(""),
  phone: z.string().trim().max(30).default(""),
  email: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || z.string().email().safeParse(val).success,
      "Format email tidak valid"
    )
    .default(""),
});

export const studentInputSchema = z.object({
  nis: z.string().trim().min(1, "NIS/NIPD wajib diisi").max(40),
  nisn: z.string().trim().max(40).default(""),
  name: z.string().trim().min(2, "Nama murid minimal 2 karakter").max(120),
  nickname: z.string().trim().max(60).default(""),
  gender: z.enum(["L", "P"]),
  religion: z.string().trim().min(1).max(40).default("Islam"),
  birthPlace: z.string().trim().max(80).default(""),
  birthDate: z.string().trim().max(60).default(""),
  className: z.string().trim().min(1, "Kelas wajib diisi").max(30),
  academicYear: z.string().trim().min(4, "Tahun ajaran wajib diisi").max(20),
  homeroomTeacherId: z.number().int().positive().nullable().optional(),
  address: z.string().trim().max(250).default(""),
  rt: z.string().trim().max(10).default(""),
  rw: z.string().trim().max(10).default(""),
  village: z.string().trim().max(80).default(""),
  district: z.string().trim().max(80).default(""),
  postalCode: z.string().trim().max(15).default(""),
  parentName: z.string().trim().max(120).default(""),
  fatherName: z.string().trim().max(120).default(""),
  motherName: z.string().trim().max(120).default(""),
  fatherJob: z.string().trim().max(80).default(""),
  motherJob: z.string().trim().max(80).default(""),
  parentAddress: z.string().trim().max(250).default(""),
  parentVillage: z.string().trim().max(80).default(""),
  parentDistrict: z.string().trim().max(80).default(""),
  parentRegency: z.string().trim().max(80).default(""),
  parentProvince: z.string().trim().max(80).default(""),
  guardianName: z.string().trim().max(120).default(""),
  guardianJob: z.string().trim().max(80).default(""),
  guardianAddress: z.string().trim().max(250).default(""),
  phone: z.string().trim().max(30).default(""),
});

export const gradeInputSchema = z.object({
  studentId: z.number().int().positive("Murid wajib dipilih"),
  teacherId: z.number().int().positive().nullable().optional(),
  subjectCode: z.string().trim().max(30).default(""),
  subject: z.string().trim().min(2, "Mata pelajaran wajib diisi").max(120),
  category: z.enum(["Wajib", "Pilihan", "Muatan Lokal"]).default("Wajib"),
  semester: z.enum(["Ganjil", "Genap"]),
  academicYear: z.string().trim().min(4, "Tahun ajaran wajib diisi").max(20),
  taskScore: z.number().int().min(0, "Nilai 0-100").max(100, "Nilai 0-100"),
  midtermScore: z.number().int().min(0, "Nilai 0-100").max(100, "Nilai 0-100"),
  finalExamScore: z
    .number()
    .int()
    .min(0, "Nilai 0-100")
    .max(100, "Nilai 0-100"),
  kktpMin: z.number().int().min(0).max(100).default(70),
  kktpMax: z.number().int().min(0).max(100).default(85),
  notes: z.string().trim().max(1500).default(""),
});

export const gradeUpdateSchema = z.object({
  teacherId: z.number().int().positive().nullable().optional(),
  subjectCode: z.string().trim().max(30).optional(),
  subject: z.string().trim().min(2).max(120).optional(),
  category: z.enum(["Wajib", "Pilihan", "Muatan Lokal"]).optional(),
  semester: z.enum(["Ganjil", "Genap"]).optional(),
  academicYear: z.string().trim().min(4).max(20).optional(),
  taskScore: z.number().int().min(0).max(100),
  midtermScore: z.number().int().min(0).max(100),
  finalExamScore: z.number().int().min(0).max(100),
  kktpMin: z.number().int().min(0).max(100).optional(),
  kktpMax: z.number().int().min(0).max(100).optional(),
  notes: z.string().trim().max(1500).default(""),
});

export const tpGradesUpsertSchema = z.object({
  studentId: z.number().int().positive("Murid wajib dipilih"),
  subjectCode: z.string().trim().min(1, "Kode mapel wajib diisi").max(30),
  semester: z.enum(["Ganjil", "Genap"]),
  academicYear: z.string().trim().min(4).max(20),
  kktpMin: z.number().int().min(0).max(100).default(70),
  kktpMax: z.number().int().min(0).max(100).default(85),
  customNotes: z.string().trim().max(1500).optional(),
  items: z
    .array(
      z.object({
        tpNumber: z.number().int().min(1).max(10),
        dailyScore: z.number().min(0).max(100),
        finalExamScore: z.number().min(0).max(100),
      })
    )
    .min(1)
    .max(10),
});

export const subjectInputSchema = z.object({
  code: z.string().trim().min(2).max(20),
  name: z.string().trim().min(2).max(120),
  shortName: z.string().trim().max(30).default(""),
  category: z.enum(["Wajib", "Pilihan", "Muatan Lokal"]).default("Wajib"),
  subGroup: z.string().trim().max(60).default(""),
  sortOrder: z.number().int().min(1).max(100).default(1),
  isActive: z.boolean().default(true),
  defaultKktpMin: z.number().int().min(0).max(100).default(70),
  defaultKktpMax: z.number().int().min(0).max(100).default(85),
});

export const learningObjectivesBulkSchema = z.object({
  subjectCode: z.string().trim().min(1).max(30),
  gradeLevel: z.number().int().min(1).max(6),
  semester: z.enum(["Ganjil", "Genap"]),
  religion: z.string().trim().max(40).default(""),
  items: z
    .array(
      z.object({
        tpNumber: z.number().int().min(1).max(10),
        description: z.string().trim().max(1000),
      })
    )
    .min(1)
    .max(10),
});

export const kokurikulerProgramSchema = z.object({
  dimension: z.string().trim().min(2, "Dimensi wajib diisi").max(150),
  programType: z.string().trim().max(150).default(""),
  theme: z.string().trim().max(150).default(""),
  aspect: z.string().trim().min(2, "Aspek penilaian wajib diisi").max(300),
  criteriaVeryGood: z.string().trim().max(500).default(""),
  criteriaGood: z.string().trim().max(500).default(""),
  criteriaFair: z.string().trim().max(500).default(""),
  criteriaPoor: z.string().trim().max(500).default(""),
  sortOrder: z.number().int().min(1).max(20).default(1),
});

export const kokurikulerScoreSchema = z.object({
  studentId: z.number().int().positive(),
  programId: z.number().int().positive().nullable().optional(),
  semester: z.enum(["Ganjil", "Genap"]),
  academicYear: z.string().trim().min(4).max(20),
  dimension: z.string().trim().min(2).max(150),
  aspect: z.string().trim().max(300).default(""),
  level: z.enum(["Sangat Baik", "Baik", "Cukup", "Kurang"]),
  narrative: z.string().trim().max(1000).default(""),
});

export const extracurricularBankSchema = z.object({
  name: z.string().trim().min(2).max(100),
  predicate: z.enum(["A", "B", "C"]).default("A"),
  description: z.string().trim().min(3).max(800),
  isDefault: z.boolean().default(false),
});

export const studentExtracurricularsSchema = z.object({
  studentId: z.number().int().positive(),
  semester: z.enum(["Ganjil", "Genap"]),
  academicYear: z.string().trim().min(4).max(20),
  items: z
    .array(
      z.object({
        slotOrder: z.number().int().min(1).max(8),
        name: z.string().trim().max(100),
        predicate: z.enum(["A", "B", "C"]).default("B"),
        description: z.string().trim().max(800).default(""),
      })
    )
    .max(8),
});

export const attendanceInputSchema = z.object({
  studentId: z.number().int().positive(),
  semester: z.enum(["Ganjil", "Genap"]),
  academicYear: z.string().trim().min(4).max(20),
  sickDays: z.number().int().min(0).max(365),
  permitDays: z.number().int().min(0).max(365),
  absentDays: z.number().int().min(0).max(365),
  homeroomNotes: z.string().trim().max(1000).default(""),
  extracurricular: z.string().trim().max(500).default(""),
  parentResponse: z.string().trim().max(1000).default(""),
  promotionStatus: z.string().trim().max(40).default(""),
  promotionTargetClass: z.string().trim().max(40).default(""),
});

export const schoolSettingsInputSchema = z.object({
  schoolName: z.string().trim().min(2, "Nama sekolah minimal 2 karakter").max(150),
  npsn: z.string().trim().min(1, "NPSN wajib diisi").max(30),
  address: z.string().trim().min(1, "Alamat sekolah wajib diisi").max(250),
  street: z.string().trim().max(150).default(""),
  rt: z.string().trim().max(10).default(""),
  rw: z.string().trim().max(10).default(""),
  dusun: z.string().trim().max(80).default(""),
  village: z.string().trim().max(80).default(""),
  district: z.string().trim().max(80).default(""),
  regency: z.string().trim().max(80).default(""),
  province: z.string().trim().max(80).default(""),
  postalCode: z.string().trim().max(15).default(""),
  website: z.string().trim().max(120).default(""),
  email: z.string().trim().max(120).default(""),
  phase: z.string().trim().max(10).default("A"),
  className: z.string().trim().max(30).default("1 (satu)"),
  homeroomTeacherName: z.string().trim().max(120).default(""),
  homeroomTeacherNip: z.string().trim().max(40).default(""),
  reportPlace: z.string().trim().max(80).default(""),
  reportDate: z.string().trim().max(60).default(""),
  principalName: z
    .string()
    .trim()
    .min(2, "Nama kepala sekolah minimal 2 karakter")
    .max(120),
  principalNip: z.string().trim().max(40).default(""),
  academicYear: z.string().trim().min(4, "Tahun ajaran wajib diisi").max(20),
  activeSemester: z.enum(["Ganjil", "Genap"]),
});
