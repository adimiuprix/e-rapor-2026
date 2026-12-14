import JSZip from "jszip";
import { XMLParser } from "fast-xml-parser";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/db/index.ts";
import {
  buildCompetencyDescription,
  computeTpScore,
  getDisplayCallName,
  normalizeReligion,
  parseGradeLevel,
  scoreToPredicate,
} from "@/lib/raport-engine.ts";
import type { SemesterType, SubjectCategoryType } from "@/types/raport";

interface WorkbookSubjectSpec {
  code: string;
  sheetName: string;
  nameCell: string;
  shortCell?: string;
  fallbackName: string;
  fallbackShortName: string;
  category: SubjectCategoryType;
  subGroup: string;
  sortOrder: number;
  defaultActive: boolean;
}

const WORKBOOK_SUBJECT_LAYOUT: WorkbookSubjectSpec[] = [
  { code: "AGM", sheetName: "AGM", nameCell: "C3", shortCell: "G3", fallbackName: "Pendidikan Agama dan Budi Pekerti", fallbackShortName: "PAI", category: "Wajib", subGroup: "", sortOrder: 1, defaultActive: true },
  { code: "PP", sheetName: "PP", nameCell: "C4", shortCell: "G4", fallbackName: "Pendidikan Pancasila", fallbackShortName: "P. Panc", category: "Wajib", subGroup: "", sortOrder: 2, defaultActive: true },
  { code: "BIN", sheetName: "BIN", nameCell: "C5", shortCell: "G5", fallbackName: "Bahasa Indonesia", fallbackShortName: "B. Ind", category: "Wajib", subGroup: "", sortOrder: 3, defaultActive: true },
  { code: "MAT", sheetName: "MAT", nameCell: "C6", shortCell: "G6", fallbackName: "Matematika", fallbackShortName: "Mat", category: "Wajib", subGroup: "", sortOrder: 4, defaultActive: true },
  { code: "IPAS", sheetName: "IPAS", nameCell: "C7", shortCell: "G7", fallbackName: "Ilmu Pengetahuan Alam dan Sosial", fallbackShortName: "IPAS", category: "Wajib", subGroup: "", sortOrder: 5, defaultActive: true },
  { code: "PJOK", sheetName: "PJOK", nameCell: "C12", shortCell: "G12", fallbackName: "Pendidikan Jasmani, Olahraga, dan Kesehatan", fallbackShortName: "PJOK", category: "Wajib", subGroup: "", sortOrder: 6, defaultActive: true },
  { code: "SMUSIK", sheetName: "SMUSIK", nameCell: "C9", shortCell: "G9", fallbackName: "Seni Musik", fallbackShortName: "Musik", category: "Wajib", subGroup: "Seni (Pilihan)", sortOrder: 7, defaultActive: true },
  { code: "STARI", sheetName: "STARI", nameCell: "C10", shortCell: "G10", fallbackName: "Seni Tari", fallbackShortName: "Tari", category: "Wajib", subGroup: "Seni (Pilihan)", sortOrder: 8, defaultActive: true },
  { code: "SRUPA", sheetName: "SRUPA", nameCell: "C11", shortCell: "G11", fallbackName: "Seni Rupa", fallbackShortName: "Rupa", category: "Wajib", subGroup: "Seni (Pilihan)", sortOrder: 9, defaultActive: true },
  { code: "BING", sheetName: "BING", nameCell: "C13", shortCell: "G13", fallbackName: "Bahasa Inggris", fallbackShortName: "B. Ing", category: "Wajib", subGroup: "", sortOrder: 10, defaultActive: true },
  { code: "KKA", sheetName: "KKA", nameCell: "C14", shortCell: "G14", fallbackName: "Koding dan Kecerdasan Artifisial", fallbackShortName: "KKA", category: "Pilihan", subGroup: "", sortOrder: 11, defaultActive: true },
  { code: "BJW", sheetName: "BJW", nameCell: "C17", shortCell: "G17", fallbackName: "Bahasa Daerah", fallbackShortName: "B. Daerah", category: "Muatan Lokal", subGroup: "", sortOrder: 12, defaultActive: true },
  { code: "MULOK2", sheetName: "Mulok2", nameCell: "C18", shortCell: "G18", fallbackName: "Mulok 2", fallbackShortName: "Mulok 2", category: "Muatan Lokal", subGroup: "", sortOrder: 13, defaultActive: false },
  { code: "MULOK3", sheetName: "Mulok3", nameCell: "C19", shortCell: "G19", fallbackName: "Mulok 3", fallbackShortName: "Mulok 3", category: "Muatan Lokal", subGroup: "", sortOrder: 14, defaultActive: false },
  { code: "MULOK4", sheetName: "Mulok4", nameCell: "C20", shortCell: "G20", fallbackName: "Mulok 4", fallbackShortName: "Mulok 4", category: "Muatan Lokal", subGroup: "", sortOrder: 15, defaultActive: false },
  { code: "MULOK5", sheetName: "Mulok5", nameCell: "C21", shortCell: "G21", fallbackName: "Mulok 5", fallbackShortName: "Mulok 5", category: "Muatan Lokal", subGroup: "", sortOrder: 16, defaultActive: false },
];

export interface ExcelImportSummary {
  fileType: "aplikasi_v14" | "deskripsi_ekskul" | "unknown";
  schoolUpdated: boolean;
  schoolName: string;
  studentsImported: number;
  teachersImported: number;
  subjectsUpdated: number;
  learningObjectivesImported: number;
  tpGradesImported: number;
  subjectGradesSynced: number;
  kokurikulerProgramsImported: number;
  extracurricularBankImported: number;
  studentExtracurricularsImported: number;
  attendanceImported: number;
  warnings: string[];
}

type CellMap = Map<string, string>;

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  trimValues: false,
});

function asArray<T>(val: T | T[] | undefined | null): T[] {
  if (val === undefined || val === null) return [];
  return Array.isArray(val) ? val : [val];
}

function extractTextRecursive(node: unknown): string {
  if (node === null || node === undefined) return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractTextRecursive).join("");
  if (typeof node === "object") {
    const obj = node as Record<string, unknown>;
    if ("#text" in obj && typeof obj["#text"] !== "object") {
      return String(obj["#text"]);
    }
    let acc = "";
    for (const [k, v] of Object.entries(obj)) {
      if (k.startsWith("@_")) continue;
      acc += extractTextRecursive(v);
    }
    return acc;
  }
  return "";
}

function isExcelError(val: string): boolean {
  return /^#(NAME\?|REF!|N\/A|VALUE!|DIV\/0!|NUM!|NULL!)$/i.test(val.trim());
}

function cleanCellValue(val: string): string {
  const trimmed = val.trim();
  if (!trimmed || isExcelError(trimmed)) return "";
  return trimmed;
}

function colLettersToIndex(col: string): number {
  let num = 0;
  for (let i = 0; i < col.length; i++) {
    num = num * 26 + (col.charCodeAt(i) - 64);
  }
  return num;
}

function indexToColLetters(index: number): string {
  let col = "";
  let n = index;
  while (n > 0) {
    const rem = (n - 1) % 26;
    col = String.fromCharCode(65 + rem) + col;
    n = Math.floor((n - 1) / 26);
  }
  return col;
}

function parseNum(val: string): number | null {
  const cleaned = cleanCellValue(val);
  if (!cleaned) return null;
  const num = Number(cleaned.replace(",", "."));
  if (!Number.isFinite(num)) return null;
  return num;
}

async function loadWorkbookSheets(
  buffer: Buffer
): Promise<Map<string, CellMap>> {
  const zip = await JSZip.loadAsync(buffer);
  const wbFile = zip.file("xl/workbook.xml");
  const relsFile = zip.file("xl/_rels/workbook.xml.rels");

  if (!wbFile || !relsFile) {
    throw new Error("File tidak memiliki struktur workbook Excel (.xlsx/.xlsm) yang valid.");
  }

  const wbXml = xmlParser.parse(await wbFile.async("text"));
  const relsXml = xmlParser.parse(await relsFile.async("text"));

  const relMap = new Map<string, string>();
  for (const rel of asArray(relsXml?.Relationships?.Relationship)) {
    const id = rel?.["@_Id"];
    const target = rel?.["@_Target"];
    if (id && target) {
      relMap.set(id, target.startsWith("xl/") ? target : `xl/${target}`);
    }
  }

  const sst: string[] = [];
  const sstFile = zip.file("xl/sharedStrings.xml");
  if (sstFile) {
    const sstXml = xmlParser.parse(await sstFile.async("text"));
    for (const si of asArray(sstXml?.sst?.si)) {
      sst.push(extractTextRecursive(si));
    }
  }

  const sheets = new Map<string, CellMap>();
  for (const sh of asArray(wbXml?.workbook?.sheets?.sheet)) {
    const name = sh?.["@_name"];
    const rId = sh?.["@_r:id"];
    if (!name || !rId) continue;
    const target = relMap.get(rId);
    if (!target) continue;
    const sheetFile = zip.file(target);
    if (!sheetFile) continue;

    const sheetXml = xmlParser.parse(await sheetFile.async("text"));
    const cellMap: CellMap = new Map();

    for (const row of asArray(sheetXml?.worksheet?.sheetData?.row)) {
      for (const c of asArray(row?.c)) {
        const ref = c?.["@_r"];
        if (!ref) continue;
        const type = c?.["@_t"];
        let text = "";
        if (type === "s") {
          const idx = Number(c?.v);
          text = Number.isInteger(idx) && idx >= 0 && idx < sst.length ? sst[idx] : "";
        } else if (type === "inlineStr") {
          text = extractTextRecursive(c?.is);
        } else if (c?.v !== undefined && c?.v !== null) {
          text = String(c.v);
        }
        const cleaned = cleanCellValue(text);
        if (cleaned !== "") {
          cellMap.set(ref.toUpperCase(), cleaned);
        }
      }
    }
    sheets.set(name, cellMap);
  }

  return sheets;
}

function cell(map: CellMap | undefined, ref: string): string {
  if (!map) return "";
  return map.get(ref.toUpperCase()) ?? "";
}

async function importExtracurricularBankWorkbook(
  sheets: Map<string, CellMap>
): Promise<ExcelImportSummary> {
  let count = 0;
  const warnings: string[] = [];

  const banjari = sheets.get("Banjari");
  if (banjari) {
    const mapItems: { predicate: string; col: string }[] = [
      { predicate: "C", col: "B" },
      { predicate: "B", col: "C" },
      { predicate: "A", col: "D" },
    ];
    for (const item of mapItems) {
      const desc = cell(banjari, `${item.col}5`).replace(/^"|"$/g, "").trim();
      if (desc) {
        const existing = await prisma.extracurricularBank.findFirst({
          where: { name: "Banjari", predicate: item.predicate },
          select: { id: true },
        });
        if (existing) {
          await prisma.extracurricularBank.update({
            where: { id: existing.id },
            data: { description: desc },
          });
        } else {
          await prisma.extracurricularBank.create({
            data: {
              name: "Banjari",
              predicate: item.predicate,
              description: desc,
              isDefault: false,
            },
          });
        }
        count++;
      }
    }
  }

  const descSheet = sheets.get("Deskripsi");
  if (descSheet) {
    const headerCols = ["A", "C", "E", "G", "I", "K", "M", "O", "Q"];
    for (const col of headerCols) {
      const ekskulName = cell(descSheet, `${col}1`);
      if (!ekskulName) continue;
      const phrases: string[] = [];
      for (let r = 2; r <= 12; r++) {
        const txt = cell(descSheet, `${col}${r}`);
        if (txt) phrases.push(txt);
      }
      if (phrases.length > 0) {
        const combined = `Sangat baik dalam ${phrases.slice(0, 3).join(", ").replace(/\.+$/, "")}.`;
        const existing = await prisma.extracurricularBank.findFirst({
          where: { name: ekskulName, predicate: "A" },
          select: { id: true },
        });
        if (existing) {
          await prisma.extracurricularBank.update({
            where: { id: existing.id },
            data: { description: combined },
          });
        } else {
          await prisma.extracurricularBank.create({
            data: {
              name: ekskulName,
              predicate: "A",
              description: combined,
              isDefault: ekskulName.toLowerCase().includes("pramuka"),
            },
          });
        }
        count++;
      }
    }
  }

  return {
    fileType: "deskripsi_ekskul",
    schoolUpdated: false,
    schoolName: "",
    studentsImported: 0,
    teachersImported: 0,
    subjectsUpdated: 0,
    learningObjectivesImported: 0,
    tpGradesImported: 0,
    subjectGradesSynced: 0,
    kokurikulerProgramsImported: 0,
    extracurricularBankImported: count,
    studentExtracurricularsImported: 0,
    attendanceImported: 0,
    warnings,
  };
}

export async function importExcelWorkbook(
  buffer: Buffer
): Promise<ExcelImportSummary> {
  const sheets = await loadWorkbookSheets(buffer);

  if (sheets.has("Deskripsi") || (sheets.has("Banjari") && !sheets.has("SISWA"))) {
    return importExtracurricularBankWorkbook(sheets);
  }

  if (!sheets.has("SISWA") && !sheets.has("Sekolah ID")) {
    throw new Error(
      "Format file Excel tidak dikenali. Gunakan file aplikasi V1.4.xlsm / .xlsx atau Deskripsi Ekstrakurikuler.xlsx."
    );
  }

  const warnings: string[] = [];

  // Pre-read KKTP defaults from KKTP sheet so imported subjects inherit workbook thresholds
  const kktpSheet = sheets.get("KKTP");
  let globalKktpMin = 70;
  let globalKktpMax = 85;
  if (kktpSheet) {
    const rawMin = parseNum(cell(kktpSheet, "K3"));
    const rawMax = parseNum(cell(kktpSheet, "L3"));
    if (rawMin !== null && rawMin >= 40 && rawMin <= 95) {
      globalKktpMin = Math.round(rawMin);
    }
    if (rawMax !== null && rawMax > globalKktpMin && rawMax <= 100) {
      globalKktpMax = Math.round(rawMax);
    }
  }

  // 1. Sekolah ID
  const sekolahSheet = sheets.get("Sekolah ID");
  let schoolUpdated = false;
  let schoolName = "SD Negeri 1 Nusantara";
  let activeSemester: SemesterType = "Ganjil";
  let academicYear = "2025-2026";
  let activeClassName = "1 (satu)";
  let activeHomeroomTeacherId: number | null = null;
  let teachersImported = 0;

  if (sekolahSheet) {
    schoolName = cell(sekolahSheet, "F4") || schoolName;
    const npsn = cell(sekolahSheet, "F5") || "20516848";
    const street = cell(sekolahSheet, "F7");
    const rt = cell(sekolahSheet, "F8");
    const rw = cell(sekolahSheet, "F9");
    const dusun = cell(sekolahSheet, "F10");
    const village = cell(sekolahSheet, "F11");
    const district = cell(sekolahSheet, "F12");
    const regency = cell(sekolahSheet, "F13");
    const province = cell(sekolahSheet, "F14");
    const address =
      cell(sekolahSheet, "F6") ||
      [street, village, district, regency].filter(Boolean).join(", ") ||
      "Alamat Sekolah";
    const principalName = cell(sekolahSheet, "F15") || "Kepala Sekolah";
    const principalNip = cell(sekolahSheet, "F16");
    const phase = cell(sekolahSheet, "F17") || "A";
    activeClassName = cell(sekolahSheet, "F18") || activeClassName;
    const rawSem = cell(sekolahSheet, "F19").toLowerCase();
    activeSemester = rawSem.includes("genap") || rawSem.includes("2") ? "Genap" : "Ganjil";
    const reportDate = cell(sekolahSheet, "F20");
    academicYear = cell(sekolahSheet, "F21") || academicYear;
    const homeroomTeacherName = cell(sekolahSheet, "F23");
    const homeroomTeacherNip = cell(sekolahSheet, "F24");
    const website = cell(sekolahSheet, "F25");
    const email = cell(sekolahSheet, "F26");

    const existingSchool = await prisma.schoolSettings.findFirst({
      orderBy: { id: "asc" },
      select: { id: true },
    });
    const payload = {
      schoolName,
      npsn,
      address,
      street,
      rt,
      rw,
      dusun,
      village,
      district,
      regency,
      province,
      postalCode: "",
      website,
      email,
      phase,
      className: activeClassName,
      homeroomTeacherName,
      homeroomTeacherNip,
      reportPlace: district || regency || "",
      reportDate,
      principalName,
      principalNip,
      academicYear,
      activeSemester,
      updatedAt: new Date(),
    };

    if (existingSchool) {
      await prisma.schoolSettings.update({
        where: { id: existingSchool.id },
        data: payload,
      });
    } else {
      await prisma.schoolSettings.create({ data: payload });
    }
    schoolUpdated = true;

    if (homeroomTeacherName) {
      const nip = homeroomTeacherNip || `WL-${npsn}`;
      const teacherRow = await prisma.teacher.upsert({
        where: { nip },
        update: {
          name: homeroomTeacherName,
          homeroomClass: activeClassName,
        },
        create: {
          nip,
          name: homeroomTeacherName,
          subject: "Guru Kelas",
          homeroomClass: activeClassName,
          phone: "",
          email: "",
        },
        select: { id: true },
      });
      activeHomeroomTeacherId = teacherRow.id;
      teachersImported++;
    }
  }

  // 2. Mapel & subject sheets -> upsert dynamically from workbook
  const mapelSheet = sheets.get("Mapel");
  const existingSubjects = await prisma.subject.findMany();
  const existingByCode = new Map(existingSubjects.map((s) => [s.code, s]));
  let subjectsUpdated = 0;

  for (const spec of WORKBOOK_SUBJECT_LAYOUT) {
    const existing = existingByCode.get(spec.code);
    const scoreSheet = sheets.get(spec.sheetName);
    const mapelName = mapelSheet ? cell(mapelSheet, spec.nameCell) : "";
    const sheetTitle = scoreSheet ? cell(scoreSheet, "A2") : "";
    const resolvedName =
      mapelName || existing?.name || sheetTitle || spec.fallbackName;

    const mapelShort =
      mapelSheet && spec.shortCell ? cell(mapelSheet, spec.shortCell) : "";
    const resolvedShort =
      mapelShort ||
      existing?.shortName ||
      resolvedName.slice(0, 20) ||
      spec.fallbackShortName;

    const isMulokSlot = /^MULOK[2-5]$/.test(spec.code);
    const isGenericMulok = /^mulok\s*[2-5]$/i.test(resolvedName);
    const resolvedActive = isMulokSlot
      ? !isGenericMulok
      : existing
        ? existing.isActive
        : spec.defaultActive;

    const shouldUpsert = Boolean(mapelName || scoreSheet || !existing);
    if (!shouldUpsert) continue;

    await prisma.subject.upsert({
      where: { code: spec.code },
      update: {
        name: resolvedName,
        shortName: resolvedShort,
        isActive: resolvedActive,
        defaultKktpMin: existing?.defaultKktpMin ?? globalKktpMin,
        defaultKktpMax: existing?.defaultKktpMax ?? globalKktpMax,
      },
      create: {
        code: spec.code,
        name: resolvedName,
        shortName: resolvedShort,
        category: spec.category,
        subGroup: spec.subGroup,
        sortOrder: spec.sortOrder,
        isActive: resolvedActive,
        defaultKktpMin: globalKktpMin,
        defaultKktpMax: globalKktpMax,
      },
    });
    subjectsUpdated++;
  }

  // Sync custom extracurricular names listed on Mapel sheet (C24..C31) into bank if missing
  if (mapelSheet) {
    for (let row = 24; row <= 31; row++) {
      const ekskulName = cell(mapelSheet, `C${row}`);
      if (!ekskulName || /^pilihan\s*\d+$/i.test(ekskulName)) continue;
      const existingBank = await prisma.extracurricularBank.findFirst({
        where: { name: ekskulName },
        select: { id: true },
      });
      if (!existingBank) {
        await prisma.extracurricularBank.create({
          data: {
            name: ekskulName,
            predicate: "A",
            description: `Sangat baik dan aktif mengikuti kegiatan ${ekskulName}.`,
            isDefault: row === 24,
          },
        });
      }
    }
  }

  // 4. PENCARI -> Learning Objectives (TP1-TP10)
  const pencariSheet = sheets.get("PENCARI");
  let learningObjectivesImported = 0;
  if (pencariSheet) {
    const blocks: {
      subjectCode: string;
      religion: string;
      codeCol: string;
      tpStartCol: string;
      startRow: number;
      endRow: number;
    }[] = [
      { subjectCode: "PP", religion: "", codeCol: "AD", tpStartCol: "AE", startRow: 4, endRow: 15 },
      { subjectCode: "BIN", religion: "", codeCol: "AD", tpStartCol: "AE", startRow: 21, endRow: 32 },
      { subjectCode: "MAT", religion: "", codeCol: "AD", tpStartCol: "AE", startRow: 38, endRow: 49 },
      { subjectCode: "IPAS", religion: "", codeCol: "AD", tpStartCol: "AE", startRow: 55, endRow: 66 },
      { subjectCode: "PJOK", religion: "", codeCol: "AD", tpStartCol: "AE", startRow: 72, endRow: 83 },
      { subjectCode: "BING", religion: "", codeCol: "AD", tpStartCol: "AE", startRow: 89, endRow: 100 },
      { subjectCode: "KKA", religion: "", codeCol: "AD", tpStartCol: "AE", startRow: 106, endRow: 117 },
      { subjectCode: "BJW", religion: "", codeCol: "AD", tpStartCol: "AE", startRow: 123, endRow: 134 },
      { subjectCode: "MULOK2", religion: "", codeCol: "AD", tpStartCol: "AE", startRow: 140, endRow: 151 },
      { subjectCode: "MULOK3", religion: "", codeCol: "AD", tpStartCol: "AE", startRow: 157, endRow: 168 },
      { subjectCode: "MULOK4", religion: "", codeCol: "AD", tpStartCol: "AE", startRow: 174, endRow: 185 },
      { subjectCode: "MULOK5", religion: "", codeCol: "AD", tpStartCol: "AE", startRow: 191, endRow: 202 },
      { subjectCode: "AGM", religion: "Islam", codeCol: "AR", tpStartCol: "AS", startRow: 4, endRow: 15 },
      { subjectCode: "AGM", religion: "Kristen", codeCol: "AR", tpStartCol: "AS", startRow: 21, endRow: 32 },
      { subjectCode: "AGM", religion: "Katolik", codeCol: "AR", tpStartCol: "AS", startRow: 38, endRow: 49 },
      { subjectCode: "AGM", religion: "Hindu", codeCol: "AR", tpStartCol: "AS", startRow: 55, endRow: 66 },
      { subjectCode: "AGM", religion: "Buddha", codeCol: "AR", tpStartCol: "AS", startRow: 72, endRow: 83 },
      { subjectCode: "SMUSIK", religion: "", codeCol: "BF", tpStartCol: "BG", startRow: 4, endRow: 15 },
      { subjectCode: "STARI", religion: "", codeCol: "BF", tpStartCol: "BG", startRow: 21, endRow: 32 },
      { subjectCode: "SRUPA", religion: "", codeCol: "BF", tpStartCol: "BG", startRow: 38, endRow: 49 },
    ];

    const tpBatch: Prisma.LearningObjectiveCreateManyInput[] = [];

    for (const block of blocks) {
      const tpStartIdx = colLettersToIndex(block.tpStartCol);
      for (let r = block.startRow; r <= block.endRow; r++) {
        const codeStr = cell(pencariSheet, `${block.codeCol}${r}`);
        if (!codeStr || codeStr.length < 2) continue;
        const gradeLevel = Number(codeStr[0]);
        const semDigit = Number(codeStr[1]);
        if (!Number.isInteger(gradeLevel) || gradeLevel < 1 || gradeLevel > 6) continue;
        const sem: SemesterType = semDigit === 2 ? "Genap" : "Ganjil";

        for (let tp = 1; tp <= 10; tp++) {
          const colLetter = indexToColLetters(tpStartIdx + tp - 1);
          const desc = cell(pencariSheet, `${colLetter}${r}`);
          if (desc && desc !== "0") {
            tpBatch.push({
              subjectCode: block.subjectCode,
              gradeLevel,
              semester: sem,
              religion: block.religion,
              tpNumber: tp,
              description: desc,
            });
          }
        }
      }
    }

    if (tpBatch.length > 0) {
      await prisma.learningObjective.deleteMany();
      for (let i = 0; i < tpBatch.length; i += 200) {
        await prisma.learningObjective.createMany({
          data: tpBatch.slice(i, i + 200),
        });
      }
      learningObjectivesImported = tpBatch.length;
    }
  }

  // 5. SISWA -> Students (ordered row 8..57 corresponding to student index 1..50)
  const siswaSheet = sheets.get("SISWA");
  const rowStudentMap = new Map<
    number,
    { id: number; name: string; nickname: string; religion: string; className: string }
  >();
  let studentsImported = 0;

  if (siswaSheet) {
    for (let r = 8; r <= 57; r++) {
      const fullName = cell(siswaSheet, `B${r}`);
      if (!fullName) continue;
      const nickname = cell(siswaSheet, `C${r}`) || fullName.split(/\s+/)[0];
      const rawNis = cell(siswaSheet, `D${r}`);
      const nisn = cell(siswaSheet, `F${r}`);
      const nis = rawNis || nisn || `STD-${r - 7}`;
      const rawGender = cell(siswaSheet, `E${r}`).toLowerCase();
      const gender = rawGender.startsWith("p") ? "P" : "L";
      const religion = normalizeReligion(cell(siswaSheet, `G${r}`));
      const birthPlace = cell(siswaSheet, `H${r}`);
      const birthDate = cell(siswaSheet, `I${r}`);
      const address = cell(siswaSheet, `K${r}`);
      const rt = cell(siswaSheet, `L${r}`);
      const rw = cell(siswaSheet, `M${r}`);
      const village = cell(siswaSheet, `N${r}`);
      const district = cell(siswaSheet, `O${r}`);
      const postalCode = cell(siswaSheet, `P${r}`);
      const fatherName = cell(siswaSheet, `R${r}`);
      const motherName = cell(siswaSheet, `S${r}`);
      const fatherJob = cell(siswaSheet, `T${r}`);
      const motherJob = cell(siswaSheet, `U${r}`);
      const parentAddress = cell(siswaSheet, `V${r}`);
      const parentVillage = cell(siswaSheet, `W${r}`);
      const parentDistrict = cell(siswaSheet, `X${r}`);
      const parentRegency = cell(siswaSheet, `Y${r}`);
      const parentProvince = cell(siswaSheet, `Z${r}`);
      const guardianName = cell(siswaSheet, `AA${r}`);
      const guardianJob = cell(siswaSheet, `AB${r}`);
      const guardianAddress = cell(siswaSheet, `AC${r}`);
      const phone = cell(siswaSheet, `AD${r}`);

      const studentPayload = {
        nis,
        nisn,
        name: fullName,
        nickname,
        gender,
        religion,
        birthPlace,
        birthDate,
        className: activeClassName,
        academicYear,
        homeroomTeacherId: activeHomeroomTeacherId,
        address,
        rt,
        rw,
        village,
        district,
        postalCode,
        parentName: fatherName || motherName || guardianName || "",
        fatherName,
        motherName,
        fatherJob,
        motherJob,
        parentAddress,
        parentVillage,
        parentDistrict,
        parentRegency,
        parentProvince,
        guardianName,
        guardianJob,
        guardianAddress,
        phone,
      };

      const studentRow = await prisma.student.upsert({
        where: { nis },
        update: studentPayload,
        create: studentPayload,
        select: { id: true },
      });

      rowStudentMap.set(r - 7, {
        id: studentRow.id,
        name: fullName,
        nickname,
        religion,
        className: activeClassName,
      });
      studentsImported++;
    }
  }

  const [allSubjects, allTpRows] = await Promise.all([
    prisma.subject.findMany(),
    prisma.learningObjective.findMany(),
  ]);
  const subjectByCode = new Map(allSubjects.map((s) => [s.code, s]));

  // 6. Subject score sheets (AGM, PP, BIN, MAT, ...)
  let tpGradesImported = 0;
  let subjectGradesSynced = 0;

  for (const { sheetName, code } of WORKBOOK_SUBJECT_LAYOUT) {
    const sh = sheets.get(sheetName);
    if (!sh) continue;
    const subj = subjectByCode.get(code);
    const subjectName = subj?.name || code;
    const category = (subj?.category || "Wajib") as SubjectCategoryType;

    for (let idx = 1; idx <= 50; idx++) {
      const studentInfo = rowStudentMap.get(idx);
      if (!studentInfo) continue;

      const r = idx + 4;
      const tpEntries: {
        tpNumber: number;
        dailyScore: number;
        finalExamScore: number;
        tpFinalScore: number;
      }[] = [];

      for (let tp = 1; tp <= 10; tp++) {
        const dailyCol = indexToColLetters(colLettersToIndex("D") + tp - 1);
        const examCol = indexToColLetters(colLettersToIndex("N") + tp - 1);
        const dVal = parseNum(cell(sh, `${dailyCol}${r}`));
        const eVal = parseNum(cell(sh, `${examCol}${r}`));
        if (dVal !== null || eVal !== null) {
          const daily = dVal ?? 0;
          const exam = eVal ?? 0;
          tpEntries.push({
            tpNumber: tp,
            dailyScore: daily,
            finalExamScore: exam,
            tpFinalScore: computeTpScore(daily, exam),
          });
        }
      }

      if (tpEntries.length === 0) continue;

      await prisma.tpGrade.deleteMany({
        where: {
          studentId: studentInfo.id,
          subjectCode: code,
          semester: activeSemester,
          academicYear,
        },
      });

      await prisma.tpGrade.createMany({
        data: tpEntries.map((item) => ({
          studentId: studentInfo.id,
          subjectCode: code,
          semester: activeSemester,
          academicYear,
          tpNumber: item.tpNumber,
          dailyScore: item.dailyScore,
          finalExamScore: item.finalExamScore,
          tpFinalScore: item.tpFinalScore,
        })),
      });
      tpGradesImported += tpEntries.length;

      await prisma.studentKktp.deleteMany({
        where: {
          studentId: studentInfo.id,
          subjectCode: code,
          semester: activeSemester,
          academicYear,
        },
      });
      await prisma.studentKktp.create({
        data: {
          studentId: studentInfo.id,
          subjectCode: code,
          semester: activeSemester,
          academicYear,
          kktpMin: globalKktpMin,
          kktpMax: globalKktpMax,
        },
      });

      const gradeLevel = parseGradeLevel(studentInfo.className);
      const relFilter = code === "AGM" ? studentInfo.religion : "";
      const matchingTps = allTpRows.filter(
        (t) =>
          t.subjectCode === code &&
          t.gradeLevel === gradeLevel &&
          t.semester === activeSemester &&
          t.religion === relFilter
      );

      const excelDesc = cell(sh, `AO${r}`);
      const autoDesc = buildCompetencyDescription({
        studentCallName: getDisplayCallName(
          studentInfo.name,
          studentInfo.nickname
        ),
        kktpMin: globalKktpMin,
        kktpMax: globalKktpMax,
        items: tpEntries.map((entry) => {
          const foundTp = matchingTps.find((t) => t.tpNumber === entry.tpNumber);
          return {
            tpNumber: entry.tpNumber,
            tpFinalScore: entry.tpFinalScore,
            description:
              foundTp?.description || `tujuan pembelajaran ${entry.tpNumber}`,
          };
        }),
      });

      const notes =
        excelDesc && !excelDesc.includes("#") ? excelDesc : autoDesc;
      const avgDaily = Math.round(
        tpEntries.reduce((s, e) => s + e.dailyScore, 0) / tpEntries.length
      );
      const avgExam = Math.round(
        tpEntries.reduce((s, e) => s + e.finalExamScore, 0) / tpEntries.length
      );
      const finalScore = Math.round(
        tpEntries.reduce((s, e) => s + e.tpFinalScore, 0) / tpEntries.length
      );
      const predicate = scoreToPredicate(finalScore);

      const existingGrade = await prisma.grade.findFirst({
        where: {
          studentId: studentInfo.id,
          subjectCode: code,
          semester: activeSemester,
          academicYear,
        },
        select: { id: true },
      });

      if (existingGrade) {
        await prisma.grade.update({
          where: { id: existingGrade.id },
          data: {
            subject: subjectName,
            category,
            taskScore: avgDaily,
            midtermScore: avgDaily,
            finalExamScore: avgExam,
            finalScore,
            predicate,
            kktpMin: globalKktpMin,
            kktpMax: globalKktpMax,
            notes,
            updatedAt: new Date(),
          },
        });
      } else {
        await prisma.grade.create({
          data: {
            studentId: studentInfo.id,
            teacherId: activeHomeroomTeacherId,
            subjectCode: code,
            subject: subjectName,
            category,
            semester: activeSemester,
            academicYear,
            taskScore: avgDaily,
            midtermScore: avgDaily,
            finalExamScore: avgExam,
            finalScore,
            predicate,
            kktpMin: globalKktpMin,
            kktpMax: globalKktpMax,
            notes,
          },
        });
      }
      subjectGradesSynced++;
    }
  }

  // 7. Program Kokurikuler
  const kokoSheet = sheets.get("Program Kokurikuler");
  let kokurikulerProgramsImported = 0;
  if (kokoSheet) {
    const programRows = [3, 8, 13, 18, 23];
    const parsedPrograms: Prisma.KokurikulerProgramCreateManyInput[] = [];
    for (let i = 0; i < programRows.length; i++) {
      const r = programRows[i];
      const dataRow = r + 1;
      const dimension = cell(kokoSheet, `C${dataRow}`);
      const programType = cell(kokoSheet, `F${dataRow}`);
      const theme = cell(kokoSheet, `I${dataRow}`);
      const aspect = cell(kokoSheet, `L${dataRow}`);
      const criteriaVeryGood = cell(kokoSheet, `Q${dataRow}`);
      const criteriaGood = cell(kokoSheet, `V${dataRow}`);
      const criteriaFair = cell(kokoSheet, `AA${dataRow}`);
      const criteriaPoor = cell(kokoSheet, `AF${dataRow}`);

      if (dimension || aspect || theme) {
        parsedPrograms.push({
          dimension: dimension || `Dimensi ${i + 1}`,
          programType,
          theme,
          aspect,
          criteriaVeryGood,
          criteriaGood,
          criteriaFair,
          criteriaPoor,
          sortOrder: i + 1,
        });
      }
    }

    if (parsedPrograms.length > 0) {
      await prisma.kokurikulerProgram.deleteMany();
      await prisma.kokurikulerProgram.createMany({ data: parsedPrograms });
      kokurikulerProgramsImported = parsedPrograms.length;
    }
  }

  // 8. ABS&EKSKUL_1.4 & EKSPOR
  const absSheet = sheets.get("ABS&EKSKUL_1.4");
  const eksporSheet = sheets.get("EKSPOR");
  let studentExtracurricularsImported = 0;
  let attendanceImported = 0;

  if (absSheet) {
    const slotPairs: [string, string, string][] = [
      ["D", "E", "AM"],
      ["F", "G", "AN"],
      ["H", "I", "AO"],
      ["J", "K", "AP"],
      ["L", "M", "AQ"],
      ["N", "O", "AR"],
      ["P", "Q", "AS"],
      ["R", "S", "AT"],
    ];

    for (let idx = 1; idx <= 50; idx++) {
      const studentInfo = rowStudentMap.get(idx);
      if (!studentInfo) continue;

      const r = idx + 8;
      const ekskulItems: Prisma.StudentExtracurricularCreateManyInput[] = [];

      for (let slot = 0; slot < slotPairs.length; slot++) {
        const [nameCol, predCol, descCol] = slotPairs[slot];
        const ekskulName = cell(absSheet, `${nameCol}${r}`);
        const pred = cell(absSheet, `${predCol}${r}`);
        if (!ekskulName || !pred) continue;

        const desc =
          cell(absSheet, `${descCol}${r}`) ||
          `Ananda ${studentInfo.nickname} menunjukkan capaian ${
            pred === "A" ? "sangat baik" : pred === "B" ? "baik" : "cukup baik"
          } dalam kegiatan ${ekskulName}.`;

        ekskulItems.push({
          studentId: studentInfo.id,
          semester: activeSemester,
          academicYear,
          slotOrder: slot + 1,
          name: ekskulName,
          predicate: ["A", "B", "C"].includes(pred.toUpperCase())
            ? pred.toUpperCase()
            : "B",
          description: desc,
        });
      }

      if (ekskulItems.length > 0) {
        await prisma.studentExtracurricular.deleteMany({
          where: {
            studentId: studentInfo.id,
            semester: activeSemester,
            academicYear,
          },
        });
        await prisma.studentExtracurricular.createMany({ data: ekskulItems });
        studentExtracurricularsImported += ekskulItems.length;
      }

      const sickDays = Math.max(0, Math.round(parseNum(cell(absSheet, `T${r}`)) ?? 0));
      const permitDays = Math.max(0, Math.round(parseNum(cell(absSheet, `U${r}`)) ?? 0));
      const absentDays = Math.max(0, Math.round(parseNum(cell(absSheet, `V${r}`)) ?? 0));

      const eksporRow = idx + 1;
      const homeroomNotes = eksporSheet ? cell(eksporSheet, `DC${eksporRow}`) : "";
      const promotionRaw = eksporSheet ? cell(eksporSheet, `DD${eksporRow}`) : "";
      const promotionStatus =
        promotionRaw.toLowerCase().includes("tinggal")
          ? "Tinggal"
          : promotionRaw.toLowerCase().includes("naik")
            ? "Naik"
            : "";

      const existingAtt = await prisma.attendanceSummary.findFirst({
        where: {
          studentId: studentInfo.id,
          semester: activeSemester,
          academicYear,
        },
        select: { id: true },
      });

      const attPayload = {
        sickDays,
        permitDays,
        absentDays,
        homeroomNotes,
        extracurricular: ekskulItems.map((e) => `${e.name} (${e.predicate})`).join(", "),
        promotionStatus,
        updatedAt: new Date(),
      };

      if (existingAtt) {
        await prisma.attendanceSummary.update({
          where: { id: existingAtt.id },
          data: attPayload,
        });
      } else {
        await prisma.attendanceSummary.create({
          data: {
            studentId: studentInfo.id,
            semester: activeSemester,
            academicYear,
            ...attPayload,
            parentResponse: "",
            promotionTargetClass: "",
          },
        });
      }
      attendanceImported++;
    }
  }

  if (studentsImported === 0) {
    warnings.push("Tidak ada baris siswa yang ditemukan pada sheet SISWA.");
  }

  return {
    fileType: "aplikasi_v14",
    schoolUpdated,
    schoolName,
    studentsImported,
    teachersImported,
    subjectsUpdated,
    learningObjectivesImported,
    tpGradesImported,
    subjectGradesSynced,
    kokurikulerProgramsImported,
    extracurricularBankImported: 0,
    studentExtracurricularsImported,
    attendanceImported,
    warnings,
  };
}
