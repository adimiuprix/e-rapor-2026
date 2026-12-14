import type { jsPDF } from "jspdf";
import type { RowInput } from "jspdf-autotable";
import { formatSemesterLabel } from "@/lib/raport-engine.ts";
import type { GradeDTO, StudentReportDTO, SubjectDTO } from "@/types/raport";

export type PrintFormatTab = "identitas" | "semester1" | "semester2";

interface JsPdfWithAutoTable extends jsPDF {
  lastAutoTable?: {
    finalY?: number;
  };
}

function findGradeForSubject(
  grades: GradeDTO[],
  subject: SubjectDTO
): GradeDTO | undefined {
  return grades.find(
    (g) =>
      (g.subjectCode && g.subjectCode === subject.code) ||
      g.subject.toLowerCase() === subject.name.toLowerCase()
  );
}

function sanitizeFileSegment(value: string): string {
  return (
    value
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "Murid"
  );
}

function getLastY(doc: JsPdfWithAutoTable, fallback: number): number {
  return doc.lastAutoTable?.finalY ?? fallback;
}

function ensurePageSpace(
  doc: JsPdfWithAutoTable,
  currentY: number,
  neededHeight: number,
  marginTop = 14
): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (currentY + neededHeight > pageHeight - 14) {
    doc.addPage();
    return marginTop;
  }
  return currentY;
}

function buildGeneratedDate(custom?: string): string {
  if (custom && custom.trim().length > 0) return custom;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

function renderIdentitasPdf(
  doc: JsPdfWithAutoTable,
  autoTable: (d: JsPdfWithAutoTable, opts: Record<string, unknown>) => void,
  report: StudentReportDTO,
  signatureLocation: string
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;

  // PAGE 1: Cover
  doc.setDrawColor(38, 38, 38);
  doc.setTextColor(23, 23, 23);

  // Crest circle emblem
  doc.setLineWidth(0.6);
  doc.circle(pageWidth / 2, 42, 10, "S");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("SD", pageWidth / 2, 43.5, { align: "center" });

  doc.setFontSize(20);
  doc.text("RAPOR", pageWidth / 2, 70, { align: "center" });
  doc.setFontSize(14);
  doc.text("PESERTA DIDIK", pageWidth / 2, 79, { align: "center" });
  doc.text("SEKOLAH DASAR (SD)", pageWidth / 2, 87, { align: "center" });

  const boxWidth = 116;
  const boxX = (pageWidth - boxWidth) / 2;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(82, 82, 82);
  doc.text("NAMA PESERTA DIDIK:", pageWidth / 2, 126, { align: "center" });

  doc.setLineWidth(0.5);
  doc.setTextColor(23, 23, 23);
  doc.rect(boxX, 130, boxWidth, 14, "S");
  doc.setFontSize(12);
  doc.text(report.student.name || "-", pageWidth / 2, 139, {
    align: "center",
    maxWidth: boxWidth - 8,
  });

  doc.setFontSize(9);
  doc.setTextColor(82, 82, 82);
  doc.text("NISN:", pageWidth / 2, 160, { align: "center" });

  doc.setTextColor(23, 23, 23);
  doc.rect(boxX, 164, boxWidth, 12, "S");
  doc.setFontSize(12);
  doc.text(
    report.student.nisn || report.student.nis || "-",
    pageWidth / 2,
    172,
    { align: "center" }
  );

  doc.setFontSize(11);
  doc.text("KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH", pageWidth / 2, pageHeight - 36, {
    align: "center",
  });
  doc.text("REPUBLIK INDONESIA", pageWidth / 2, pageHeight - 29, {
    align: "center",
  });

  // PAGE 2: Identitas Sekolah & Peserta Didik
  doc.addPage();
  let y = 16;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("RAPOR PESERTA DIDIK SEKOLAH DASAR (SD)", pageWidth / 2, y, {
    align: "center",
  });
  y += 3;
  doc.setLineWidth(0.5);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 5;

  const schoolRows: RowInput[] = [
    ["Nama Sekolah", ":", report.school.schoolName || "—"],
    ["NPSN", ":", report.school.npsn || "—"],
    ["Alamat Sekolah", ":", report.school.address || "—"],
    ["Kode Pos", ":", report.school.postalCode || "—"],
    ["Desa / Kelurahan", ":", report.school.village || "—"],
    ["Kecamatan", ":", report.school.district || "—"],
    ["Kabupaten / Kota", ":", report.school.regency || "—"],
    ["Provinsi", ":", report.school.province || "—"],
    ["Website", ":", report.school.website || "—"],
    ["e-mail", ":", report.school.email || "—"],
  ];

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: "plain",
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      cellPadding: { top: 1.2, right: 2, bottom: 1.2, left: 1 },
      textColor: [23, 23, 23],
    },
    columnStyles: {
      0: { cellWidth: 46, textColor: [82, 82, 82] },
      1: { cellWidth: 5 },
      2: { cellWidth: pageWidth - marginX * 2 - 51, fontStyle: "bold" },
    },
    body: schoolRows,
  });

  y = getLastY(doc, y) + 7;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("IDENTITAS PESERTA DIDIK", pageWidth / 2, y, { align: "center" });
  y += 4;

  const birthTtl = [report.student.birthPlace, report.student.birthDate]
    .filter(Boolean)
    .join(", ");
  const studentAddressFull = [
    report.student.address,
    report.student.rt ? `RT ${report.student.rt}` : "",
    report.student.rw ? `RW ${report.student.rw}` : "",
    report.student.village,
    report.student.district,
    report.student.postalCode ? `Kode Pos ${report.student.postalCode}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const studentRowsRaw: Array<[string, string, string]> = [
    ["1.", "Nama Peserta Didik", report.student.name],
    [
      "2.",
      "NISN / NIS",
      `${report.student.nisn || "—"} / ${report.student.nis}`,
    ],
    ["3.", "Tempat, Tanggal Lahir", birthTtl || "—"],
    [
      "4.",
      "Jenis Kelamin",
      report.student.gender === "P" ? "Perempuan" : "Laki-laki",
    ],
    ["5.", "Agama", report.student.religion || "Islam"],
    ["6.", "Alamat Peserta Didik", studentAddressFull || "—"],
    ["7.", "Nama Orang Tua", ""],
    ["", "a. Ayah", report.student.fatherName || "—"],
    ["", "b. Ibu", report.student.motherName || "—"],
    ["8.", "Pekerjaan Orang Tua", ""],
    ["", "a. Ayah", report.student.fatherJob || "—"],
    ["", "b. Ibu", report.student.motherJob || "—"],
    ["9.", "Alamat Orang Tua", ""],
    ["", "a. Jalan", report.student.parentAddress || "—"],
    ["", "b. Desa / Kelurahan", report.student.parentVillage || "—"],
    ["", "c. Kecamatan", report.student.parentDistrict || "—"],
    ["", "d. Kabupaten / Kota", report.student.parentRegency || "—"],
    ["", "e. Provinsi", report.student.parentProvince || "—"],
    ["10.", "Wali Peserta Didik", ""],
    ["", "a. Nama", report.student.guardianName || "—"],
    ["", "b. Pekerjaan", report.student.guardianJob || "—"],
    ["", "c. Alamat", report.student.guardianAddress || "—"],
  ];

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: "plain",
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      cellPadding: { top: 1, right: 2, bottom: 1, left: 1 },
      textColor: [23, 23, 23],
    },
    columnStyles: {
      0: { cellWidth: 9, textColor: [82, 82, 82] },
      1: { cellWidth: 42, textColor: [64, 64, 64] },
      2: { cellWidth: 5 },
      3: { cellWidth: pageWidth - marginX * 2 - 56, fontStyle: "bold" },
    },
    body: studentRowsRaw.map(([no, label, val]) => [
      no,
      label,
      val !== "" ? ":" : "",
      val,
    ]),
  });

  y = getLastY(doc, y) + 10;
  y = ensurePageSpace(doc, y, 36);

  const sigX = pageWidth - marginX - 64;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(signatureLocation, sigX, y);
  y += 4.5;
  doc.setFont("helvetica", "bold");
  doc.text("Kepala Sekolah,", sigX, y);
  y += 18;
  doc.text(report.school.principalName || "........................", sigX, y);
  if (report.school.principalNip) {
    y += 4;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(`NIP. ${report.school.principalNip}`, sigX, y);
  }
}

function renderSemesterPdf(
  doc: JsPdfWithAutoTable,
  autoTable: (d: JsPdfWithAutoTable, opts: Record<string, unknown>) => void,
  report: StudentReportDTO,
  format: "semester1" | "semester2",
  signatureLocation: string
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  let y = 15;
  doc.setTextColor(23, 23, 23);
  doc.setDrawColor(38, 38, 38);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("LAPORAN HASIL BELAJAR (RAPOR)", pageWidth / 2, y, {
    align: "center",
  });
  y += 3;
  doc.setLineWidth(0.6);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 4;

  const displaySemester = formatSemesterLabel(
    format === "semester2" ? "Genap" : "Ganjil"
  );

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: "plain",
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      cellPadding: { top: 0.9, right: 1.5, bottom: 0.9, left: 0.5 },
      textColor: [23, 23, 23],
      valign: "top",
    },
    columnStyles: {
      0: { cellWidth: 31, textColor: [82, 82, 82] },
      1: { cellWidth: 3 },
      2: { cellWidth: 66, fontStyle: "bold" },
      3: { cellWidth: 26, textColor: [82, 82, 82] },
      4: { cellWidth: 3 },
      5: { cellWidth: contentWidth - 129, fontStyle: "bold" },
    },
    body: [
      [
        "Nama Peserta Didik",
        ":",
        report.student.name || "-",
        "Kelas",
        ":",
        report.student.className || "-",
      ],
      [
        "NISN / NIS",
        ":",
        `${report.student.nisn || "—"} / ${report.student.nis}`,
        "Fase",
        ":",
        report.school.phase || "-",
      ],
      [
        "Sekolah",
        ":",
        report.school.schoolName || "-",
        "Semester",
        ":",
        displaySemester,
      ],
      [
        "Alamat",
        ":",
        report.school.address || "-",
        "Tahun Pelajaran",
        ":",
        report.academicYear || "-",
      ],
    ],
  });

  y = getLastY(doc, y) + 4;

  // Group subjects identically to UI
  const active = report.subjects.filter((s) => s.isActive);
  const wajibMain = active.filter(
    (s) => s.category === "Wajib" && s.subGroup !== "Seni (Pilihan)"
  );
  const seniList = active.filter(
    (s) => s.category === "Wajib" && s.subGroup === "Seni (Pilihan)"
  );
  const pilihan = active.filter((s) => s.category === "Pilihan");
  const mulok = active.filter((s) => s.category === "Muatan Lokal");

  const matchedIds = new Set<number>();
  for (const s of active) {
    const g = findGradeForSubject(report.grades, s);
    if (g) matchedIds.add(g.id);
  }
  const extraManualGrades = report.grades.filter((g) => !matchedIds.has(g.id));

  const gradeRows: RowInput[] = [];

  wajibMain.forEach((subj, idx) => {
    const grade = findGradeForSubject(report.grades, subj);
    gradeRows.push([
      `${idx + 1}.`,
      subj.name,
      grade ? String(grade.finalScore) : "",
      grade?.notes || "",
    ]);
  });

  if (seniList.length > 0) {
    gradeRows.push([
      `${wajibMain.length + 1}.`,
      {
        content: "Seni (Pilihan)",
        colSpan: 3,
        styles: { fontStyle: "bold" },
      },
    ]);
    seniList.forEach((subj) => {
      const grade = findGradeForSubject(report.grades, subj);
      gradeRows.push([
        "",
        `   ${subj.name}`,
        grade ? String(grade.finalScore) : "",
        grade?.notes || "",
      ]);
    });
  }

  if (pilihan.length > 0) {
    gradeRows.push([
      {
        content: "MATA PELAJARAN PILIHAN",
        colSpan: 4,
        styles: {
          fontStyle: "bold",
          fillColor: [245, 245, 245],
        },
      },
    ]);
    pilihan.forEach((subj, idx) => {
      const grade = findGradeForSubject(report.grades, subj);
      gradeRows.push([
        `${idx + 1}.`,
        subj.name,
        grade ? String(grade.finalScore) : "",
        grade?.notes || "",
      ]);
    });
  }

  if (mulok.length > 0) {
    gradeRows.push([
      {
        content: "MUATAN LOKAL",
        colSpan: 4,
        styles: {
          fontStyle: "bold",
          fillColor: [245, 245, 245],
        },
      },
    ]);
    mulok.forEach((subj, idx) => {
      const grade = findGradeForSubject(report.grades, subj);
      gradeRows.push([
        `${idx + 1}.`,
        subj.name,
        grade ? String(grade.finalScore) : "",
        grade?.notes || "",
      ]);
    });
  }

  extraManualGrades.forEach((g, idx) => {
    gradeRows.push([
      `+${idx + 1}`,
      g.subject,
      String(g.finalScore),
      g.notes || "",
    ]);
  });

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 8.2,
      cellPadding: 2,
      lineColor: [38, 38, 38],
      lineWidth: 0.25,
      textColor: [23, 23, 23],
      valign: "top",
    },
    headStyles: {
      fillColor: [245, 245, 245],
      textColor: [23, 23, 23],
      fontStyle: "bold",
      halign: "center",
    },
    columnStyles: {
      0: { cellWidth: 10, halign: "center" },
      1: { cellWidth: 46, fontStyle: "bold" },
      2: { cellWidth: 18, halign: "center", fontStyle: "bold" },
      3: { cellWidth: contentWidth - 74 },
    },
    head: [["No", "Muatan Pelajaran", "Nilai Akhir", "Capaian Kompetensi"]],
    body: gradeRows,
  });

  y = getLastY(doc, y) + 5;

  // Kokurikuler box
  const kokurikulerTexts =
    report.kokurikuler.length > 0
      ? report.kokurikuler.map((k) => k.narrative)
      : ["Belum ada catatan capaian kokurikuler untuk semester ini."];
  const kokurikulerJoined = kokurikulerTexts.join("\n");
  const kokurikulerLines = doc.splitTextToSize(
    kokurikulerJoined,
    contentWidth - 6
  ) as string[];
  const kokurikulerBoxHeight = Math.max(12, kokurikulerLines.length * 4 + 5);

  y = ensurePageSpace(doc, y, 8 + kokurikulerBoxHeight);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("KOKURIKULER", marginX, y);
  y += 2;
  doc.setLineWidth(0.25);
  doc.rect(marginX, y, contentWidth, kokurikulerBoxHeight, "S");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.text(kokurikulerLines, marginX + 3, y + 4.5);
  y += kokurikulerBoxHeight + 5;

  // Ekstrakurikuler table
  y = ensurePageSpace(doc, y, 24);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("EKSTRAKURIKULER", marginX, y);
  y += 2;

  const ekstraRows: RowInput[] =
    report.extracurriculars.length === 0
      ? [
          [
            {
              content: report.attendance.extracurricular || "—",
              colSpan: 4,
              styles: { halign: "center", textColor: [115, 115, 115] },
            },
          ],
        ]
      : report.extracurriculars.map((ek, idx) => [
          String(idx + 1),
          ek.name,
          ek.predicate,
          ek.description,
        ]);

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 8.2,
      cellPadding: 2,
      lineColor: [38, 38, 38],
      lineWidth: 0.25,
      textColor: [23, 23, 23],
      valign: "top",
    },
    headStyles: {
      fillColor: [245, 245, 245],
      textColor: [23, 23, 23],
      fontStyle: "bold",
      halign: "center",
    },
    columnStyles: {
      0: { cellWidth: 10, halign: "center" },
      1: { cellWidth: 42, fontStyle: "bold" },
      2: { cellWidth: 18, halign: "center", fontStyle: "bold" },
      3: { cellWidth: contentWidth - 70 },
    },
    head: [["No", "Bidang", "Predikat", "Keterangan"]],
    body: ekstraRows,
  });

  y = getLastY(doc, y) + 5;

  // Semester 2 promotion box
  if (format === "semester2") {
    const promoStatus =
      report.attendance.promotionStatus === "Tinggal"
        ? "Tinggal di kelas"
        : report.attendance.promotionStatus === "Naik"
          ? "Naik ke kelas"
          : "Naik / Tinggal*) kelas";
    const targetClass =
      report.attendance.promotionTargetClass || report.student.className;

    y = ensurePageSpace(doc, y, 24);
    doc.setFillColor(250, 250, 250);
    doc.setLineWidth(0.25);
    doc.rect(marginX, y, contentWidth, 21, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.2);
    doc.text("Keputusan:", marginX + 3, y + 4.5);
    doc.setFont("helvetica", "normal");
    doc.text(
      "Berdasarkan pencapaian seluruh kompetensi, peserta didik dinyatakan:",
      marginX + 3,
      y + 9
    );
    doc.setFont("helvetica", "bold");
    doc.text(`${promoStatus}: ${targetClass}`, marginX + 3, y + 13.5);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7.5);
    doc.text("*) Coret yang tidak perlu", marginX + 3, y + 18);
    y += 26;
  }

  // Ketidakhadiran + Catatan Wali Kelas + Tanggapan Orang Tua
  const homeroomNote =
    report.attendance.homeroomNotes ||
    "Pertahankan prestasimu, tetap semangat, jangan lupa berdoa dan selalu berbakti kepada orang tua.";
  const parentResponse = report.attendance.parentResponse || " ";

  const leftWidth = 72;
  const gap = 5;
  const rightX = marginX + leftWidth + gap;
  const rightWidth = contentWidth - leftWidth - gap;

  const homeroomLines = doc.splitTextToSize(
    homeroomNote,
    rightWidth - 5
  ) as string[];
  const parentLines = doc.splitTextToSize(
    parentResponse,
    rightWidth - 5
  ) as string[];

  const homeroomBoxH = Math.max(12, homeroomLines.length * 4 + 4);
  const parentBoxH = Math.max(12, parentLines.length * 4 + 4);
  const blockNeededH = Math.max(30, 12 + homeroomBoxH + parentBoxH);

  y = ensurePageSpace(doc, y, blockNeededH);
  const sectionTopY = y;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("KETIDAKHADIRAN", marginX, sectionTopY);

  autoTable(doc, {
    startY: sectionTopY + 2,
    margin: { left: marginX, right: pageWidth - marginX - leftWidth },
    tableWidth: leftWidth,
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 8.2,
      cellPadding: 1.8,
      lineColor: [38, 38, 38],
      lineWidth: 0.25,
      textColor: [23, 23, 23],
    },
    columnStyles: {
      0: { cellWidth: 8, halign: "center" },
      1: { cellWidth: 42 },
      2: { cellWidth: 22, halign: "right" },
    },
    body: [
      ["1", "Sakit", `${report.attendance.sickDays} hari`],
      ["2", "Izin", `${report.attendance.permitDays} hari`],
      ["3", "Tanpa Keterangan", `${report.attendance.absentDays} hari`],
    ],
  });

  const leftFinalY = getLastY(doc, sectionTopY + 24);

  let rightY = sectionTopY;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("CATATAN WALI KELAS", rightX, rightY);
  rightY += 2;
  doc.setLineWidth(0.25);
  doc.rect(rightX, rightY, rightWidth, homeroomBoxH, "S");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.text(homeroomLines, rightX + 2.5, rightY + 4.5);
  rightY += homeroomBoxH + 4;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("TANGGAPAN ORANG TUA/WALI MURID", rightX, rightY);
  rightY += 2;
  doc.rect(rightX, rightY, rightWidth, parentBoxH, "S");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  if (parentResponse.trim()) {
    doc.text(parentLines, rightX + 2.5, rightY + 4.5);
  }
  rightY += parentBoxH;

  y = Math.max(leftFinalY, rightY) + 8;

  // Signatures
  y = ensurePageSpace(doc, y, 56);

  const homeroomTeacherDisplay =
    report.school.homeroomTeacherName ||
    report.student.homeroomTeacherName ||
    "........................";
  const parentDisplay =
    report.student.fatherName ||
    report.student.motherName ||
    report.student.parentName ||
    "........................";

  const leftSigX = marginX + 8;
  const rightSigX = pageWidth - marginX - 66;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("Orang Tua,", leftSigX, y + 4.5);

  doc.setFont("helvetica", "normal");
  doc.text(signatureLocation, rightSigX, y);
  doc.setFont("helvetica", "bold");
  doc.text("Wali Kelas,", rightSigX, y + 4.5);

  y += 22;
  doc.text(parentDisplay, leftSigX, y);
  doc.text(homeroomTeacherDisplay, rightSigX, y);
  if (report.school.homeroomTeacherNip) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(`NIP. ${report.school.homeroomTeacherNip}`, rightSigX, y + 4);
  }

  y += 10;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text("Mengetahui,", pageWidth / 2, y, { align: "center" });
  doc.setFont("helvetica", "bold");
  doc.text("Kepala Sekolah", pageWidth / 2, y + 4.5, { align: "center" });

  y += 22;
  doc.text(
    report.school.principalName || "........................",
    pageWidth / 2,
    y,
    { align: "center" }
  );
  if (report.school.principalNip) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(`NIP. ${report.school.principalNip}`, pageWidth / 2, y + 4, {
      align: "center",
    });
  }
}

export async function generateRaportPdf(params: {
  report: StudentReportDTO;
  format: PrintFormatTab;
  generatedDate?: string;
}): Promise<{ blob: Blob; filename: string }> {
  const [{ jsPDF }, autoTableModule] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const autoTable = autoTableModule.default as unknown as (
    d: JsPdfWithAutoTable,
    opts: Record<string, unknown>
  ) => void;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  }) as JsPdfWithAutoTable;

  const dateText = buildGeneratedDate(params.generatedDate);
  const signatureLocation = [
    params.report.school.reportPlace ||
      params.report.school.district ||
      params.report.school.regency,
    params.report.school.reportDate || dateText,
  ]
    .filter(Boolean)
    .join(", ");

  if (params.format === "identitas") {
    renderIdentitasPdf(doc, autoTable, params.report, signatureLocation);
  } else {
    renderSemesterPdf(
      doc,
      autoTable,
      params.report,
      params.format,
      signatureLocation
    );
  }

  const formatTag =
    params.format === "identitas"
      ? "Identitas"
      : params.format === "semester2"
        ? "Semester_2"
        : "Semester_1";
  const studentTag = sanitizeFileSegment(params.report.student.name);
  const yearTag = sanitizeFileSegment(params.report.academicYear);
  const filename = `Rapor_${formatTag}_${studentTag}_${yearTag}.pdf`;

  const blob = doc.output("blob");
  return { blob, filename };
}

export function triggerPdfDownload(blob: Blob, filename: string): string {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return url;
}

export async function attemptNativePrint(): Promise<boolean> {
  return new Promise((resolve) => {
    let triggered = false;
    const onBeforePrint = () => {
      triggered = true;
    };

    window.addEventListener("beforeprint", onBeforePrint, { once: true });

    try {
      window.print();
    } catch {
      window.removeEventListener("beforeprint", onBeforePrint);
      resolve(false);
      return;
    }

    window.setTimeout(() => {
      window.removeEventListener("beforeprint", onBeforePrint);
      resolve(triggered);
    }, 250);
  });
}
