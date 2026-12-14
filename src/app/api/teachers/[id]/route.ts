import { NextRequest, NextResponse } from "next/server";
import { deleteTeacher, updateTeacher } from "@/db/raport.ts";
import { syncOptionalOperator } from "@/lib/api-sync.ts";
import { teacherInputSchema } from "@/lib/validation.ts";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    await syncOptionalOperator(request);
    const { id } = await params;
    const teacherId = Number(id);
    if (!Number.isInteger(teacherId) || teacherId <= 0) {
      return NextResponse.json(
        { success: false, message: "ID guru tidak valid." },
        { status: 400 }
      );
    }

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

    const updated = await updateTeacher(teacherId, parsed.data);
    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Data guru tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Data guru berhasil diperbarui.",
      data: updated,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal memperbarui data guru.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  try {
    await syncOptionalOperator(request);
    const { id } = await params;
    const teacherId = Number(id);
    if (!Number.isInteger(teacherId) || teacherId <= 0) {
      return NextResponse.json(
        { success: false, message: "ID guru tidak valid." },
        { status: 400 }
      );
    }

    const deleted = await deleteTeacher(teacherId);
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Data guru tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Data guru berhasil dihapus.",
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal menghapus data guru.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
