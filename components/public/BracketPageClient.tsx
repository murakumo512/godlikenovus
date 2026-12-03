"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Crown,
  GitBranch,
  Ticket,
  Trophy,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { SiteData, TournamentBracket, TournamentItem } from "@/lib/types";
import { assetUrl } from "@/lib/base-path";
import { createEmptyBracket } from "@/lib/bracket-utils";
import { SmoothScrollProvider } from "./SmoothScroll";

const CARD_W = 236;
const CARD_H = 88;
const GAP_Y = 22;
const CONN_W = 48;
const COL_STEP = CARD_W + CONN_W;
const HEADER_H = 48;
const CHAMP_W = 210;

function HorizontalBracketTree({
  bracket,
  zoom,
}: {
  bracket: TournamentBracket;
  zoom: number;
}) {
  const rounds = bracket.rounds || [];
  const firstRoundCount = rounds[0]?.matches.length || 0;

  // Compute exact Y center for every match in every round
  const layout = useMemo(() => {
    const centers: number[][] = [];
    for (let r = 0; r < rounds.length; r++) {
      const mCount = rounds[r].matches.length;
      const arr: number[] = [];
      for (let m = 0; m < mCount; m++) {
        if (r === 0) {
          arr.push(HEADER_H + m * (CARD_H + GAP_Y) + CARD_H / 2);
        } else {
          const prev = centers[r - 1] || [];
          const c1 = prev[m * 2] ?? HEADER_H + CARD_H / 2;
          const c2 = prev[m * 2 + 1] ?? c1;
          arr.push((c1 + c2) / 2);
        }
      }
      centers.push(arr);
    }

    const totalHeight =
      firstRoundCount > 0
        ? HEADER_H + firstRoundCount * CARD_H + (firstRoundCount - 1) * GAP_Y + 32
        : 320;
    const totalWidth =
      rounds.length * CARD_W +
      Math.max(0, rounds.length - 1) * CONN_W +
      CONN_W +
      CHAMP_W +
      32;

    return { centers, totalHeight, totalWidth };
  }, [rounds, firstRoundCount]);

  if (rounds.length === 0) return null;

  const finalRoundIdx = rounds.length - 1;
  const finalCenterY = layout.centers[finalRoundIdx]?.[0] ?? HEADER_H + CARD_H / 2;
  const finalXRight = finalRoundIdx * COL_STEP + CARD_W;
  const champX = finalXRight + CONN_W;

  return (
    <div className="w-full overflow-x-auto pb-4">
      <div
        style={{
          width: `${layout.totalWidth * zoom}px`,
          height: `${layout.totalHeight * zoom}px`,
          position: "relative",
        }}
      >
        <div
          style={{
            width: `${layout.totalWidth}px`,
            height: `${layout.totalHeight}px`,
            transform: `scale(${zoom})`,
            transformOrigin: "top left",
            position: "relative",
          }}
        >
          {/* SVG Tree Connector Lines (Left -> Right to Grand Final -> Champion) */}
          <svg
            width={layout.totalWidth}
            height={layout.totalHeight}
            className="pointer-events-none absolute inset-0"
            fill="none"
          >
            {rounds.map((round, rIdx) => {
              if (rIdx >= rounds.length - 1) return null;
              const x1 = rIdx * COL_STEP + CARD_W;
              const x2 = (rIdx + 1) * COL_STEP;
              const midX = x1 + CONN_W / 2;

              return round.matches.map((match, mIdx) => {
                const y1 = layout.centers[rIdx]?.[mIdx] ?? 0;
                const parentIdx = Math.floor(mIdx / 2);
                const y2 = layout.centers[rIdx + 1]?.[parentIdx] ?? y1;
                const isResolved = Boolean(match.winner);

                return (
                  <path
                    key={`conn-${rIdx}-${mIdx}`}
                    d={`M ${x1} ${y1} H ${midX} V ${y2} H ${x2}`}
                    stroke={
                      isResolved ? "#E11D2E" : "rgba(255,255,255,0.16)"
                    }
                    strokeWidth={isResolved ? 2.2 : 1.5}
                    strokeLinejoin="round"
                  />
                );
              });
            })}

            {/* Final -> Champion Connector */}
            <path
              d={`M ${finalXRight} ${finalCenterY} H ${champX}`}
              stroke={
                bracket.champion ? "#fbbf24" : "rgba(255,255,255,0.18)"
              }
              strokeWidth={bracket.champion ? 2.5 : 1.5}
              strokeDasharray={bracket.champion ? undefined : "5 5"}
            />
          </svg>

          {/* Round Column Headers */}
          {rounds.map((round, rIdx) => {
            const isFinal = rIdx === finalRoundIdx;
            return (
              <div
                key={`hdr-${round.id}`}
                style={{
                  position: "absolute",
                  left: `${rIdx * COL_STEP}px`,
                  top: 0,
                  width: `${CARD_W}px`,
                }}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-zinc-900/90 px-3 py-1.5"
              >
                <span
                  className={`text-[11px] font-bold uppercase tracking-wider truncate ${
                    isFinal ? "text-amber-300" : "text-zinc-200"
                  }`}
                >
                  {round.name}
                </span>
                {round.bestOf && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase shrink-0 ${
                      isFinal
                        ? "bg-amber-400 text-zinc-950"
                        : "bg-[#E11D2E]/20 text-rose-300 border border-[#E11D2E]/40"
                    }`}
                  >
                    {round.bestOf}
                  </span>
                )}
              </div>
            );
          })}

          {/* Champion Column Header */}
          <div
            style={{
              position: "absolute",
              left: `${champX}px`,
              top: 0,
              width: `${CHAMP_W}px`,
            }}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-400/10 px-3 py-1.5"
          >
            <Crown className="w-3.5 h-3.5 text-amber-300" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Champion
            </span>
          </div>

          {/* Match Cards */}
          {rounds.map((round, rIdx) =>
            round.matches.map((match, mIdx) => {
              const centerY = layout.centers[rIdx]?.[mIdx] ?? HEADER_H;
              const top = centerY - CARD_H / 2;
              const left = rIdx * COL_STEP;
              const isFinal = rIdx === finalRoundIdx;
              const winA = match.winner === "A";
              const winB = match.winner === "B";

              return (
                <div
                  key={match.id}
                  style={{
                    position: "absolute",
                    left: `${left}px`,
                    top: `${top}px`,
                    width: `${CARD_W}px`,
                    height: `${CARD_H}px`,
                  }}
                  className={`rounded-xl border overflow-hidden flex flex-col justify-between shadow-lg ${
                    isFinal
                      ? "border-amber-400/50 bg-[#151218] shadow-[0_0_24px_rgba(251,191,36,0.12)]"
                      : match.status === "live"
                        ? "border-[#E11D2E]/80 bg-[#141115] shadow-[0_0_20px_rgba(225,29,46,0.18)]"
                        : "border-white/12 bg-[#111115]"
                  }`}
                >
                  {/* Tiny Top Meta Strip */}
                  <div className="flex items-center justify-between px-2.5 py-0.5 bg-black/40 border-b border-white/6 text-[9px] font-semibold uppercase tracking-wider text-zinc-400">
                    <span className="flex items-center gap-1">
                      {match.status === "live" ? (
                        <>
                          <span className="w-1.5 h-1.5 rounded-full bg-[#E11D2E] animate-pulse" />
                          <span className="text-rose-400">LIVE</span>
                        </>
                      ) : (
                        <span>Match {mIdx + 1}</span>
                      )}
                    </span>
                    <span>
                      {match.schedule || match.bestOf || round.bestOf || ""}
                    </span>
                  </div>

                  {/* Team A Row */}
                  <div
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 border-b border-white/6 ${
                      winA
                        ? "bg-emerald-500/12 text-white"
                        : winB
                          ? "text-zinc-500"
                          : "text-zinc-200"
                    }`}
                  >
                    <span className="text-xs font-semibold truncate flex items-center gap-1.5">
                      {winA && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                      )}
                      {match.teamA || "TBD"}
                    </span>
                    <span
                      className={`font-mono text-xs font-bold px-1.5 py-0.5 rounded min-w-[24px] text-center ${
                        winA
                          ? "bg-emerald-500/25 text-emerald-300"
                          : "bg-white/5 text-zinc-400"
                      }`}
                    >
                      {match.scoreA ?? "-"}
                    </span>
                  </div>

                  {/* Team B Row */}
                  <div
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 ${
                      winB
                        ? "bg-emerald-500/12 text-white"
                        : winA
                          ? "text-zinc-500"
                          : "text-zinc-200"
                    }`}
                  >
                    <span className="text-xs font-semibold truncate flex items-center gap-1.5">
                      {winB && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                      )}
                      {match.teamB || "TBD"}
                    </span>
                    <span
                      className={`font-mono text-xs font-bold px-1.5 py-0.5 rounded min-w-[24px] text-center ${
                        winB
                          ? "bg-emerald-500/25 text-emerald-300"
                          : "bg-white/5 text-zinc-400"
                      }`}
                    >
                      {match.scoreB ?? "-"}
                    </span>
                  </div>
                </div>
              );
            })
          )}

          {/* Champion Trophy Card on Far Right */}
          <div
            style={{
              position: "absolute",
              left: `${champX}px`,
              top: `${finalCenterY - 54}px`,
              width: `${CHAMP_W}px`,
              height: "108px",
            }}
            className={`rounded-2xl border p-4 flex flex-col items-center justify-center text-center gap-1.5 ${
              bracket.champion
                ? "godlike-sponsor-bg border-amber-400/70 shadow-[0_0_32px_rgba(251,191,36,0.22)]"
                : "border-dashed border-white/15 bg-zinc-900/60"
            }`}
          >
            <Trophy
              className={`w-6 h-6 ${
                bracket.champion ? "text-amber-300" : "text-zinc-600"
              }`}
            />
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300/90">
              {bracket.champion ? "Juara 1" : "Grand Champion"}
            </span>
            <span className="font-display text-lg font-bold uppercase text-white leading-tight line-clamp-2">
              {bracket.champion || "Menunggu Final"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BracketPageClient({
  data,
  initialTournamentId = "",
}: {
  data: SiteData;
  initialTournamentId?: string;
}) {
  const tournamentsWithBracket = (data.tournaments || []).filter(
    (t) =>
      t.enabled !== false &&
      t.bracket &&
      t.bracket.enabled !== false &&
      t.bracket.rounds.length > 0
  );

  const defaultSelected: TournamentItem | null =
    tournamentsWithBracket.find((t) => t.id === initialTournamentId) ||
    tournamentsWithBracket[0] ||
    null;

  const [selectedId, setSelectedId] = useState(defaultSelected?.id || "");
  const [zoom, setZoom] = useState(1);

  const active =
    tournamentsWithBracket.find((t) => t.id === selectedId) ||
    tournamentsWithBracket[0] ||
    null;

  const previewDemoBracket = useMemo(
    () =>
      createEmptyBracket(8, [
        "Godlike Novus",
        "Tim Tantrum",
        "Bekasian Esports",
        "Nova Squad",
        "Crimson Five",
        "Vanguard ID",
        "Apex Gaming",
        "Phoenix Club",
      ]),
    []
  );

  const navbarLogo = data.branding.navbarLogo || data.branding.logoWhite;
  const siteTheme = data.branding.siteTheme || "dark-crimson";

  return (
    <SmoothScrollProvider>
      <div
        data-site-theme={siteTheme}
        className="min-h-screen bg-[#0a0a0c] text-zinc-100"
      >
        {/* Top Sticky Header */}
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0a0a0c]/92 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <Link
              href="/tournaments"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold uppercase tracking-wider text-zinc-200 hover:text-white transition"
            >
              <ArrowLeft className="w-4 h-4 text-[#E11D2E]" />
              Kembali ke Tournament
            </Link>

            <Link href="/" className="hidden sm:flex items-center gap-2.5">
              {navbarLogo && (
                <img
                  src={assetUrl(navbarLogo)}
                  alt={data.branding.teamName}
                  className="h-8 w-auto object-contain"
                />
              )}
              <span className="font-display text-lg font-bold uppercase tracking-wide text-white">
                {data.branding.teamName}
              </span>
            </Link>

            <Link
              href="/tournaments"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#E11D2E] hover:bg-red-600 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-white transition whitespace-nowrap"
            >
              <Ticket className="w-3.5 h-3.5" />
              Daftar
            </Link>
          </div>
        </header>

        {/* Partnership Crimson Wave Header */}
        <section className="godlike-sponsor-bg relative overflow-hidden py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
          <div
            className="godlike-sponsor-waves pointer-events-none absolute inset-0"
            aria-hidden="true"
          />
          <div className="relative z-10 max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-rose-100/90">
                <GitBranch className="w-3.5 h-3.5" />
                Tournament Bracket Tree
              </span>
              <h1 className="font-display text-3xl sm:text-5xl font-bold uppercase text-white leading-[0.94] mt-1">
                {active ? active.title : "BAGAN SELEKSI BO & FINAL"}
              </h1>
              <p className="text-xs sm:text-sm text-rose-100/85 mt-2 max-w-xl">
                {active
                  ? `${active.game} · ${active.format} · Prize Pool ${active.prizePool}`
                  : "Alur seleksi tim dari babak penyisihan di kiri hingga 2 tim terbaik di Grand Final sebelah kanan."}
              </p>
            </div>

            {/* Zoom Controls */}
            <div className="inline-flex items-center gap-1 rounded-full bg-black/35 border border-white/20 p-1 self-start sm:self-end">
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))
                }
                className="p-1.5 rounded-full text-white hover:bg-white/15 transition cursor-pointer"
                title="Perkecil"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs font-mono font-semibold text-white min-w-[44px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.min(1.3, +(z + 0.15).toFixed(2)))
                }
                className="p-1.5 rounded-full text-white hover:bg-white/15 transition cursor-pointer"
                title="Perbesar"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          {/* Tournament Selector (when multiple brackets exist) */}
          {tournamentsWithBracket.length > 1 && (
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
              {tournamentsWithBracket.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold uppercase tracking-wider transition cursor-pointer whitespace-nowrap ${
                    t.id === active?.id
                      ? "bg-[#E11D2E] text-white"
                      : "bg-white/[0.04] border border-white/10 text-zinc-300 hover:bg-white/[0.08]"
                  }`}
                >
                  {t.title} ({t.bracket?.size} Tim)
                </button>
              ))}
            </div>
          )}

          {/* Bracket Tree Canvas */}
          <div className="godlike-card p-4 sm:p-6">
            {active?.bracket ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-white/8 text-xs text-zinc-400">
                  <span>
                    Geser ke kanan/kiri untuk melihat seluruh babak hingga{" "}
                    <strong className="text-amber-300">Grand Final</strong>.
                  </span>
                  <span className="font-semibold text-zinc-200">
                    {active.bracket.size} Slot Tim
                  </span>
                </div>
                <HorizontalBracketTree bracket={active.bracket} zoom={zoom} />
              </>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/8">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      Preview Contoh Bagan (8 Tim · BO1 / BO3 / BO5)
                    </span>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Belum ada bracket aktif yang dipublikasikan. Admin dapat
                      membuat &amp; mengisi bracket di{" "}
                      <strong>Admin → Tournament &amp; Daftar → Bracket Tree</strong>.
                    </p>
                  </div>
                </div>
                <HorizontalBracketTree
                  bracket={previewDemoBracket}
                  zoom={zoom}
                />
              </div>
            )}
          </div>
        </main>
      </div>
    </SmoothScrollProvider>
  );
}
