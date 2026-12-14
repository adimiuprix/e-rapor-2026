import { NextRequest, NextResponse } from "next/server";
import { getLeggerSummary } from "@/db/raport.ts";
import type { SemesterType } from "@/types/raport";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const semesterParam = searchParams.get("semester");
    const academicYear = searchParams.get("academicYear") || undefined;
    const className = searchParams.get("className") || undefined;

    const semester: SemesterType | undefined =
      semesterParam === "Ganjil" || semesterParam === "Genap"
        ? semesterParam
        : undefined;

    const summary = await getLeggerSummary({
      semester,
      academicYear,
      className,
    });

    return NextResponse.json({ success: true, data: summary });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal memuat legger nilai.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
