import type {
  KokurikulerLevelType,
  PredicateType,
  SemesterType,
} from "@/types/raport";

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
