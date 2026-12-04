import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { getClientIp } from "@/lib/activity-log";
import { checkRateLimit, verifyImageMagicBytes } from "@/lib/security";

const ALLOWED_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`trn-upload:${ip}`, 25, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak upload. Coba lagi beberapa menit lagi." },
      { status: 429 }
    );
  }
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "File gambar wajib dilampirkan." },
        { status: 400 }
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Ukuran file maksimal 10 MB." },
        { status: 400 }
      );
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Hanya file gambar (JPG/PNG/WEBP) yang diperbolehkan." },
        { status: 400 }
      );
    }

    const origExt = path.extname(file.name || "").toLowerCase();
    const ext = ALLOWED_EXTS.has(origExt) ? origExt : ".jpg";
    const fileName = `proof-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}${ext}`;

    const uploadDir = path.join(
      process.cwd(),
      "public",
      "uploads",
      "tournament-proofs"
    );
    await fs.mkdir(uploadDir, { recursive: true });

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!verifyImageMagicBytes(buffer)) {
      return NextResponse.json(
        { error: "File bukan gambar valid (JPG/PNG/WEBP/GIF)." },
        { status: 400 }
      );
    }
    await fs.writeFile(path.join(uploadDir, fileName), buffer);

    return NextResponse.json({
      url: `/uploads/tournament-proofs/${fileName}`,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengunggah screenshot bukti." },
      { status: 500 }
    );
  }
}
