import { NextRequest, NextResponse } from "next/server";
import { createTeacher, listTeachers } from "@/db/raport.ts";
import { syncOptionalOperator } from "@/lib/api-sync.ts";
import { teacherInputSchema } from "@/lib/validation.ts";

export async function GET() {
  try {
    const teachers = await listTeachers();
    return NextResponse.json({ success: true, data: teachers });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal memuat data guru.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await syncOptionalOperator(request);
    const body = await request.json();
    const parsed = teacherInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Data guru tidak valid.",
          errors: parsed.error.flatten(),
        },
        { status: 422 }
      );
    }

    const created = await createTeacher(parsed.data);
    return NextResponse.json(
      { success: true, message: "Data guru berhasil disimpan.", data: created },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal menyimpan data guru.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
