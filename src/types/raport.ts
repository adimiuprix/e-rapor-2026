export type SemesterType = "Ganjil" | "Genap";
export type GenderType = "L" | "P";
export type PredicateType = "A" | "B" | "C" | "D";
export type SubjectCategoryType = "Wajib" | "Pilihan" | "Muatan Lokal";
export type KokurikulerLevelType =
  | "Sangat Baik"
  | "Baik"
  | "Cukup"
  | "Kurang";

export interface SchoolSettingsDTO {
  id: number;
  schoolName: string;
  npsn: string;
  address: string;
  street: string;
  rt: string;
  rw: string;
  dusun: string;
  village: string;
  district: string;
  regency: string;
  province: string;
  postalCode: string;
  website: string;
  email: string;
  phase: string;
  className: string;
  homeroomTeacherName: string;
  homeroomTeacherNip: string;
  reportPlace: string;
  reportDate: string;
  principalName: string;
  principalNip: string;
  academicYear: string;
  activeSemester: SemesterType;
}

export interface TeacherDTO {
  id: number;
  nip: string;
  name: string;
  subject: string;
  homeroomClass: string;
  phone: string;
  email: string;
}

export interface StudentDTO {
  id: number;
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
  homeroomTeacherId: number | null;
  homeroomTeacherName: string | null;
  address: string;
  rt: string;
  rw: string;
  village: string;
  district: string;
  postalCode: string;
  parentName: string;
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

export interface SubjectDTO {
  id: number;
  code: string;
  name: string;
  shortName: string;
  category: SubjectCategoryType;
  subGroup: string;
  sortOrder: number;
  isActive: boolean;
  defaultKktpMin: number;
  defaultKktpMax: number;
}

export interface LearningObjectiveDTO {
  id: number;
  subjectCode: string;
  gradeLevel: number;
  semester: SemesterType;
  religion: string;
  tpNumber: number;
  description: string;
}

export interface TpGradeDTO {
  id: number;
  studentId: number;
  subjectCode: string;
  semester: SemesterType;
  academicYear: string;
  tpNumber: number;
  dailyScore: number;
  finalExamScore: number;
  tpFinalScore: number;
}

export interface GradeDTO {
  id: number;
  studentId: number;
  studentName: string;
  studentNis: string;
  studentClassName: string;
  teacherId: number | null;
  teacherName: string | null;
  subjectCode: string;
  subject: string;
  category: SubjectCategoryType;
  semester: SemesterType;
  academicYear: string;
  taskScore: number;
  midtermScore: number;
  finalExamScore: number;
  finalScore: number;
  predicate: PredicateType;
  kktpMin: number;
  kktpMax: number;
  notes: string;
}

export interface KokurikulerProgramDTO {
  id: number;
  dimension: string;
  programType: string;
  theme: string;
  aspect: string;
  criteriaVeryGood: string;
  criteriaGood: string;
  criteriaFair: string;
  criteriaPoor: string;
  sortOrder: number;
}

export interface KokurikulerScoreDTO {
  id: number;
  studentId: number;
  programId: number | null;
  semester: SemesterType;
  academicYear: string;
  dimension: string;
  aspect: string;
  level: KokurikulerLevelType;
  narrative: string;
}

export interface ExtracurricularBankDTO {
  id: number;
  name: string;
  predicate: string;
  description: string;
  isDefault: boolean;
}

export interface StudentExtracurricularDTO {
  id: number;
  studentId: number;
  semester: SemesterType;
  academicYear: string;
  slotOrder: number;
  name: string;
  predicate: string;
  description: string;
}

export interface AttendanceSummaryDTO {
  id: number;
  studentId: number;
  semester: SemesterType;
  academicYear: string;
  sickDays: number;
  permitDays: number;
  absentDays: number;
  homeroomNotes: string;
  extracurricular: string;
  parentResponse: string;
  promotionStatus: string;
  promotionTargetClass: string;
}

export interface StudentReportDTO {
  school: SchoolSettingsDTO;
  student: StudentDTO;
  semester: SemesterType;
  academicYear: string;
  subjects: SubjectDTO[];
  grades: GradeDTO[];
  attendance: AttendanceSummaryDTO;
  kokurikuler: KokurikulerScoreDTO[];
  extracurriculars: StudentExtracurricularDTO[];
  averageScore: number;
}

export interface LeggerRowDTO {
  studentId: number;
  nis: string;
  nisn: string;
  name: string;
  nickname: string;
  className: string;
  gender: GenderType;
  scoresBySubject: Record<string, number | null>;
  totalScore: number;
  averageScore: number;
  rank: number;
}

export interface LeggerSummaryDTO {
  semester: SemesterType;
  academicYear: string;
  className: string;
  subjects: SubjectDTO[];
  rows: LeggerRowDTO[];
}
