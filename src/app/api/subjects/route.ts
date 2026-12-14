import { NextRequest, NextResponse } from "next/server";
import { listSubjects, upsertSubject } from "@/db/raport.ts";
import { syncOptionalOperator } from "@/lib/api-sync.ts";
import { subjectInputSchema } from "@/lib/validation.ts";

export async function GET() {
  try {
    const items = await listSubjects();
    return NextResponse.json({ success: true, data: items });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal memuat daftar mata pelajaran.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await syncOptionalOperator(request);
    const body = await request.json();
    const parsed = subjectInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Data mata pelajaran tidak valid.",
          errors: parsed.error.flatten(),
        },
        { status: 422 }
      );
    }

    const saved = await upsertSubject(parsed.data);
    return NextResponse.json({
      success: true,
      message: "Mata pelajaran berhasil disimpan.",
      data: saved,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal menyimpan mata pelajaran.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
