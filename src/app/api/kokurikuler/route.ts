import { NextRequest, NextResponse } from "next/server";
import {
  createKokurikulerProgram,
  deleteKokurikulerProgram,
  deleteKokurikulerScore,
  listKokurikulerPrograms,
  listKokurikulerReferenceOptions,
  listKokurikulerScores,
  upsertKokurikulerScore,
} from "@/db/raport.ts";
import {
  kokurikulerProgramSchema,
  kokurikulerScoreSchema,
} from "@/lib/validation.ts";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const studentIdParam = searchParams.get("studentId");
    const semesterParam = searchParams.get("semester");
    const academicYear = searchParams.get("academicYear") || "";

    const [programs, refOptions] = await Promise.all([
      listKokurikulerPrograms(),
      listKokurikulerReferenceOptions(),
    ]);
    let scores: Awaited<ReturnType<typeof listKokurikulerScores>> = [];

    if (
      (semesterParam === "Ganjil" || semesterParam === "Genap") &&
      academicYear.trim()
    ) {
      const studentId = studentIdParam ? Number(studentIdParam) : undefined;
      scores = await listKokurikulerScores({
        studentId: studentId && Number.isInteger(studentId) ? studentId : undefined,
        semester: semesterParam,
        academicYear,
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        programs,
        scores,
        dimensions: refOptions.dimensions,
        programTypes: refOptions.programTypes,
      },
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Gagal memuat data kokurikuler.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = kokurikulerProgramSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Data program kokurikuler tidak valid.",
          errors: parsed.error.flatten(),
        },
        { status: 422 }
      );
    }

    const created = await createKokurikulerProgram(parsed.data);
    return NextResponse.json(
      {
        success: true,
        message: "Program kokurikuler berhasil ditambahkan.",
        data: created,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal menyimpan program kokurikuler.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = kokurikulerScoreSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Data capaian kokurikuler murid tidak valid.",
          errors: parsed.error.flatten(),
        },
        { status: 422 }
      );
    }

    const saved = await upsertKokurikulerScore(parsed.data);
    return NextResponse.json({
      success: true,
      message: "Capaian kokurikuler murid berhasil disimpan.",
      data: saved,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal menyimpan capaian kokurikuler.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const scoreIdParam = searchParams.get("scoreId");

    if (scoreIdParam !== null) {
      const scoreId = Number(scoreIdParam);
      if (!Number.isInteger(scoreId) || scoreId <= 0) {
        return NextResponse.json(
          { success: false, message: "ID capaian kokurikuler tidak valid." },
          { status: 400 }
        );
      }

      const deletedScore = await deleteKokurikulerScore(scoreId);
      if (!deletedScore) {
        return NextResponse.json(
          { success: false, message: "Capaian kokurikuler tidak ditemukan." },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        message: "Capaian kokurikuler murid berhasil dihapus.",
      });
    }

    const id = Number(searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { success: false, message: "ID program tidak valid." },
        { status: 400 }
      );
    }

    const deleted = await deleteKokurikulerProgram(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Program tidak ditemukan." },
        { status: 404 }
      );
    }
    return NextResponse.json({
      success: true,
      message: "Program kokurikuler dihapus.",
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal menghapus data kokurikuler.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
