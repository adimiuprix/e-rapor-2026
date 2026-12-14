import { NextRequest, NextResponse } from "next/server";
import { deleteGradeById, updateGradeById } from "@/db/raport.ts";
import { syncOptionalOperator } from "@/lib/api-sync.ts";
import { gradeUpdateSchema } from "@/lib/validation.ts";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    await syncOptionalOperator(request);
    const { id } = await params;
    const gradeId = Number(id);
    if (!Number.isInteger(gradeId) || gradeId <= 0) {
      return NextResponse.json(
        { success: false, message: "ID nilai tidak valid." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = gradeUpdateSchema.safeParse(body);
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

    const updated = await updateGradeById(gradeId, parsed.data);
    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Data nilai tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Nilai semester berhasil diperbarui.",
      data: updated,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal memperbarui nilai semester.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  try {
    await syncOptionalOperator(request);
    const { id } = await params;
    const gradeId = Number(id);
    if (!Number.isInteger(gradeId) || gradeId <= 0) {
      return NextResponse.json(
        { success: false, message: "ID nilai tidak valid." },
        { status: 400 }
      );
    }

    const deleted = await deleteGradeById(gradeId);
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Data nilai tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Nilai semester berhasil dihapus.",
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal menghapus nilai semester.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
