import { NextRequest, NextResponse } from "next/server";
import { createGrade, listGrades } from "@/db/raport.ts";
import { syncOptionalOperator } from "@/lib/api-sync.ts";
import { gradeInputSchema } from "@/lib/validation.ts";
import type { SemesterType } from "@/types/raport";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const studentIdParam = searchParams.get("studentId");
    const semesterParam = searchParams.get("semester");
    const academicYearParam = searchParams.get("academicYear");

    const studentId = studentIdParam ? Number(studentIdParam) : undefined;
    if (studentIdParam && (!Number.isInteger(studentId) || studentId! <= 0)) {
      return NextResponse.json(
        { success: false, message: "Parameter studentId tidak valid." },
        { status: 400 }
      );
    }

    const semester: SemesterType | undefined =
      semesterParam === "Ganjil" || semesterParam === "Genap"
        ? semesterParam
        : undefined;

    const grades = await listGrades({
      studentId,
      semester,
      academicYear: academicYearParam ?? undefined,
    });

    return NextResponse.json({ success: true, data: grades });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal memuat nilai semester.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await syncOptionalOperator(request);
    const body = await request.json();
    const parsed = gradeInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Input nilai tidak valid.",
          errors: parsed.error.flatten(),
        },
        { status: 422 }
      );
    }

    const saved = await createGrade(parsed.data);
    return NextResponse.json(
      {
        success: true,
        message: "Nilai semester berhasil disimpan.",
        data: saved,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal menyimpan nilai semester.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
