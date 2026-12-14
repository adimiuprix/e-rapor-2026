import { NextRequest, NextResponse } from "next/server";
import {
  getAttendanceSummary,
  upsertAttendanceSummary,
} from "@/db/raport.ts";
import { syncOptionalOperator } from "@/lib/api-sync.ts";
import { attendanceInputSchema } from "@/lib/validation.ts";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const studentId = Number(searchParams.get("studentId"));
    const semesterParam = searchParams.get("semester");
    const academicYear = searchParams.get("academicYear") ?? "";

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return NextResponse.json(
        { success: false, message: "Parameter studentId wajib valid." },
        { status: 400 }
      );
    }

    if (semesterParam !== "Ganjil" && semesterParam !== "Genap") {
      return NextResponse.json(
        { success: false, message: "Parameter semester harus Ganjil/Genap." },
        { status: 400 }
      );
    }

    if (!academicYear.trim()) {
      return NextResponse.json(
        { success: false, message: "Parameter academicYear wajib diisi." },
        { status: 400 }
      );
    }

    const summary = await getAttendanceSummary(
      studentId,
      semesterParam,
      academicYear
    );
    return NextResponse.json({ success: true, data: summary });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal memuat data kehadiran.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await syncOptionalOperator(request);
    const body = await request.json();
    const parsed = attendanceInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Data kehadiran & catatan tidak valid.",
          errors: parsed.error.flatten(),
        },
        { status: 422 }
      );
    }

    const saved = await upsertAttendanceSummary(parsed.data);
    return NextResponse.json({
      success: true,
      message: "Catatan kehadiran & wali kelas berhasil disimpan.",
      data: saved,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal menyimpan catatan kehadiran.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
