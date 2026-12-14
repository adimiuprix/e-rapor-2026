import type {
  KokurikulerLevelType,
  PredicateType,
  SemesterType,
  SubjectCategoryType,
} from "@/types/raport";

export interface DefaultSubjectSeed {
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

export const DEFAULT_SUBJECTS: DefaultSubjectSeed[] = [
  {
    code: "AGM",
    name: "Pendidikan Agama dan Budi Pekerti",
    shortName: "PAI",
    category: "Wajib",
    subGroup: "",
    sortOrder: 1,
    isActive: true,
    defaultKktpMin: 70,
    defaultKktpMax: 85,
  },
  {
    code: "PP",
    name: "Pendidikan Pancasila",
    shortName: "P. Panc",
    category: "Wajib",
    subGroup: "",
    sortOrder: 2,
    isActive: true,
    defaultKktpMin: 70,
    defaultKktpMax: 85,
  },
  {
    code: "BIN",
    name: "Bahasa Indonesia",
    shortName: "B. Ind",
    category: "Wajib",
    subGroup: "",
    sortOrder: 3,
    isActive: true,
    defaultKktpMin: 70,
    defaultKktpMax: 85,
  },
  {
    code: "MAT",
    name: "Matematika",
    shortName: "Mat",
    category: "Wajib",
    subGroup: "",
    sortOrder: 4,
    isActive: true,
    defaultKktpMin: 70,
    defaultKktpMax: 85,
  },
  {
    code: "IPAS",
    name: "Ilmu Pengetahuan Alam dan Sosial",
    shortName: "IPAS",
    category: "Wajib",
    subGroup: "",
    sortOrder: 5,
    isActive: true,
    defaultKktpMin: 70,
    defaultKktpMax: 85,
  },
  {
    code: "PJOK",
    name: "Pendidikan Jasmani, Olahraga, dan Kesehatan",
    shortName: "PJOK",
    category: "Wajib",
    subGroup: "",
    sortOrder: 6,
    isActive: true,
    defaultKktpMin: 70,
    defaultKktpMax: 85,
  },
  {
    code: "SMUSIK",
    name: "Seni Musik",
    shortName: "Musik",
    category: "Wajib",
    subGroup: "Seni (Pilihan)",
    sortOrder: 7,
    isActive: true,
    defaultKktpMin: 70,
    defaultKktpMax: 85,
  },
  {
    code: "STARI",
    name: "Seni Tari",
    shortName: "Tari",
    category: "Wajib",
    subGroup: "Seni (Pilihan)",
    sortOrder: 8,
    isActive: true,
    defaultKktpMin: 70,
    defaultKktpMax: 85,
  },
  {
    code: "SRUPA",
    name: "Seni Rupa",
    shortName: "Rupa",
    category: "Wajib",
    subGroup: "Seni (Pilihan)",
    sortOrder: 9,
    isActive: true,
    defaultKktpMin: 70,
    defaultKktpMax: 85,
  },
  {
    code: "BING",
    name: "Bahasa Inggris",
    shortName: "B. Ing",
    category: "Wajib",
    subGroup: "",
    sortOrder: 10,
    isActive: true,
    defaultKktpMin: 70,
    defaultKktpMax: 85,
  },
  {
    code: "KKA",
    name: "Koding dan Kecerdasan Artifisial",
    shortName: "KKA",
    category: "Pilihan",
    subGroup: "",
    sortOrder: 11,
    isActive: true,
    defaultKktpMin: 70,
    defaultKktpMax: 85,
  },
  {
    code: "BJW",
    name: "Bahasa Daerah",
    shortName: "B. Daerah",
    category: "Muatan Lokal",
    subGroup: "",
    sortOrder: 12,
    isActive: true,
    defaultKktpMin: 70,
    defaultKktpMax: 85,
  },
  {
    code: "MULOK2",
    name: "Mulok 2",
    shortName: "Mulok 2",
    category: "Muatan Lokal",
    subGroup: "",
    sortOrder: 13,
    isActive: false,
    defaultKktpMin: 70,
    defaultKktpMax: 85,
  },
  {
    code: "MULOK3",
    name: "Mulok 3",
    shortName: "Mulok 3",
    category: "Muatan Lokal",
    subGroup: "",
    sortOrder: 14,
    isActive: false,
    defaultKktpMin: 70,
    defaultKktpMax: 85,
  },
  {
    code: "MULOK4",
    name: "Mulok 4",
    shortName: "Mulok 4",
    category: "Muatan Lokal",
    subGroup: "",
    sortOrder: 15,
    isActive: false,
    defaultKktpMin: 70,
    defaultKktpMax: 85,
  },
  {
    code: "MULOK5",
    name: "Mulok 5",
    shortName: "Mulok 5",
    category: "Muatan Lokal",
    subGroup: "",
    sortOrder: 16,
    isActive: false,
    defaultKktpMin: 70,
    defaultKktpMax: 85,
  },
];

export const KOKURIKULER_DIMENSIONS = [
  "Keimanan dan ketakwaan terhadap Tuhan YME",
  "Kewargaan",
  "Penalaran Kritis",
  "Kreativitas",
  "Kolaborasi",
  "Kemandirian",
  "Kesehatan",
  "Komunikasi",
];

export const KOKURIKULER_TYPES = [
  "Pembelajaran kolaboratif lintas disiplin ilmu",
  "Gerakan 7 KAIH (Bangun Pagi)",
  "Gerakan 7 KAIH (Beribadah)",
  "Gerakan 7 KAIH (Berolah Raga)",
  "Gerakan 7 KAIH (Makan Sehat Bergizi)",
  "Gerakan 7 KAIH (Gemar Belajar)",
  "Gerakan 7 KAIH (Bermasyarakat)",
  "Gerakan 7 KAIH (Tidur Cepat)",
  "Cara Lainnya",
];

export const DEFAULT_EXTRACURRICULAR_BANK = [
  {
    name: "Pramuka",
    predicate: "A",
    description:
      "Sangat baik dan menunjukkan antusiasme tinggi dalam kegiatan kepramukaan, penguasaan tali-temali, kedisiplinan, dan kerja sama tim.",
    isDefault: true,
  },
  {
    name: "Pramuka",
    predicate: "B",
    description:
      "Baik dan aktif mengikuti latihan kepramukaan, memahami nilai Tri Satya dan Dasa Dharma serta mampu bekerja sama dalam regu.",
    isDefault: true,
  },
  {
    name: "Pramuka",
    predicate: "C",
    description:
      "Cukup aktif mengikuti kegiatan kepramukaan dan perlu terus meningkatkan kedisiplinan serta partisipasi latihan.",
    isDefault: true,
  },
  {
    name: "Banjari",
    predicate: "A",
    description:
      "Sangat baik dalam melantunkan sholawat, menguasai ketukan rebana, serta menjaga kekompakan tim.",
    isDefault: false,
  },
  {
    name: "Menggambar",
    predicate: "A",
    description:
      "Sangat baik dalam mengekspresikan ide kreatif, gradasi warna, proporsi objek, dan kerapian karya.",
    isDefault: false,
  },
  {
    name: "Pencak Silat",
    predicate: "A",
    description:
      "Sangat baik dalam menguasai teknik dasar, rangkaian jurus, kedisiplinan latihan, dan sportivitas.",
    isDefault: false,
  },
  {
    name: "Karate",
    predicate: "A",
    description:
      "Sangat baik dalam menguasai teknik Kihon dan peragaan jurus Kata dasar dengan semangat juang tinggi.",
    isDefault: false,
  },
  {
    name: "Drumband / Marching Band",
    predicate: "A",
    description:
      "Sangat baik dalam memainkan alat musik sesuai ritme, menyelaraskan langkah, dan menjaga kekompakan tim.",
    isDefault: false,
  },
  {
    name: "Menari",
    predicate: "A",
    description:
      "Sangat baik dalam menguasai rangkaian gerak tari, kelenturan tubuh, pola lantai, dan keselarasan irama.",
    isDefault: false,
  },
  {
    name: "Karawitan",
    predicate: "A",
    description:
      "Sangat baik dalam menabuh instrumen gamelan, kepekaan wirama, dan pelestarian seni budaya lokal.",
    isDefault: false,
  },
  {
    name: "Bola Voli",
    predicate: "A",
    description:
      "Sangat baik dalam teknik passing bawah, servis, komunikasi, dan kerja sama tim di lapangan.",
    isDefault: false,
  },
];

export function computeTpScore(
  dailyScore: number,
  finalExamScore: number
): number {
  const safeDaily = Math.max(0, Math.min(100, Number(dailyScore) || 0));
  const safeExam = Math.max(0, Math.min(100, Number(finalExamScore) || 0));
  return Math.round((safeDaily * 0.6 + safeExam * 0.4) * 10) / 10;
}

export function computeFinalAndPredicate(
  taskScore: number,
  midtermScore: number,
  finalExamScore: number
): { finalScore: number; predicate: PredicateType } {
  const finalScore = Math.round(
    taskScore * 0.3 + midtermScore * 0.3 + finalExamScore * 0.4
  );
  return { finalScore, predicate: scoreToPredicate(finalScore) };
}

export function scoreToPredicate(score: number): PredicateType {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  return "D";
}

export function parseGradeLevel(className: string): number {
  const match = String(className || "").match(/[1-6]/);
  return match ? Number(match[0]) : 1;
}

export function normalizeReligion(raw: string): string {
  const val = String(raw || "").trim().toLowerCase();
  if (val.includes("kristen") || val.includes("protestan")) return "Kristen";
  if (val.includes("katolik") || val.includes("katholik")) return "Katolik";
  if (val.includes("hindu")) return "Hindu";
  if (val.includes("budha") || val.includes("buddha")) return "Buddha";
  if (val.includes("konghucu")) return "Konghucu";
  return "Islam";
}

export function getDisplayCallName(
  fullName: string,
  nickname?: string | null
): string {
  const cleanNick = (nickname || "").trim();
  if (cleanNick) return cleanNick;
  const parts = String(fullName || "").trim().split(/\s+/);
  return parts[0] || "Peserta Didik";
}

function cleanTpPhrase(text: string): string {
  return String(text || "")
    .trim()
    .replace(/[.]+$/, "")
    .trim();
}

export function getKktpQualifier(
  score: number,
  kktpMin: number,
  kktpMax: number
): string {
  if (score < kktpMin) return "perlu bimbingan dalam ";
  if (score <= kktpMax) return "baik dalam ";
  return "sangat baik dalam ";
}

export interface TpNarrativeInput {
  tpNumber: number;
  tpFinalScore: number;
  description: string;
}

export function buildCompetencyDescription(params: {
  studentCallName: string;
  items: TpNarrativeInput[];
  kktpMin: number;
  kktpMax: number;
}): string {
  const valid = params.items.filter(
    (item) => item.description.trim().length > 0 && item.tpFinalScore > 0
  );

  if (valid.length === 0) return "";

  const sortedDesc = [...valid].sort(
    (a, b) => b.tpFinalScore - a.tpFinalScore || a.tpNumber - b.tpNumber
  );
  const maxItem = sortedDesc[0];
  const minItem = sortedDesc[sortedDesc.length - 1];

  const maxQual = getKktpQualifier(
    maxItem.tpFinalScore,
    params.kktpMin,
    params.kktpMax
  );
  const maxText = cleanTpPhrase(maxItem.description);

  if (valid.length === 1 || maxItem.tpNumber === minItem.tpNumber) {
    return `Ananda ${params.studentCallName} ${maxQual}${maxText}.`;
  }

  const minQual = getKktpQualifier(
    minItem.tpFinalScore,
    params.kktpMin,
    params.kktpMax
  );
  const minText = cleanTpPhrase(minItem.description);

  return `Ananda ${params.studentCallName} ${maxQual}${maxText}, serta ${minQual}${minText}.`;
}

export function buildKokurikulerNarrative(params: {
  studentCallName: string;
  dimension: string;
  level: KokurikulerLevelType;
  aspect: string;
  customCriteria?: {
    criteriaVeryGood?: string;
    criteriaGood?: string;
    criteriaFair?: string;
    criteriaPoor?: string;
  };
}): string {
  const levelLower = params.level.toLowerCase();
  const criteriaMap: Record<KokurikulerLevelType, string | undefined> = {
    "Sangat Baik": params.customCriteria?.criteriaVeryGood,
    Baik: params.customCriteria?.criteriaGood,
    Cukup: params.customCriteria?.criteriaFair,
    Kurang: params.customCriteria?.criteriaPoor,
  };
  const chosenCriteria = (criteriaMap[params.level] || "").trim();
  const body = chosenCriteria || cleanTpPhrase(params.aspect) || "kegiatan kokurikuler";

  return `Pada dimensi ${params.dimension}, Ananda ${params.studentCallName} menunjukkan capaian ${levelLower} dalam ${body}.`;
}

export function formatSemesterLabel(semester: SemesterType): string {
  return semester === "Genap" ? "2 (Genap)" : "1 (Ganjil)";
}
