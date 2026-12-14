import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { syncOptionalOperator } from "@/lib/api-sync.ts";
import { importExcelWorkbook } from "@/lib/excel-importer.ts";

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_EXT = new Set([".xlsx", ".xlsm"]);

const SAMPLE_FILES: Record<string, string> = {
  aplikasi_v14: path.join(process.cwd(), "E-rapor", "aplikasi V1.4.xlsm"),
  deskripsi_ekskul: path.join(
    process.cwd(),
    "E-rapor",
    "Deskripsi Ekstrakurikuler.xlsx"
  ),
};

export async function POST(request: NextRequest) {
  try {
    await syncOptionalOperator(request);
    const contentType = request.headers.get("content-type") || "";

    let buffer: Buffer;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");

      if (!(file instanceof File)) {
        return NextResponse.json(
          { success: false, message: "File Excel (.xlsm/.xlsx) wajib diunggah." },
          { status: 400 }
        );
      }

      const ext = path.extname(file.name).toLowerCase();
      if (!ALLOWED_EXT.has(ext)) {
        return NextResponse.json(
          {
            success: false,
            message: "Hanya file berekstensi .xlsm atau .xlsx yang didukung.",
          },
          { status: 400 }
        );
      }

      if (file.size === 0 || file.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          {
            success: false,
            message: "Ukuran file harus antara 1 byte dan 15 MB.",
          },
          { status: 400 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      buffer = Buffer.from(arrayBuffer);
    } else {
      const body = await request.json().catch(() => null);
      const preset = body?.preset;
      if (typeof preset !== "string" || !(preset in SAMPLE_FILES)) {
        return NextResponse.json(
          { success: false, message: "Permintaan import tidak valid." },
          { status: 400 }
        );
      }
      buffer = await fs.readFile(SAMPLE_FILES[preset]);
    }

    const summary = await importExcelWorkbook(buffer);
    return NextResponse.json({
      success: true,
      message: "Import data Excel ke PostgreSQL berhasil.",
      data: summary,
    });
  } catch (error: unknown) {
    console.error("Excel import failed:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Gagal memproses file Excel yang diunggah.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
