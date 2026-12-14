import { NextRequest, NextResponse } from "next/server";
import { getSchoolSettings, updateSchoolSettings } from "@/db/raport.ts";
import { syncOptionalOperator } from "@/lib/api-sync.ts";
import { schoolSettingsInputSchema } from "@/lib/validation.ts";

export async function GET() {
  try {
    const settings = await getSchoolSettings();
    return NextResponse.json({ success: true, data: settings });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal memuat pengaturan sekolah.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await syncOptionalOperator(request);
    const body = await request.json();
    const parsed = schoolSettingsInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Data profil sekolah tidak valid.",
          errors: parsed.error.flatten(),
        },
        { status: 422 }
      );
    }

    const updated = await updateSchoolSettings(parsed.data);
    return NextResponse.json({
      success: true,
      message: "Profil sekolah berhasil diperbarui.",
      data: updated,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal menyimpan profil sekolah.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
