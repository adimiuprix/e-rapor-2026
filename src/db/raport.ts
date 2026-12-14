import { Prisma } from "@prisma/client";
import type {
  KokurikulerProgram as PrismaKokurikulerProgram,
  SchoolSettings as PrismaSchoolSettings,
  Student as PrismaStudent,
} from "@prisma/client";
import curriculumSeed from "./curriculum-seed.json";
import learningObjectivesSeed from "./learning-objectives-seed.json";
import { prisma } from "./index.ts";
import {
  buildCompetencyDescription,
  buildKokurikulerNarrative,
  computeFinalAndPredicate,
  computeTpScore,
  getDisplayCallName,
  normalizeReligion,
  parseGradeLevel,
  scoreToPredicate,
} from "@/lib/raport-engine.ts";
import type {
  AttendanceSummaryDTO,
  ExtracurricularBankDTO,
  GenderType,
  GradeDTO,
  KokurikulerLevelType,
  KokurikulerProgramDTO,
  KokurikulerScoreDTO,
  LearningObjectiveDTO,
  LeggerRowDTO,
  LeggerSummaryDTO,
  PredicateType,
  SchoolSettingsDTO,
  SemesterType,
  StudentDTO,
  StudentExtracurricularDTO,
  StudentReportDTO,
  SubjectCategoryType,
  SubjectDTO,
  TeacherDTO,
  TpGradeDTO,
} from "@/types/raport";

export { computeFinalAndPredicate };

function isPrismaNotFound(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  );
}

function mapSchoolSettings(r: PrismaSchoolSettings): SchoolSettingsDTO {
  return {
    id: r.id,
    schoolName: r.schoolName,
    npsn: r.npsn,
    address: r.address,
    street: r.street,
    rt: r.rt,
    rw: r.rw,
    dusun: r.dusun,
    village: r.village,
    district: r.district,
    regency: r.regency,
    province: r.province,
    postalCode: r.postalCode,
    website: r.website,
    email: r.email,
    phase: r.phase,
    className: r.className,
    homeroomTeacherName: r.homeroomTeacherName,
    homeroomTeacherNip: r.homeroomTeacherNip,
    reportPlace: r.reportPlace,
    reportDate: r.reportDate,
    principalName: r.principalName,
    principalNip: r.principalNip,
    academicYear: r.academicYear,
    activeSemester:
      r.activeSemester === "Genap" ? "Genap" : ("Ganjil" as SemesterType),
  };
}

export async function ensureCurriculumSeeds(): Promise<void> {
  try {
    const existingSubject = await prisma.subject.findFirst({
      select: { id: true },
    });

    if (!existingSubject) {
      await prisma.subject.createMany({
        data: curriculumSeed.subjects,
        skipDuplicates: true,
      });
    }

    const existingBank = await prisma.extracurricularBank.findFirst({
      select: { id: true },
    });

    if (!existingBank) {
      await prisma.extracurricularBank.createMany({
        data: curriculumSeed.extracurricularBank,
      });
    }

    const existingObjectives = await prisma.learningObjective.findFirst({
      select: { id: true },
    });

    if (!existingObjectives && learningObjectivesSeed.length > 0) {
      for (let i = 0; i < learningObjectivesSeed.length; i += 200) {
        await prisma.learningObjective.createMany({
          data: learningObjectivesSeed.slice(i, i + 200),
        });
      }
    }
  } catch (error) {
    console.error("Failed to seed curriculum defaults:", error);
  }
}

export async function getSchoolSettings(): Promise<SchoolSettingsDTO> {
  try {
    const existing = await prisma.schoolSettings.findFirst({
      orderBy: { id: "asc" },
    });

    if (existing) {
      return mapSchoolSettings(existing);
    }

    return {
      id: 0,
      schoolName: "",
      npsn: "",
      address: "",
      street: "",
      rt: "",
      rw: "",
      dusun: "",
      village: "",
      district: "",
      regency: "",
      province: "",
      postalCode: "",
      website: "",
      email: "",
      phase: "A",
      className: "1 (satu)",
      homeroomTeacherName: "",
      homeroomTeacherNip: "",
      reportPlace: "",
      reportDate: "",
      principalName: "",
      principalNip: "",
      academicYear: "2025-2026",
      activeSemester: "Ganjil",
    };
  } catch (error) {
    console.error("Failed to load school settings:", error);
    throw new Error("Gagal memuat pengaturan sekolah.", { cause: error });
  }
}

export async function updateSchoolSettings(
  input: Omit<SchoolSettingsDTO, "id">
): Promise<SchoolSettingsDTO> {
  try {
    const existing = await prisma.schoolSettings.findFirst({
      orderBy: { id: "asc" },
      select: { id: true },
    });

    const data = {
      schoolName: input.schoolName,
      npsn: input.npsn,
      address: input.address,
      street: input.street,
      rt: input.rt,
      rw: input.rw,
      dusun: input.dusun,
      village: input.village,
      district: input.district,
      regency: input.regency,
      province: input.province,
      postalCode: input.postalCode,
      website: input.website,
      email: input.email,
      phase: input.phase,
      className: input.className,
      homeroomTeacherName: input.homeroomTeacherName,
      homeroomTeacherNip: input.homeroomTeacherNip,
      reportPlace: input.reportPlace,
      reportDate: input.reportDate,
      principalName: input.principalName,
      principalNip: input.principalNip,
      academicYear: input.academicYear,
      activeSemester: input.activeSemester,
      updatedAt: new Date(),
    };

    const saved = existing
      ? await prisma.schoolSettings.update({
          where: { id: existing.id },
          data,
        })
      : await prisma.schoolSettings.create({ data });

    return mapSchoolSettings(saved);
  } catch (error) {
    console.error("Failed to update school settings:", error);
    throw new Error("Gagal menyimpan pengaturan sekolah.", { cause: error });
  }
}

export async function listTeachers(): Promise<TeacherDTO[]> {
  try {
    const rows = await prisma.teacher.findMany({
      orderBy: [{ name: "asc" }, { id: "asc" }],
    });
    return rows.map((r) => ({
      id: r.id,
      nip: r.nip,
      name: r.name,
      subject: r.subject,
      homeroomClass: r.homeroomClass,
      phone: r.phone,
      email: r.email,
    }));
  } catch (error) {
    console.error("Failed to list teachers:", error);
    throw new Error("Gagal memuat data guru.", { cause: error });
  }
}

export async function createTeacher(
  input: Omit<TeacherDTO, "id">
): Promise<TeacherDTO> {
  try {
    const row = await prisma.teacher.create({ data: input });
    return {
      id: row.id,
      nip: row.nip,
      name: row.name,
      subject: row.subject,
      homeroomClass: row.homeroomClass,
      phone: row.phone,
      email: row.email,
    };
  } catch (error) {
    console.error("Failed to create teacher:", error);
    throw new Error("Gagal menyimpan data guru. Pastikan NIP belum terdaftar.", {
      cause: error,
    });
  }
}

export async function updateTeacher(
  id: number,
  input: Omit<TeacherDTO, "id">
): Promise<TeacherDTO | null> {
  try {
    const row = await prisma.teacher.update({
      where: { id },
      data: input,
    });
    return {
      id: row.id,
      nip: row.nip,
      name: row.name,
      subject: row.subject,
      homeroomClass: row.homeroomClass,
      phone: row.phone,
      email: row.email,
    };
  } catch (error) {
    if (isPrismaNotFound(error)) return null;
    console.error("Failed to update teacher:", error);
    throw new Error("Gagal memperbarui data guru.", { cause: error });
  }
}

export async function deleteTeacher(id: number): Promise<boolean> {
  try {
    await prisma.teacher.delete({ where: { id } });
    return true;
  } catch (error) {
    if (isPrismaNotFound(error)) return false;
    console.error("Failed to delete teacher:", error);
    throw new Error("Gagal menghapus data guru.", { cause: error });
  }
}

function mapStudentRow(
  r: PrismaStudent & { homeroomTeacher?: { name: string } | null }
): StudentDTO {
  return {
    id: r.id,
    nis: r.nis,
    nisn: r.nisn,
    name: r.name,
    nickname: r.nickname,
    gender: (r.gender === "P" ? "P" : "L") as GenderType,
    religion: r.religion || "Islam",
    birthPlace: r.birthPlace,
    birthDate: r.birthDate,
    className: r.className,
    academicYear: r.academicYear,
    homeroomTeacherId: r.homeroomTeacherId,
    homeroomTeacherName: r.homeroomTeacher?.name ?? null,
    address: r.address,
    rt: r.rt,
    rw: r.rw,
    village: r.village,
    district: r.district,
    postalCode: r.postalCode,
    parentName: r.parentName || r.fatherName || r.motherName || "",
    fatherName: r.fatherName,
    motherName: r.motherName,
    fatherJob: r.fatherJob,
    motherJob: r.motherJob,
    parentAddress: r.parentAddress,
    parentVillage: r.parentVillage,
    parentDistrict: r.parentDistrict,
    parentRegency: r.parentRegency,
    parentProvince: r.parentProvince,
    guardianName: r.guardianName,
    guardianJob: r.guardianJob,
    guardianAddress: r.guardianAddress,
    phone: r.phone,
  };
}

export async function listStudents(): Promise<StudentDTO[]> {
  try {
    const rows = await prisma.student.findMany({
      include: { homeroomTeacher: { select: { name: true } } },
      orderBy: [{ className: "asc" }, { name: "asc" }],
    });
    return rows.map(mapStudentRow);
  } catch (error) {
    console.error("Failed to list students:", error);
    throw new Error("Gagal memuat data murid.", { cause: error });
  }
}

export async function getStudentById(id: number): Promise<StudentDTO | null> {
  try {
    const row = await prisma.student.findUnique({
      where: { id },
      include: { homeroomTeacher: { select: { name: true } } },
    });
    if (!row) return null;
    return mapStudentRow(row);
  } catch (error) {
    console.error("Failed to fetch student:", error);
    throw new Error("Gagal memuat detail murid.", { cause: error });
  }
}

export type StudentUpsertInput = Omit<
  StudentDTO,
  "id" | "homeroomTeacherName" | "homeroomTeacherId"
> & {
  homeroomTeacherId?: number | null;
};

export async function createStudent(
  input: StudentUpsertInput
): Promise<StudentDTO> {
  try {
    const inserted = await prisma.student.create({
      data: {
        ...input,
        homeroomTeacherId: input.homeroomTeacherId ?? null,
        parentName:
          input.parentName || input.fatherName || input.motherName || "",
      },
      include: { homeroomTeacher: { select: { name: true } } },
    });
    return mapStudentRow(inserted);
  } catch (error) {
    console.error("Failed to create student:", error);
    throw new Error(
      "Gagal menyimpan data murid. Pastikan NIS/NIPD belum terdaftar.",
      { cause: error }
    );
  }
}

export async function updateStudent(
  id: number,
  input: StudentUpsertInput
): Promise<StudentDTO | null> {
  try {
    const updated = await prisma.student.update({
      where: { id },
      data: {
        ...input,
        homeroomTeacherId: input.homeroomTeacherId ?? null,
        parentName:
          input.parentName || input.fatherName || input.motherName || "",
      },
      include: { homeroomTeacher: { select: { name: true } } },
    });
    return mapStudentRow(updated);
  } catch (error) {
    if (isPrismaNotFound(error)) return null;
    console.error("Failed to update student:", error);
    throw new Error("Gagal memperbarui data murid.", { cause: error });
  }
}

export async function deleteStudent(id: number): Promise<boolean> {
  try {
    await prisma.student.delete({ where: { id } });
    return true;
  } catch (error) {
    if (isPrismaNotFound(error)) return false;
    console.error("Failed to delete student:", error);
    throw new Error("Gagal menghapus data murid.", { cause: error });
  }
}

export async function listSubjects(): Promise<SubjectDTO[]> {
  try {
    await ensureCurriculumSeeds();
    const rows = await prisma.subject.findMany({
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    });
    return rows.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      shortName: r.shortName,
      category: (["Wajib", "Pilihan", "Muatan Lokal"].includes(r.category)
        ? r.category
        : "Wajib") as SubjectCategoryType,
      subGroup: r.subGroup,
      sortOrder: r.sortOrder,
      isActive: r.isActive,
      defaultKktpMin: r.defaultKktpMin,
      defaultKktpMax: r.defaultKktpMax,
    }));
  } catch (error) {
    console.error("Failed to list subjects:", error);
    throw new Error("Gagal memuat master mata pelajaran.", { cause: error });
  }
}

export async function upsertSubject(
  input: Omit<SubjectDTO, "id">
): Promise<SubjectDTO> {
  try {
    const row = await prisma.subject.upsert({
      where: { code: input.code },
      update: {
        name: input.name,
        shortName: input.shortName,
        category: input.category,
        subGroup: input.subGroup,
        sortOrder: input.sortOrder,
        isActive: input.isActive,
        defaultKktpMin: input.defaultKktpMin,
        defaultKktpMax: input.defaultKktpMax,
      },
      create: input,
    });

    return {
      id: row.id,
      code: row.code,
      name: row.name,
      shortName: row.shortName,
      category: (["Wajib", "Pilihan", "Muatan Lokal"].includes(row.category)
        ? row.category
        : "Wajib") as SubjectCategoryType,
      subGroup: row.subGroup,
      sortOrder: row.sortOrder,
      isActive: row.isActive,
      defaultKktpMin: row.defaultKktpMin,
      defaultKktpMax: row.defaultKktpMax,
    };
  } catch (error) {
    console.error("Failed to upsert subject:", error);
    throw new Error("Gagal menyimpan mata pelajaran.", { cause: error });
  }
}

export async function deleteSubject(code: string): Promise<boolean> {
  try {
    await prisma.subject.delete({ where: { code } });
    return true;
  } catch (error) {
    if (isPrismaNotFound(error)) return false;
    console.error("Failed to delete subject:", error);
    throw new Error("Gagal menghapus mata pelajaran.", { cause: error });
  }
}

export async function listLearningObjectives(filters?: {
  subjectCode?: string;
  gradeLevel?: number;
  semester?: SemesterType;
  religion?: string;
}): Promise<LearningObjectiveDTO[]> {
  try {
    await ensureCurriculumSeeds();
    const where: Prisma.LearningObjectiveWhereInput = {};
    if (filters?.subjectCode) where.subjectCode = filters.subjectCode;
    if (filters?.gradeLevel) where.gradeLevel = filters.gradeLevel;
    if (filters?.semester) where.semester = filters.semester;
    if (filters?.religion !== undefined) where.religion = filters.religion;

    const rows = await prisma.learningObjective.findMany({
      where,
      orderBy: [
        { subjectCode: "asc" },
        { gradeLevel: "asc" },
        { tpNumber: "asc" },
      ],
    });

    return rows.map((r) => ({
      id: r.id,
      subjectCode: r.subjectCode,
      gradeLevel: r.gradeLevel,
      semester: (r.semester === "Genap" ? "Genap" : "Ganjil") as SemesterType,
      religion: r.religion,
      tpNumber: r.tpNumber,
      description: r.description,
    }));
  } catch (error) {
    console.error("Failed to list learning objectives:", error);
    throw new Error("Gagal memuat daftar Tujuan Pembelajaran.", {
      cause: error,
    });
  }
}

export async function bulkSaveLearningObjectives(input: {
  subjectCode: string;
  gradeLevel: number;
  semester: SemesterType;
  religion: string;
  items: { tpNumber: number; description: string }[];
}): Promise<LearningObjectiveDTO[]> {
  try {
    const toInsert = input.items
      .filter((item) => item.description.trim().length > 0)
      .map((item) => ({
        subjectCode: input.subjectCode,
        gradeLevel: input.gradeLevel,
        semester: input.semester,
        religion: input.religion,
        tpNumber: item.tpNumber,
        description: item.description.trim(),
      }));

    await prisma.$transaction(async (tx) => {
      await tx.learningObjective.deleteMany({
        where: {
          subjectCode: input.subjectCode,
          gradeLevel: input.gradeLevel,
          semester: input.semester,
          religion: input.religion,
        },
      });
      if (toInsert.length > 0) {
        await tx.learningObjective.createMany({ data: toInsert });
      }
    });

    return await listLearningObjectives({
      subjectCode: input.subjectCode,
      gradeLevel: input.gradeLevel,
      semester: input.semester,
      religion: input.religion,
    });
  } catch (error) {
    console.error("Failed to save learning objectives:", error);
    throw new Error("Gagal menyimpan Tujuan Pembelajaran.", { cause: error });
  }
}

export async function listTpGrades(filters: {
  studentId: number;
  subjectCode?: string;
  semester: SemesterType;
  academicYear: string;
}): Promise<TpGradeDTO[]> {
  try {
    const where: Prisma.TpGradeWhereInput = {
      studentId: filters.studentId,
      semester: filters.semester,
      academicYear: filters.academicYear,
    };
    if (filters.subjectCode) where.subjectCode = filters.subjectCode;

    const rows = await prisma.tpGrade.findMany({
      where,
      orderBy: [{ subjectCode: "asc" }, { tpNumber: "asc" }],
    });

    return rows.map((r) => ({
      id: r.id,
      studentId: r.studentId,
      subjectCode: r.subjectCode,
      semester: (r.semester === "Genap" ? "Genap" : "Ganjil") as SemesterType,
      academicYear: r.academicYear,
      tpNumber: r.tpNumber,
      dailyScore: r.dailyScore,
      finalExamScore: r.finalExamScore,
      tpFinalScore: r.tpFinalScore,
    }));
  } catch (error) {
    console.error("Failed to list TP grades:", error);
    throw new Error("Gagal memuat nilai per-TP.", { cause: error });
  }
}

export async function upsertTpGradesAndSyncSummary(input: {
  studentId: number;
  subjectCode: string;
  semester: SemesterType;
  academicYear: string;
  kktpMin: number;
  kktpMax: number;
  customNotes?: string;
  items: { tpNumber: number; dailyScore: number; finalExamScore: number }[];
}): Promise<{ tpRows: TpGradeDTO[]; summaryGrade: GradeDTO }> {
  try {
    await ensureCurriculumSeeds();

    const [student, subject] = await Promise.all([
      getStudentById(input.studentId),
      prisma.subject.findUnique({ where: { code: input.subjectCode } }),
    ]);

    if (!student) {
      throw new Error("Murid tidak ditemukan.");
    }

    const subjectName = subject?.name || input.subjectCode;
    const subjectCategory = (subject?.category || "Wajib") as SubjectCategoryType;
    const gradeLevel = parseGradeLevel(student.className);
    const religionKey =
      input.subjectCode === "AGM" ? normalizeReligion(student.religion) : "";

    const tpCatalog = await listLearningObjectives({
      subjectCode: input.subjectCode,
      gradeLevel,
      semester: input.semester,
      religion: religionKey,
    });

    const computedItems = input.items.map((item) => ({
      tpNumber: item.tpNumber,
      dailyScore: item.dailyScore,
      finalExamScore: item.finalExamScore,
      tpFinalScore: computeTpScore(item.dailyScore, item.finalExamScore),
    }));

    const activeItems = computedItems;

    const avgDaily =
      activeItems.length > 0
        ? Math.round(
            activeItems.reduce((s, i) => s + i.dailyScore, 0) /
              activeItems.length
          )
        : 0;
    const avgExam =
      activeItems.length > 0
        ? Math.round(
            activeItems.reduce((s, i) => s + i.finalExamScore, 0) /
              activeItems.length
          )
        : 0;
    const finalScore =
      activeItems.length > 0
        ? Math.round(
            activeItems.reduce((s, i) => s + i.tpFinalScore, 0) /
              activeItems.length
          )
        : 0;
    const predicate = scoreToPredicate(finalScore);

    const autoDescription = buildCompetencyDescription({
      studentCallName: getDisplayCallName(student.name, student.nickname),
      kktpMin: input.kktpMin,
      kktpMax: input.kktpMax,
      items: activeItems.map((i) => {
        const tp = tpCatalog.find((t) => t.tpNumber === i.tpNumber);
        return {
          tpNumber: i.tpNumber,
          tpFinalScore: i.tpFinalScore,
          description: tp?.description || `tujuan pembelajaran ${i.tpNumber}`,
        };
      }),
    });

    const finalNotes =
      input.customNotes && input.customNotes.trim().length > 0
        ? input.customNotes.trim()
        : autoDescription;

    const gradeId = await prisma.$transaction(async (tx) => {
      await tx.tpGrade.deleteMany({
        where: {
          studentId: input.studentId,
          subjectCode: input.subjectCode,
          semester: input.semester,
          academicYear: input.academicYear,
        },
      });

      if (activeItems.length > 0) {
        await tx.tpGrade.createMany({
          data: activeItems.map((i) => ({
            studentId: input.studentId,
            subjectCode: input.subjectCode,
            semester: input.semester,
            academicYear: input.academicYear,
            tpNumber: i.tpNumber,
            dailyScore: i.dailyScore,
            finalExamScore: i.finalExamScore,
            tpFinalScore: i.tpFinalScore,
          })),
        });
      }

      await tx.studentKktp.deleteMany({
        where: {
          studentId: input.studentId,
          subjectCode: input.subjectCode,
          semester: input.semester,
          academicYear: input.academicYear,
        },
      });

      await tx.studentKktp.create({
        data: {
          studentId: input.studentId,
          subjectCode: input.subjectCode,
          semester: input.semester,
          academicYear: input.academicYear,
          kktpMin: input.kktpMin,
          kktpMax: input.kktpMax,
        },
      });

      const existingGrade = await tx.grade.findFirst({
        where: {
          studentId: input.studentId,
          subjectCode: input.subjectCode,
          semester: input.semester,
          academicYear: input.academicYear,
        },
        select: { id: true },
      });

      if (existingGrade) {
        const updated = await tx.grade.update({
          where: { id: existingGrade.id },
          data: {
            subject: subjectName,
            category: subjectCategory,
            taskScore: avgDaily,
            midtermScore: avgDaily,
            finalExamScore: avgExam,
            finalScore,
            predicate,
            kktpMin: input.kktpMin,
            kktpMax: input.kktpMax,
            notes: finalNotes,
            updatedAt: new Date(),
          },
          select: { id: true },
        });
        return updated.id;
      }

      const inserted = await tx.grade.create({
        data: {
          studentId: input.studentId,
          teacherId: student.homeroomTeacherId ?? null,
          subjectCode: input.subjectCode,
          subject: subjectName,
          category: subjectCategory,
          semester: input.semester,
          academicYear: input.academicYear,
          taskScore: avgDaily,
          midtermScore: avgDaily,
          finalExamScore: avgExam,
          finalScore,
          predicate,
          kktpMin: input.kktpMin,
          kktpMax: input.kktpMax,
          notes: finalNotes,
        },
        select: { id: true },
      });
      return inserted.id;
    });

    const [tpRows, allStudentGrades] = await Promise.all([
      listTpGrades({
        studentId: input.studentId,
        subjectCode: input.subjectCode,
        semester: input.semester,
        academicYear: input.academicYear,
      }),
      listGrades({ studentId: input.studentId }),
    ]);

    const summaryGrade = allStudentGrades.find((g) => g.id === gradeId);
    if (!summaryGrade) {
      throw new Error("Summary grade not found after sync.");
    }

    return { tpRows, summaryGrade };
  } catch (error) {
    console.error("Failed to save TP grades:", error);
    throw new Error("Gagal menyimpan nilai berbasis TP & deskripsi KKTP.", {
      cause: error,
    });
  }
}

export async function listGrades(filters?: {
  studentId?: number;
  semester?: SemesterType;
  academicYear?: string;
}): Promise<GradeDTO[]> {
  try {
    const where: Prisma.GradeWhereInput = {};
    if (filters?.studentId) where.studentId = filters.studentId;
    if (filters?.semester) where.semester = filters.semester;
    if (filters?.academicYear) where.academicYear = filters.academicYear;

    const hasFilters = Boolean(
      filters?.studentId || filters?.semester || filters?.academicYear
    );

    const rows = await prisma.grade.findMany({
      where,
      include: {
        student: { select: { name: true, nis: true, className: true } },
        teacher: { select: { name: true } },
      },
      orderBy: hasFilters
        ? [{ student: { name: "asc" } }, { subject: "asc" }]
        : [{ updatedAt: "desc" }, { subject: "asc" }],
    });

    return rows.map((r) => ({
      id: r.id,
      studentId: r.studentId,
      studentName: r.student.name,
      studentNis: r.student.nis,
      studentClassName: r.student.className,
      teacherId: r.teacherId,
      teacherName: r.teacher?.name ?? null,
      subjectCode: r.subjectCode,
      subject: r.subject,
      category: (["Wajib", "Pilihan", "Muatan Lokal"].includes(r.category)
        ? r.category
        : "Wajib") as SubjectCategoryType,
      semester: (r.semester === "Genap" ? "Genap" : "Ganjil") as SemesterType,
      academicYear: r.academicYear,
      taskScore: r.taskScore,
      midtermScore: r.midtermScore,
      finalExamScore: r.finalExamScore,
      finalScore: r.finalScore,
      predicate: (["A", "B", "C", "D"].includes(r.predicate)
        ? r.predicate
        : "C") as PredicateType,
      kktpMin: r.kktpMin,
      kktpMax: r.kktpMax,
      notes: r.notes,
    }));
  } catch (error) {
    console.error("Failed to list grades:", error);
    throw new Error("Gagal memuat data nilai semester.", { cause: error });
  }
}

export async function createGrade(input: {
  studentId: number;
  teacherId?: number | null;
  subjectCode?: string;
  subject: string;
  category?: SubjectCategoryType;
  semester: SemesterType;
  academicYear: string;
  taskScore: number;
  midtermScore: number;
  finalExamScore: number;
  kktpMin?: number;
  kktpMax?: number;
  notes: string;
}): Promise<GradeDTO> {
  try {
    const { finalScore, predicate } = computeFinalAndPredicate(
      input.taskScore,
      input.midtermScore,
      input.finalExamScore
    );

    const existing = await prisma.grade.findFirst({
      where: {
        studentId: input.studentId,
        subject: input.subject,
        semester: input.semester,
        academicYear: input.academicYear,
      },
      select: { id: true },
    });

    let gradeId: number;
    if (existing) {
      const updated = await prisma.grade.update({
        where: { id: existing.id },
        data: {
          teacherId: input.teacherId ?? null,
          subjectCode: input.subjectCode ?? "",
          category: input.category ?? "Wajib",
          taskScore: input.taskScore,
          midtermScore: input.midtermScore,
          finalExamScore: input.finalExamScore,
          finalScore,
          predicate,
          kktpMin: input.kktpMin ?? 70,
          kktpMax: input.kktpMax ?? 85,
          notes: input.notes,
          updatedAt: new Date(),
        },
        select: { id: true },
      });
      gradeId = updated.id;
    } else {
      const inserted = await prisma.grade.create({
        data: {
          studentId: input.studentId,
          teacherId: input.teacherId ?? null,
          subjectCode: input.subjectCode ?? "",
          subject: input.subject,
          category: input.category ?? "Wajib",
          semester: input.semester,
          academicYear: input.academicYear,
          taskScore: input.taskScore,
          midtermScore: input.midtermScore,
          finalExamScore: input.finalExamScore,
          finalScore,
          predicate,
          kktpMin: input.kktpMin ?? 70,
          kktpMax: input.kktpMax ?? 85,
          notes: input.notes,
        },
        select: { id: true },
      });
      gradeId = inserted.id;
    }

    const all = await listGrades({ studentId: input.studentId });
    const found = all.find((g) => g.id === gradeId);
    if (!found) {
      throw new Error("Saved grade could not be reloaded.");
    }
    return found;
  } catch (error) {
    console.error("Failed to save grade:", error);
    throw new Error("Gagal menyimpan nilai semester.", { cause: error });
  }
}

export async function updateGradeById(
  id: number,
  input: {
    teacherId?: number | null;
    subjectCode?: string;
    subject?: string;
    category?: SubjectCategoryType;
    semester?: SemesterType;
    academicYear?: string;
    taskScore: number;
    midtermScore: number;
    finalExamScore: number;
    kktpMin?: number;
    kktpMax?: number;
    notes: string;
  }
): Promise<GradeDTO | null> {
  try {
    const existing = await prisma.grade.findUnique({ where: { id } });
    if (!existing) return null;

    const { finalScore, predicate } = computeFinalAndPredicate(
      input.taskScore,
      input.midtermScore,
      input.finalExamScore
    );

    await prisma.grade.update({
      where: { id },
      data: {
        teacherId:
          input.teacherId !== undefined
            ? input.teacherId
            : existing.teacherId,
        subjectCode: input.subjectCode ?? existing.subjectCode,
        subject: input.subject ?? existing.subject,
        category: input.category ?? existing.category,
        semester: input.semester ?? existing.semester,
        academicYear: input.academicYear ?? existing.academicYear,
        taskScore: input.taskScore,
        midtermScore: input.midtermScore,
        finalExamScore: input.finalExamScore,
        finalScore,
        predicate,
        kktpMin: input.kktpMin ?? existing.kktpMin,
        kktpMax: input.kktpMax ?? existing.kktpMax,
        notes: input.notes,
        updatedAt: new Date(),
      },
    });

    const list = await listGrades({ studentId: existing.studentId });
    return list.find((g) => g.id === id) ?? null;
  } catch (error) {
    console.error("Failed to update grade:", error);
    throw new Error("Gagal memperbarui nilai semester.", { cause: error });
  }
}

export async function deleteGradeById(id: number): Promise<boolean> {
  try {
    const existing = await prisma.grade.findUnique({ where: { id } });
    if (!existing) return false;

    await prisma.$transaction(async (tx) => {
      await tx.grade.delete({ where: { id } });
      if (existing.subjectCode) {
        await tx.tpGrade.deleteMany({
          where: {
            studentId: existing.studentId,
            subjectCode: existing.subjectCode,
            semester: existing.semester,
            academicYear: existing.academicYear,
          },
        });
        await tx.studentKktp.deleteMany({
          where: {
            studentId: existing.studentId,
            subjectCode: existing.subjectCode,
            semester: existing.semester,
            academicYear: existing.academicYear,
          },
        });
      }
    });
    return true;
  } catch (error) {
    if (isPrismaNotFound(error)) return false;
    console.error("Failed to delete grade:", error);
    throw new Error("Gagal menghapus nilai semester.", { cause: error });
  }
}

export async function listKokurikulerPrograms(): Promise<
  KokurikulerProgramDTO[]
> {
  try {
    const rows = await prisma.kokurikulerProgram.findMany({
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    });
    return rows.map((r) => ({
      id: r.id,
      dimension: r.dimension,
      programType: r.programType,
      theme: r.theme,
      aspect: r.aspect,
      criteriaVeryGood: r.criteriaVeryGood,
      criteriaGood: r.criteriaGood,
      criteriaFair: r.criteriaFair,
      criteriaPoor: r.criteriaPoor,
      sortOrder: r.sortOrder,
    }));
  } catch (error) {
    console.error("Failed to list kokurikuler programs:", error);
    throw new Error("Gagal memuat program kokurikuler.", { cause: error });
  }
}

export async function listKokurikulerReferenceOptions(): Promise<{
  dimensions: string[];
  programTypes: string[];
}> {
  const dimensionSet = new Set<string>(curriculumSeed.kokurikulerDimensions);
  const typeSet = new Set<string>(curriculumSeed.kokurikulerTypes);

  try {
    const [programs, scores] = await Promise.all([
      prisma.kokurikulerProgram.findMany({
        select: { dimension: true, programType: true },
      }),
      prisma.kokurikulerScore.findMany({
        select: { dimension: true },
      }),
    ]);

    for (const p of programs) {
      if (p.dimension?.trim()) dimensionSet.add(p.dimension.trim());
      if (p.programType?.trim()) typeSet.add(p.programType.trim());
    }
    for (const s of scores) {
      if (s.dimension?.trim()) dimensionSet.add(s.dimension.trim());
    }
  } catch (error) {
    console.error("Failed to merge kokurikuler options from DB:", error);
  }

  return {
    dimensions: Array.from(dimensionSet),
    programTypes: Array.from(typeSet),
  };
}

export async function createKokurikulerProgram(
  input: Omit<KokurikulerProgramDTO, "id">
): Promise<KokurikulerProgramDTO> {
  try {
    return await prisma.kokurikulerProgram.create({ data: input });
  } catch (error) {
    console.error("Failed to create kokurikuler program:", error);
    throw new Error("Gagal menyimpan program kokurikuler.", { cause: error });
  }
}

export async function deleteKokurikulerProgram(id: number): Promise<boolean> {
  try {
    await prisma.kokurikulerProgram.delete({ where: { id } });
    return true;
  } catch (error) {
    if (isPrismaNotFound(error)) return false;
    console.error("Failed to delete kokurikuler program:", error);
    throw new Error("Gagal menghapus program kokurikuler.", { cause: error });
  }
}

export async function deleteKokurikulerScore(id: number): Promise<boolean> {
  try {
    await prisma.kokurikulerScore.delete({ where: { id } });
    return true;
  } catch (error) {
    if (isPrismaNotFound(error)) return false;
    console.error("Failed to delete kokurikuler score:", error);
    throw new Error("Gagal menghapus capaian kokurikuler.", { cause: error });
  }
}

export async function listKokurikulerScores(filters: {
  studentId?: number;
  semester: SemesterType;
  academicYear: string;
}): Promise<KokurikulerScoreDTO[]> {
  try {
    const where: Prisma.KokurikulerScoreWhereInput = {
      semester: filters.semester,
      academicYear: filters.academicYear,
    };
    if (filters.studentId) where.studentId = filters.studentId;

    const rows = await prisma.kokurikulerScore.findMany({
      where,
      orderBy: { id: "asc" },
    });

    return rows.map((r) => ({
      id: r.id,
      studentId: r.studentId,
      programId: r.programId,
      semester: (r.semester === "Genap" ? "Genap" : "Ganjil") as SemesterType,
      academicYear: r.academicYear,
      dimension: r.dimension,
      aspect: r.aspect,
      level: (["Sangat Baik", "Baik", "Cukup", "Kurang"].includes(r.level)
        ? r.level
        : "Baik") as KokurikulerLevelType,
      narrative: r.narrative,
    }));
  } catch (error) {
    console.error("Failed to list kokurikuler scores:", error);
    throw new Error("Gagal memuat capaian kokurikuler.", { cause: error });
  }
}

export async function upsertKokurikulerScore(input: {
  studentId: number;
  programId?: number | null;
  semester: SemesterType;
  academicYear: string;
  dimension: string;
  aspect: string;
  level: KokurikulerLevelType;
  narrative?: string;
}): Promise<KokurikulerScoreDTO> {
  try {
    const student = await getStudentById(input.studentId);
    if (!student) {
      throw new Error("Murid tidak ditemukan.");
    }

    let programRow: PrismaKokurikulerProgram | null = null;
    if (input.programId) {
      programRow = await prisma.kokurikulerProgram.findUnique({
        where: { id: input.programId },
      });
    }

    const narrative =
      input.narrative && input.narrative.trim().length > 0
        ? input.narrative.trim()
        : buildKokurikulerNarrative({
            studentCallName: getDisplayCallName(student.name, student.nickname),
            dimension: input.dimension,
            level: input.level,
            aspect: input.aspect || programRow?.aspect || "",
            customCriteria: programRow
              ? {
                  criteriaVeryGood: programRow.criteriaVeryGood,
                  criteriaGood: programRow.criteriaGood,
                  criteriaFair: programRow.criteriaFair,
                  criteriaPoor: programRow.criteriaPoor,
                }
              : undefined,
          });

    const existing = await prisma.kokurikulerScore.findFirst({
      where: {
        studentId: input.studentId,
        semester: input.semester,
        academicYear: input.academicYear,
        dimension: input.dimension,
      },
      select: { id: true },
    });

    const row = existing
      ? await prisma.kokurikulerScore.update({
          where: { id: existing.id },
          data: {
            programId: input.programId ?? null,
            aspect: input.aspect,
            level: input.level,
            narrative,
            updatedAt: new Date(),
          },
        })
      : await prisma.kokurikulerScore.create({
          data: {
            studentId: input.studentId,
            programId: input.programId ?? null,
            semester: input.semester,
            academicYear: input.academicYear,
            dimension: input.dimension,
            aspect: input.aspect,
            level: input.level,
            narrative,
          },
        });

    return {
      id: row.id,
      studentId: row.studentId,
      programId: row.programId,
      semester: (row.semester === "Genap" ? "Genap" : "Ganjil") as SemesterType,
      academicYear: row.academicYear,
      dimension: row.dimension,
      aspect: row.aspect,
      level: row.level as KokurikulerLevelType,
      narrative: row.narrative,
    };
  } catch (error) {
    console.error("Failed to save kokurikuler score:", error);
    throw new Error("Gagal menyimpan capaian kokurikuler.", { cause: error });
  }
}

export async function listExtracurricularBank(): Promise<
  ExtracurricularBankDTO[]
> {
  try {
    await ensureCurriculumSeeds();
    return await prisma.extracurricularBank.findMany({
      orderBy: [{ name: "asc" }, { predicate: "asc" }],
    });
  } catch (error) {
    console.error("Failed to list extracurricular bank:", error);
    throw new Error("Gagal memuat bank deskripsi ekstrakurikuler.", {
      cause: error,
    });
  }
}

export async function createExtracurricularBankTemplate(
  input: Omit<ExtracurricularBankDTO, "id">
): Promise<ExtracurricularBankDTO> {
  try {
    return await prisma.extracurricularBank.create({ data: input });
  } catch (error) {
    console.error("Failed to create extracurricular bank template:", error);
    throw new Error("Gagal menyimpan template ekstrakurikuler.", {
      cause: error,
    });
  }
}

export async function listStudentExtracurriculars(filters: {
  studentId: number;
  semester: SemesterType;
  academicYear: string;
}): Promise<StudentExtracurricularDTO[]> {
  try {
    const rows = await prisma.studentExtracurricular.findMany({
      where: {
        studentId: filters.studentId,
        semester: filters.semester,
        academicYear: filters.academicYear,
      },
      orderBy: { slotOrder: "asc" },
    });

    return rows.map((r) => ({
      id: r.id,
      studentId: r.studentId,
      semester: (r.semester === "Genap" ? "Genap" : "Ganjil") as SemesterType,
      academicYear: r.academicYear,
      slotOrder: r.slotOrder,
      name: r.name,
      predicate: r.predicate,
      description: r.description,
    }));
  } catch (error) {
    console.error("Failed to list student extracurriculars:", error);
    throw new Error("Gagal memuat ekstrakurikuler murid.", { cause: error });
  }
}

export async function saveStudentExtracurriculars(input: {
  studentId: number;
  semester: SemesterType;
  academicYear: string;
  items: {
    slotOrder: number;
    name: string;
    predicate: string;
    description: string;
  }[];
}): Promise<StudentExtracurricularDTO[]> {
  try {
    const toInsert = input.items
      .filter((i) => i.name.trim().length > 0)
      .slice(0, 8)
      .map((i, idx) => ({
        studentId: input.studentId,
        semester: input.semester,
        academicYear: input.academicYear,
        slotOrder: i.slotOrder || idx + 1,
        name: i.name.trim(),
        predicate: i.predicate || "B",
        description: i.description.trim(),
      }));

    await prisma.$transaction(async (tx) => {
      await tx.studentExtracurricular.deleteMany({
        where: {
          studentId: input.studentId,
          semester: input.semester,
          academicYear: input.academicYear,
        },
      });
      if (toInsert.length > 0) {
        await tx.studentExtracurricular.createMany({ data: toInsert });
      }
    });

    return await listStudentExtracurriculars({
      studentId: input.studentId,
      semester: input.semester,
      academicYear: input.academicYear,
    });
  } catch (error) {
    console.error("Failed to save student extracurriculars:", error);
    throw new Error("Gagal menyimpan daftar ekstrakurikuler murid.", {
      cause: error,
    });
  }
}

export async function getAttendanceSummary(
  studentId: number,
  semester: SemesterType,
  academicYear: string
): Promise<AttendanceSummaryDTO> {
  try {
    const row = await prisma.attendanceSummary.findFirst({
      where: { studentId, semester, academicYear },
    });

    if (row) {
      return {
        id: row.id,
        studentId: row.studentId,
        semester: row.semester === "Genap" ? "Genap" : "Ganjil",
        academicYear: row.academicYear,
        sickDays: row.sickDays,
        permitDays: row.permitDays,
        absentDays: row.absentDays,
        homeroomNotes: row.homeroomNotes,
        extracurricular: row.extracurricular,
        parentResponse: row.parentResponse,
        promotionStatus: row.promotionStatus,
        promotionTargetClass: row.promotionTargetClass,
      };
    }

    return {
      id: 0,
      studentId,
      semester,
      academicYear,
      sickDays: 0,
      permitDays: 0,
      absentDays: 0,
      homeroomNotes: "",
      extracurricular: "",
      parentResponse: "",
      promotionStatus: "",
      promotionTargetClass: "",
    };
  } catch (error) {
    console.error("Failed to fetch attendance summary:", error);
    throw new Error("Gagal memuat catatan kehadiran.", { cause: error });
  }
}

export async function upsertAttendanceSummary(input: {
  studentId: number;
  semester: SemesterType;
  academicYear: string;
  sickDays: number;
  permitDays: number;
  absentDays: number;
  homeroomNotes: string;
  extracurricular: string;
  parentResponse?: string;
  promotionStatus?: string;
  promotionTargetClass?: string;
}): Promise<AttendanceSummaryDTO> {
  try {
    const existing = await prisma.attendanceSummary.findFirst({
      where: {
        studentId: input.studentId,
        semester: input.semester,
        academicYear: input.academicYear,
      },
      select: { id: true },
    });

    const row = existing
      ? await prisma.attendanceSummary.update({
          where: { id: existing.id },
          data: {
            sickDays: input.sickDays,
            permitDays: input.permitDays,
            absentDays: input.absentDays,
            homeroomNotes: input.homeroomNotes,
            extracurricular: input.extracurricular,
            parentResponse: input.parentResponse ?? "",
            promotionStatus: input.promotionStatus ?? "",
            promotionTargetClass: input.promotionTargetClass ?? "",
            updatedAt: new Date(),
          },
        })
      : await prisma.attendanceSummary.create({
          data: {
            studentId: input.studentId,
            semester: input.semester,
            academicYear: input.academicYear,
            sickDays: input.sickDays,
            permitDays: input.permitDays,
            absentDays: input.absentDays,
            homeroomNotes: input.homeroomNotes,
            extracurricular: input.extracurricular,
            parentResponse: input.parentResponse ?? "",
            promotionStatus: input.promotionStatus ?? "",
            promotionTargetClass: input.promotionTargetClass ?? "",
          },
        });

    return {
      id: row.id,
      studentId: row.studentId,
      semester: row.semester === "Genap" ? "Genap" : "Ganjil",
      academicYear: row.academicYear,
      sickDays: row.sickDays,
      permitDays: row.permitDays,
      absentDays: row.absentDays,
      homeroomNotes: row.homeroomNotes,
      extracurricular: row.extracurricular,
      parentResponse: row.parentResponse,
      promotionStatus: row.promotionStatus,
      promotionTargetClass: row.promotionTargetClass,
    };
  } catch (error) {
    console.error("Failed to save attendance summary:", error);
    throw new Error("Gagal menyimpan catatan kehadiran & wali kelas.", {
      cause: error,
    });
  }
}

export async function getStudentReportData(
  studentId: number,
  semester?: SemesterType,
  academicYear?: string
): Promise<StudentReportDTO | null> {
  try {
    const [school, student, subjectList] = await Promise.all([
      getSchoolSettings(),
      getStudentById(studentId),
      listSubjects(),
    ]);

    if (!student) return null;

    const targetSemester = semester ?? school.activeSemester;
    const targetYear =
      academicYear ?? student.academicYear ?? school.academicYear;

    const [studentGrades, attendance, kokurikuler, extracurriculars] =
      await Promise.all([
        listGrades({
          studentId,
          semester: targetSemester,
          academicYear: targetYear,
        }),
        getAttendanceSummary(studentId, targetSemester, targetYear),
        listKokurikulerScores({
          studentId,
          semester: targetSemester,
          academicYear: targetYear,
        }),
        listStudentExtracurriculars({
          studentId,
          semester: targetSemester,
          academicYear: targetYear,
        }),
      ]);

    const averageScore =
      studentGrades.length > 0
        ? Math.round(
            (studentGrades.reduce((sum, g) => sum + g.finalScore, 0) /
              studentGrades.length) *
              10
          ) / 10
        : 0;

    return {
      school,
      student,
      semester: targetSemester,
      academicYear: targetYear,
      subjects: subjectList,
      grades: studentGrades,
      attendance,
      kokurikuler,
      extracurriculars,
      averageScore,
    };
  } catch (error) {
    console.error("Failed to generate student report data:", error);
    throw new Error("Gagal memuat data raport murid.", { cause: error });
  }
}

export async function getLeggerSummary(params?: {
  semester?: SemesterType;
  academicYear?: string;
  className?: string;
}): Promise<LeggerSummaryDTO> {
  try {
    const school = await getSchoolSettings();
    const semester = params?.semester ?? school.activeSemester;
    const academicYear = params?.academicYear ?? school.academicYear;

    const [subjectList, allStudents, allGrades] = await Promise.all([
      listSubjects(),
      listStudents(),
      listGrades({ semester, academicYear }),
    ]);

    const filteredStudents = params?.className
      ? allStudents.filter((s) => s.className === params.className)
      : allStudents;

    const activeSubjects = subjectList.filter((s) => s.isActive);

    const rawRows: LeggerRowDTO[] = filteredStudents.map((st) => {
      const studentGrades = allGrades.filter((g) => g.studentId === st.id);
      const scoresBySubject: Record<string, number | null> = {};

      for (const subj of activeSubjects) {
        const match = studentGrades.find(
          (g) =>
            (g.subjectCode && g.subjectCode === subj.code) ||
            g.subject.toLowerCase() === subj.name.toLowerCase()
        );
        scoresBySubject[subj.code] = match ? match.finalScore : null;
      }

      const validScores = Object.values(scoresBySubject).filter(
        (v): v is number => v !== null
      );
      const totalScore = validScores.reduce((acc, v) => acc + v, 0);
      const averageScore =
        validScores.length > 0
          ? Math.round((totalScore / validScores.length) * 10) / 10
          : 0;

      return {
        studentId: st.id,
        nis: st.nis,
        nisn: st.nisn,
        name: st.name,
        nickname: st.nickname,
        className: st.className,
        gender: st.gender,
        scoresBySubject,
        totalScore,
        averageScore,
        rank: 0,
      };
    });

    const ranked = [...rawRows].sort(
      (a, b) => b.totalScore - a.totalScore || b.averageScore - a.averageScore
    );
    const rankMap = new Map<number, number>();
    ranked.forEach((row, index) => {
      rankMap.set(row.studentId, row.totalScore > 0 ? index + 1 : 0);
    });

    const rows = rawRows.map((row) => ({
      ...row,
      rank: rankMap.get(row.studentId) ?? 0,
    }));

    return {
      semester,
      academicYear,
      className: params?.className || "Semua Kelas",
      subjects: activeSubjects,
      rows,
    };
  } catch (error) {
    console.error("Failed to build legger summary:", error);
    throw new Error("Gagal menyusun matriks legger nilai.", { cause: error });
  }
}

export async function getDashboardOverview() {
  try {
    const [school, allTeachers, allStudents, allGrades, subjectList, programs] =
      await Promise.all([
        getSchoolSettings(),
        listTeachers(),
        listStudents(),
        listGrades(),
        listSubjects(),
        listKokurikulerPrograms(),
      ]);

    const activeGrades = allGrades.filter(
      (g) =>
        g.semester === school.activeSemester &&
        g.academicYear === school.academicYear
    );

    const averageScore =
      activeGrades.length > 0
        ? Math.round(
            (activeGrades.reduce((sum, g) => sum + g.finalScore, 0) /
              activeGrades.length) *
              10
          ) / 10
        : 0;

    return {
      school,
      teacherCount: allTeachers.length,
      studentCount: allStudents.length,
      subjectCount: subjectList.filter((s) => s.isActive).length,
      kokurikulerCount: programs.length,
      activeGradeCount: activeGrades.length,
      averageScore,
      recentStudents: allStudents.slice(0, 6),
      recentTeachers: allTeachers.slice(0, 5),
    };
  } catch (error) {
    console.error("Failed to load dashboard overview:", error);
    throw new Error("Gagal memuat ringkasan e-Raport.", { cause: error });
  }
}
