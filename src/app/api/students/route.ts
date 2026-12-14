import { NextRequest, NextResponse } from "next/server";
import { createStudent, listStudents } from "@/db/raport.ts";
import { syncOptionalOperator } from "@/lib/api-sync.ts";
import { studentInputSchema } from "@/lib/validation.ts";

export async function GET() {
  try {
    const students = await listStudents();
    return NextResponse.json({ success: true, data: students });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal memuat data murid.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await syncOptionalOperator(request);
    const body = await request.json();
    const parsed = studentInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Data murid tidak valid.",
          errors: parsed.error.flatten(),
        },
        { status: 422 }
      );
    }

    const created = await createStudent(parsed.data);
    return NextResponse.json(
      {
        success: true,
        message: "Data murid berhasil disimpan.",
        data: created,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal menyimpan data murid.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
