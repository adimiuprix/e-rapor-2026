import { NextRequest, NextResponse } from "next/server";
import { getStudentReportData } from "@/db/raport.ts";
import type { SemesterType } from "@/types/raport";

type RouteContext = {
  params: Promise<{ studentId: string }>;
};

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    const { studentId } = await params;
    const id = Number(studentId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { success: false, message: "ID murid tidak valid." },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(request.url);
    const semesterParam = searchParams.get("semester");
    const academicYearParam = searchParams.get("academicYear") ?? undefined;
    const semester: SemesterType | undefined =
      semesterParam === "Ganjil" || semesterParam === "Genap"
        ? semesterParam
        : undefined;

    const report = await getStudentReportData(id, semester, academicYearParam);
    if (!report) {
      return NextResponse.json(
        { success: false, message: "Data murid tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: report });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal memuat data raport.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
