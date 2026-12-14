import { NextRequest, NextResponse } from "next/server";
import {
  createExtracurricularBankTemplate,
  listExtracurricularBank,
  listStudentExtracurriculars,
  saveStudentExtracurriculars,
} from "@/db/raport.ts";
import { syncOptionalOperator } from "@/lib/api-sync.ts";
import {
  extracurricularBankSchema,
  studentExtracurricularsSchema,
} from "@/lib/validation.ts";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const studentIdParam = searchParams.get("studentId");
    const semesterParam = searchParams.get("semester");
    const academicYear = searchParams.get("academicYear") || "";

    const bank = await listExtracurricularBank();
    let items: Awaited<ReturnType<typeof listStudentExtracurriculars>> = [];

    if (
      studentIdParam &&
      (semesterParam === "Ganjil" || semesterParam === "Genap") &&
      academicYear.trim()
    ) {
      const studentId = Number(studentIdParam);
      if (Number.isInteger(studentId) && studentId > 0) {
        items = await listStudentExtracurriculars({
          studentId,
          semester: semesterParam,
          academicYear,
        });
      }
    }

    return NextResponse.json({
      success: true,
      data: { bank, items },
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal memuat data ekstrakurikuler.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await syncOptionalOperator(request);
    const body = await request.json();
    const parsed = extracurricularBankSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Data bank ekstrakurikuler tidak valid.",
          errors: parsed.error.flatten(),
        },
        { status: 422 }
      );
    }

    const created = await createExtracurricularBankTemplate(parsed.data);

    return NextResponse.json(
      {
        success: true,
        message: "Template deskripsi ekstrakurikuler ditambahkan.",
        data: created,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal menyimpan template ekstrakurikuler.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await syncOptionalOperator(request);
    const body = await request.json();
    const parsed = studentExtracurricularsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Data ekstrakurikuler murid tidak valid.",
          errors: parsed.error.flatten(),
        },
        { status: 422 }
      );
    }

    const saved = await saveStudentExtracurriculars(parsed.data);
    return NextResponse.json({
      success: true,
      message: "Ekstrakurikuler murid berhasil disimpan.",
      data: saved,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal menyimpan ekstrakurikuler murid.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
