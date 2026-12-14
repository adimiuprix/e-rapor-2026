import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import {
  DEFAULT_EXTRACURRICULAR_BANK,
  DEFAULT_SUBJECTS,
} from "../src/lib/raport-engine.ts";

const prisma = new PrismaClient();

async function main() {
  const existingSchool = await prisma.schoolSettings.findFirst({
    orderBy: { id: "asc" },
    select: { id: true, schoolName: true },
  });

  if (!existingSchool) {
    await prisma.schoolSettings.create({
      data: {
        schoolName: "SD Negeri 1 Nusantara",
        npsn: "20516848",
        address: "Jl. Pendidikan No. 12, Malang, Jawa Timur",
        street: "Jl. Pendidikan No. 12",
        village: "Slamet",
        district: "Tumpang",
        regency: "Malang",
        province: "Jawa Timur",
        postalCode: "65156",
        phase: "A",
        className: "1 (satu)",
        homeroomTeacherName: "Ida Suryani, S.Pd.",
        homeroomTeacherNip: "198605122014022001",
        reportPlace: "Tumpang",
        reportDate: "20 Desember 2025",
        principalName: "Drs. Hendra Wijaya, M.Pd.",
        principalNip: "196804121994031005",
        academicYear: "2025-2026",
        activeSemester: "Ganjil",
      },
    });
    console.log("Seeded initial school_settings row.");
  } else {
    console.log(
      `Skipped school_settings seed (already exists: ${existingSchool.schoolName}).`
    );
  }

  const subjectsResult = await prisma.subject.createMany({
    data: DEFAULT_SUBJECTS,
    skipDuplicates: true,
  });
  console.log(`Seeded subjects (${subjectsResult.count} new rows).`);

  const existingBank = await prisma.extracurricularBank.findFirst({
    select: { id: true },
  });

  if (!existingBank) {
    const bankResult = await prisma.extracurricularBank.createMany({
      data: DEFAULT_EXTRACURRICULAR_BANK,
    });
    console.log(
      `Seeded extracurricular_bank (${bankResult.count} rows).`
    );
  } else {
    console.log("Skipped extracurricular_bank seed (already exists).");
  }
}

main()
  .catch((error) => {
    console.error("Prisma seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
