import { NextRequest, NextResponse } from "next/server";
import {
  listTpGrades,
  upsertTpGradesAndSyncSummary,
} from "@/db/raport.ts";
import { syncOptionalOperator } from "@/lib/api-sync.ts";
import { tpGradesUpsertSchema } from "@/lib/validation.ts";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const studentId = Number(searchParams.get("studentId"));
    const subjectCode = searchParams.get("subjectCode") || undefined;
    const semesterParam = searchParams.get("semester");
    const academicYear = searchParams.get("academicYear") || "";

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return NextResponse.json(
        { success: false, message: "studentId wajib valid." },
        { status: 400 }
      );
    }
    if (semesterParam !== "Ganjil" && semesterParam !== "Genap") {
      return NextResponse.json(
        { success: false, message: "semester harus Ganjil atau Genap." },
        { status: 400 }
      );
    }
    if (!academicYear.trim()) {
      return NextResponse.json(
        { success: false, message: "academicYear wajib diisi." },
        { status: 400 }
      );
    }

    const items = await listTpGrades({
      studentId,
      subjectCode,
      semester: semesterParam,
      academicYear,
    });
    return NextResponse.json({ success: true, data: items });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal memuat nilai TP.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await syncOptionalOperator(request);
    const body = await request.json();
    const parsed = tpGradesUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Data nilai TP tidak valid.",
          errors: parsed.error.flatten(),
        },
        { status: 422 }
      );
    }

    const result = await upsertTpGradesAndSyncSummary(parsed.data);
    return NextResponse.json({
      success: true,
      message: "Nilai TP & deskripsi KKTP berhasil disimpan.",
      data: result,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal menyimpan nilai TP.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
