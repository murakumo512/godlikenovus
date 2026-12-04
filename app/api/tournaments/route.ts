import { NextResponse } from "next/server";
import {
  issueSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  verifyAdminRequest,
} from "@/lib/auth";
import {
  createTournamentRegistration,
  deleteTournamentRegistration,
  getTournamentRegistrationCounts,
  listTournamentRegistrations,
  lookupTournamentRegistrations,
  updateTournamentRegistrationStatus,
} from "@/lib/orders-scrim";
import { appendActivityLog, getClientIp } from "@/lib/activity-log";
import { checkRateLimit } from "@/lib/security";
import type { TournamentRegistrationStatus } from "@/lib/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const isAdminList = searchParams.get("admin") === "1";
  const wantsCounts = searchParams.get("counts") === "1";

  if (wantsCounts) {
    const counts = await getTournamentRegistrationCounts();
    return NextResponse.json({ counts });
  }

  if (isAdminList) {
    const admin = await verifyAdminRequest(request);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const registrations = await listTournamentRegistrations();
    const freshToken = await issueSessionToken(admin);
    const res = NextResponse.json({ registrations });
    res.cookies.set(SESSION_COOKIE_NAME, freshToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });
    return res;
  }

  const q = searchParams.get("q") || "";
  if (!q.trim()) {
    return NextResponse.json({ registrations: [] });
  }
  const matched = await lookupTournamentRegistrations(q);
  return NextResponse.json({
    registrations: matched.map((r) => ({
      id: r.id,
      regCode: r.regCode,
      tournamentId: r.tournamentId,
      tournamentTitle: r.tournamentTitle,
      game: r.game,
      teamName: r.teamName,
      captainName: r.captainName,
      status: r.status,
      adminNote: r.adminNote || "",
      createdAt: r.createdAt,
    })),
  });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`trn-post:${ip}`, 12, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak pendaftaran dalam waktu singkat. Coba lagi nanti." },
      { status: 429 }
    );
  }
  try {
    const body = (await request.json()) as {
      tournamentId?: string;
      tournamentTitle?: string;
      game?: string;
      registrationType?: "team" | "solo";
      teamName?: string;
      captainName?: string;
      captainPhone?: string;
      nickname?: string;
      uid?: string;
      role1?: string;
      role2?: string;
      agreementsAccepted?: string[];
      proofs?: { label: string; url: string }[];
      customAnswers?: {
        label: string;
        value: string;
        type?: "text" | "tel" | "textarea" | "radio" | "checkbox" | "file";
      }[];
      members?: string;
      notes?: string;
    };
    const isSolo = body.registrationType === "solo";
    const resolvedTeamName =
      (isSolo ? body.nickname || body.captainName : body.teamName) ||
      body.customAnswers?.[0]?.value ||
      "Peserta";
    const resolvedCaptainName =
      body.captainName || resolvedTeamName;
    const resolvedCaptainPhone = body.captainPhone || "-";
    if (!body.tournamentId || !body.tournamentTitle) {
      return NextResponse.json(
        { error: "Data tournament tidak valid." },
        { status: 400 }
      );
    }
    const registration = await createTournamentRegistration({
      tournamentId: body.tournamentId,
      tournamentTitle: body.tournamentTitle,
      game: body.game || "Esports",
      registrationType: isSolo ? "solo" : "team",
      teamName: resolvedTeamName,
      captainName: resolvedCaptainName,
      captainPhone: resolvedCaptainPhone,
      nickname: body.nickname,
      uid: body.uid,
      role1: body.role1,
      role2: body.role2,
      agreementsAccepted: body.agreementsAccepted,
      proofs: body.proofs,
      customAnswers: body.customAnswers,
      members: body.members || "-",
      notes: body.notes || "-",
    });
    return NextResponse.json({ registration });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengirim pendaftaran tournament." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const admin = await verifyAdminRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role === "read") {
    return NextResponse.json(
      { error: "Mode Read-Only tidak diizinkan mengubah status pendaftaran." },
      { status: 403 }
    );
  }
  try {
    const body = (await request.json()) as {
      id?: string;
      status?: TournamentRegistrationStatus;
      adminNote?: string;
    };
    if (!body.id || !body.status) {
      return NextResponse.json(
        { error: "ID & status wajib diisi." },
        { status: 400 }
      );
    }
    const updated = await updateTournamentRegistrationStatus(
      body.id,
      body.status,
      body.adminNote
    );
    if (!updated) {
      return NextResponse.json(
        { error: "Data pendaftaran tidak ditemukan." },
        { status: 404 }
      );
    }
    await appendActivityLog({
      username: admin.username,
      displayName: admin.displayName,
      action: "edit",
      detail: `Update status tournament ${updated.regCode} (${updated.teamName}) -> ${updated.status}`,
      ip: getClientIp(request),
    });
    return NextResponse.json({ registration: updated });
  } catch {
    return NextResponse.json(
      { error: "Gagal memperbarui status pendaftaran." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const admin = await verifyAdminRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role === "read") {
    return NextResponse.json(
      { error: "Mode Read-Only tidak diizinkan menghapus pendaftaran." },
      { status: 403 }
    );
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ error: "ID wajib diisi." }, { status: 400 });
  }
  await deleteTournamentRegistration(id);
  await appendActivityLog({
    username: admin.username,
    displayName: admin.displayName,
    action: "edit",
    detail: `Hapus pendaftaran tournament ID ${id}`,
    ip: getClientIp(request),
  });
  return NextResponse.json({ ok: true });
}
