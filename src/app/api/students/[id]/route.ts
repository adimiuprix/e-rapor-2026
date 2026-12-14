import { NextRequest, NextResponse } from "next/server";
import {
  deleteStudent,
  getStudentById,
  updateStudent,
} from "@/db/raport.ts";
import { syncOptionalOperator } from "@/lib/api-sync.ts";
import { studentInputSchema } from "@/lib/validation.ts";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params;
    const studentId = Number(id);
    if (!Number.isInteger(studentId) || studentId <= 0) {
      return NextResponse.json(
        { success: false, message: "ID murid tidak valid." },
        { status: 400 }
      );
    }

    const student = await getStudentById(studentId);
    if (!student) {
      return NextResponse.json(
        { success: false, message: "Data murid tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: student });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal memuat data murid.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    await syncOptionalOperator(request);
    const { id } = await params;
    const studentId = Number(id);
    if (!Number.isInteger(studentId) || studentId <= 0) {
      return NextResponse.json(
        { success: false, message: "ID murid tidak valid." },
        { status: 400 }
      );
    }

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

    const updated = await updateStudent(studentId, parsed.data);
    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Data murid tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Data murid berhasil diperbarui.",
      data: updated,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal memperbarui data murid.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  try {
    await syncOptionalOperator(request);
    const { id } = await params;
    const studentId = Number(id);
    if (!Number.isInteger(studentId) || studentId <= 0) {
      return NextResponse.json(
        { success: false, message: "ID murid tidak valid." },
        { status: 400 }
      );
    }

    const deleted = await deleteStudent(studentId);
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Data murid tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Data murid berhasil dihapus.",
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal menghapus data murid.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
