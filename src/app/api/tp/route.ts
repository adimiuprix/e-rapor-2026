import { NextRequest, NextResponse } from "next/server";
import {
  bulkSaveLearningObjectives,
  listLearningObjectives,
} from "@/db/raport.ts";
import { syncOptionalOperator } from "@/lib/api-sync.ts";
import { learningObjectivesBulkSchema } from "@/lib/validation.ts";
import type { SemesterType } from "@/types/raport";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const subjectCode = searchParams.get("subjectCode") || undefined;
    const gradeLevelParam = searchParams.get("gradeLevel");
    const semesterParam = searchParams.get("semester");
    const religionParam = searchParams.get("religion");

    const gradeLevel = gradeLevelParam ? Number(gradeLevelParam) : undefined;
    const semester: SemesterType | undefined =
      semesterParam === "Ganjil" || semesterParam === "Genap"
        ? semesterParam
        : undefined;

    const items = await listLearningObjectives({
      subjectCode,
      gradeLevel:
        gradeLevel && Number.isInteger(gradeLevel) ? gradeLevel : undefined,
      semester,
      religion: religionParam !== null ? religionParam : undefined,
    });

    return NextResponse.json({ success: true, data: items });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal memuat Tujuan Pembelajaran.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await syncOptionalOperator(request);
    const body = await request.json();
    const parsed = learningObjectivesBulkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Data Tujuan Pembelajaran tidak valid.",
          errors: parsed.error.flatten(),
        },
        { status: 422 }
      );
    }

    const saved = await bulkSaveLearningObjectives(parsed.data);
    return NextResponse.json({
      success: true,
      message: "Tujuan Pembelajaran berhasil disimpan.",
      data: saved,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal menyimpan Tujuan Pembelajaran.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
