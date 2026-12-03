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
      members?: string;
      notes?: string;
    };
    const isSolo = body.registrationType === "solo";
    const resolvedTeamName = isSolo
      ? body.nickname || body.captainName || ""
      : body.teamName || "";
    if (
      !body.tournamentId ||
      !body.tournamentTitle ||
      !resolvedTeamName ||
      !body.captainName ||
      !body.captainPhone
    ) {
      return NextResponse.json(
        {
          error: isSolo
            ? "Nama player, nickname, dan nomor WhatsApp wajib diisi."
            : "Nama tim, nama kapten, dan nomor WhatsApp wajib diisi.",
        },
        { status: 400 }
      );
    }
    const registration = await createTournamentRegistration({
      tournamentId: body.tournamentId,
      tournamentTitle: body.tournamentTitle,
      game: body.game || "Esports",
      registrationType: isSolo ? "solo" : "team",
      teamName: resolvedTeamName,
      captainName: body.captainName,
      captainPhone: body.captainPhone,
      nickname: body.nickname,
      uid: body.uid,
      role1: body.role1,
      role2: body.role2,
      agreementsAccepted: body.agreementsAccepted,
      proofs: body.proofs,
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
