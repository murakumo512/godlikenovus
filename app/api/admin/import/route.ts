import { NextResponse } from "next/server";
import {
  issueSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  verifyAdminRequest,
} from "@/lib/auth";
import { appendActivityLog, getClientIp } from "@/lib/activity-log";
import {
  createScrimRequest,
  createStoreOrder,
  createTournamentRegistration,
  updateScrimRequestStatus,
  updateStoreOrderStatus,
  updateTournamentRegistrationStatus,
} from "@/lib/orders-scrim";
import type {
  OrderStatus,
  ScrimStatus,
  TournamentRegistrationStatus,
} from "@/lib/types";

interface ImportRowPayload {
  fields: Record<string, string>;
  customAnswers?: { label: string; value: string }[];
}

function parseNumber(raw?: string, fallback = 0): number {
  if (!raw) return fallback;
  const digits = raw.replace(/[^0-9.-]/g, "");
  const n = Number(digits);
  return Number.isFinite(n) ? n : fallback;
}

export async function POST(request: Request) {
  const admin = await verifyAdminRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role === "read") {
    return NextResponse.json(
      { error: "Mode Read-Only tidak diizinkan mengimport data." },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as {
      entity?: "orders" | "scrim" | "tournaments";
      rows?: ImportRowPayload[];
      meta?: {
        tournamentId?: string;
        tournamentTitle?: string;
        game?: string;
        registrationType?: "team" | "solo";
      };
    };

    const entity = body.entity;
    const rows = Array.isArray(body.rows) ? body.rows.slice(0, 500) : [];

    if (!entity || rows.length === 0) {
      return NextResponse.json(
        { error: "Entity dan baris data wajib diisi." },
        { status: 400 }
      );
    }

    let imported = 0;

    if (entity === "orders") {
      for (const r of rows) {
        const f = r.fields || {};
        const customerName = f.customerName || "Pelanggan Import";
        const productName = f.productName || "Merchandise Godlike";
        const qty = Math.max(1, Math.round(parseNumber(f.qty, 1)));
        const unitPrice = parseNumber(
          f.unitPrice,
          f.totalPrice ? Math.round(parseNumber(f.totalPrice, 0) / qty) : 0
        );
        const created = await createStoreOrder({
          productId: f.productId || "imported",
          productName,
          size: f.size || "-",
          qty,
          unitPrice,
          customerName,
          customerPhone: f.customerPhone || "-",
          address: f.address || "-",
          notes: f.notes || "-",
          customAnswers: r.customAnswers?.length
            ? r.customAnswers.map((c) => ({
                label: c.label,
                value: c.value,
                type: "text" as const,
              }))
            : undefined,
        });
        const rawStatus = (f.status || "").toLowerCase();
        const validOrderStatuses: OrderStatus[] = [
          "pending",
          "processing",
          "shipped",
          "completed",
          "cancelled",
        ];
        if (
          validOrderStatuses.includes(rawStatus as OrderStatus) ||
          f.adminNote
        ) {
          await updateStoreOrderStatus(
            created.id,
            validOrderStatuses.includes(rawStatus as OrderStatus)
              ? (rawStatus as OrderStatus)
              : "pending",
            f.adminNote || ""
          );
        }
        imported++;
      }
    } else if (entity === "scrim") {
      for (const r of rows) {
        const f = r.fields || {};
        const teamName = f.teamName || "Tim Import";
        const created = await createScrimRequest({
          teamName,
          contactName: f.contactName || "-",
          contactPhone: f.contactPhone || "-",
          gameName: f.gameName || "Honor of Kings",
          preferredDate: f.preferredDate || "-",
          preferredTime: f.preferredTime || "-",
          format: f.format || "BO3",
          notes: [
            f.notes || "",
            ...(r.customAnswers || []).map((c) => `${c.label}: ${c.value}`),
          ]
            .filter(Boolean)
            .join(" | ") || "-",
        });
        const rawStatus = (f.status || "").toLowerCase();
        const validScrimStatuses: ScrimStatus[] = [
          "pending",
          "approved",
          "completed",
          "rejected",
        ];
        if (
          validScrimStatuses.includes(rawStatus as ScrimStatus) ||
          f.adminNote
        ) {
          await updateScrimRequestStatus(
            created.id,
            validScrimStatuses.includes(rawStatus as ScrimStatus)
              ? (rawStatus as ScrimStatus)
              : "pending",
            f.adminNote || ""
          );
        }
        imported++;
      }
    } else if (entity === "tournaments") {
      const meta = body.meta || {};
      for (const r of rows) {
        const f = r.fields || {};
        const teamName = f.teamName || f.nickname || f.captainName || "Peserta Import";
        const created = await createTournamentRegistration({
          tournamentId: meta.tournamentId || f.tournamentId || "imported",
          tournamentTitle:
            meta.tournamentTitle || f.tournamentTitle || "Tournament Import",
          game: meta.game || f.game || "Honor of Kings",
          registrationType: meta.registrationType || "team",
          teamName,
          captainName: f.captainName || teamName,
          captainPhone: f.captainPhone || "-",
          nickname: f.nickname || "",
          uid: f.uid || "",
          role1: f.role1 || "",
          role2: f.role2 || "",
          members: f.members || "-",
          notes: f.notes || "-",
          customAnswers: r.customAnswers?.length
            ? r.customAnswers.map((c) => ({
                label: c.label,
                value: c.value,
                type: "text" as const,
              }))
            : undefined,
        });
        const rawStatus = (f.status || "").toLowerCase();
        const validTrnStatuses: TournamentRegistrationStatus[] = [
          "pending",
          "approved",
          "checked-in",
          "rejected",
        ];
        if (
          validTrnStatuses.includes(rawStatus as TournamentRegistrationStatus) ||
          f.adminNote
        ) {
          await updateTournamentRegistrationStatus(
            created.id,
            validTrnStatuses.includes(rawStatus as TournamentRegistrationStatus)
              ? (rawStatus as TournamentRegistrationStatus)
              : "pending",
            f.adminNote || ""
          );
        }
        imported++;
      }
    }

    await appendActivityLog({
      action: "edit",
      username: admin.username,
      displayName: admin.displayName,
      detail: `Import Excel/CSV: ${imported} data ke modul ${entity}`,
      ip: getClientIp(request),
    });

    const freshToken = await issueSessionToken(admin);
    const res = NextResponse.json({ imported });
    res.cookies.set(SESSION_COOKIE_NAME, freshToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses import data." },
      { status: 500 }
    );
  }
}
