"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Minus, Plus, Trophy } from "lucide-react";
import { SiteData, TournamentBracket, TournamentItem } from "@/lib/types";
import { assetUrl } from "@/lib/base-path";
import { createEmptyBracket } from "@/lib/bracket-utils";
import { SmoothScrollProvider } from "./SmoothScroll";

const CARD_W = 240;
const CARD_H = 84;
const GAP_Y = 24;
const CONN_W = 52;
const COL_STEP = CARD_W + CONN_W;
const HEADER_H = 44;
const CHAMP_W = 216;

function HorizontalBracketTree({
  bracket,
  zoom,
}: {
  bracket: TournamentBracket;
  zoom: number;
}) {
  const rounds = bracket.rounds || [];
  const firstRoundCount = rounds[0]?.matches.length || 0;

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
  const finalCenterY =
    layout.centers[finalRoundIdx]?.[0] ?? HEADER_H + CARD_H / 2;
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
          {/* Clean Editorial SVG Connectors */}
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
                      isResolved
                        ? "rgba(255,255,255,0.55)"
                        : "rgba(255,255,255,0.12)"
                    }
                    strokeWidth={1.5}
                    strokeLinejoin="round"
                  />
                );
              });
            })}

            <path
              d={`M ${finalXRight} ${finalCenterY} H ${champX}`}
              stroke={
                bracket.champion ? "#f5c451" : "rgba(255,255,255,0.14)"
              }
              strokeWidth={1.5}
              strokeDasharray={bracket.champion ? undefined : "4 4"}
            />
          </svg>

          {/* Clean Round Headers */}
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
                className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.08]"
              >
                <span
                  className={`text-xs font-semibold truncate ${
                    isFinal ? "text-[#f5c451]" : "text-zinc-300"
                  }`}
                >
                  {round.name}
                </span>
                {round.bestOf && (
                  <span className="text-[11px] font-medium text-zinc-500 shrink-0">
                    {round.bestOf}
                  </span>
                )}
              </div>
            );
          })}

          <div
            style={{
              position: "absolute",
              left: `${champX}px`,
              top: 0,
              width: `${CHAMP_W}px`,
            }}
            className="pb-2 border-b border-white/[0.08] text-xs font-semibold text-[#f5c451]"
          >
            Champion
          </div>

          {/* Match Cards */}
          {rounds.map((round, rIdx) =>
            round.matches.map((match, mIdx) => {
              const centerY = layout.centers[rIdx]?.[mIdx] ?? HEADER_H;
              const top = centerY - CARD_H / 2;
              const left = rIdx * COL_STEP;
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
                  className={`rounded-lg border overflow-hidden flex flex-col justify-center bg-[#11131a] transition ${
                    match.status === "live"
                      ? "border-rose-500/60"
                      : "border-white/[0.08]"
                  }`}
                >
                  {/* Team A */}
                  <div
                    className={`flex-1 flex items-center justify-between gap-2 px-3 border-b border-white/[0.06] ${
                      winA
                        ? "text-white font-semibold"
                        : winB
                          ? "text-zinc-500"
                          : "text-zinc-300"
                    }`}
                  >
                    <span className="text-xs truncate flex items-center gap-2">
                      {match.status === "live" && mIdx >= 0 && (
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
                      )}
                      {match.teamA || "TBD"}
                    </span>
                    <span
                      className={`font-mono text-xs min-w-[20px] text-right ${
                        winA ? "text-[#f5c451] font-bold" : "text-zinc-500"
                      }`}
                    >
                      {match.scoreA ?? "-"}
                    </span>
                  </div>

                  {/* Team B */}
                  <div
                    className={`flex-1 flex items-center justify-between gap-2 px-3 ${
                      winB
                        ? "text-white font-semibold"
                        : winA
                          ? "text-zinc-500"
                          : "text-zinc-300"
                    }`}
                  >
                    <span className="text-xs truncate">
                      {match.teamB || "TBD"}
                    </span>
                    <span
                      className={`font-mono text-xs min-w-[20px] text-right ${
                        winB ? "text-[#f5c451] font-bold" : "text-zinc-500"
                      }`}
                    >
                      {match.scoreB ?? "-"}
                    </span>
                  </div>
                </div>
              );
            })
          )}

          {/* Champion Card */}
          <div
            style={{
              position: "absolute",
              left: `${champX}px`,
              top: `${finalCenterY - 46}px`,
              width: `${CHAMP_W}px`,
              height: "92px",
            }}
            className={`rounded-xl border px-4 flex flex-col justify-center gap-1 ${
              bracket.champion
                ? "border-[#f5c451]/50 bg-[#141310]"
                : "border-white/[0.08] bg-[#11131a]"
            }`}
          >
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#f5c451]">
              <Trophy className="w-3.5 h-3.5" />
              <span>{bracket.champion ? "Winner" : "Grand Champion"}</span>
            </div>
            <div className="font-display text-base font-bold text-white truncate">
              {bracket.champion || "TBD"}
            </div>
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
        className="min-h-screen bg-[#08090d] text-zinc-100"
      >
        {/* Minimal Team Liquid Navbar */}
        <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#08090d]/90 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-8">
              <Link href="/" className="flex items-center gap-2.5 shrink-0">
                {navbarLogo && (
                  <img
                    src={assetUrl(navbarLogo)}
                    alt={data.branding.teamName}
                    className="h-8 w-auto object-contain"
                  />
                )}
                <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white">
                  {data.branding.teamName}
                </span>
              </Link>

              <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
                <Link
                  href="/"
                  className="text-zinc-400 hover:text-white transition"
                >
                  Home
                </Link>
                <Link
                  href="/tournaments"
                  className="text-zinc-400 hover:text-white transition"
                >
                  Tournaments
                </Link>
                <Link href="/bracket" className="text-white">
                  Bracket
                </Link>
                <Link
                  href="/store"
                  className="text-zinc-400 hover:text-white transition"
                >
                  Store
                </Link>
              </nav>
            </div>

            <Link
              href="/tournaments"
              className="rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 px-4 py-2 text-xs sm:text-sm font-semibold transition"
            >
              Daftar Tournament
            </Link>
          </div>
        </header>

        <main className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-20 space-y-8">
          {/* Breadcrumb + Zoom */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <nav className="flex items-center gap-2 text-xs text-zinc-400">
              <Link href="/" className="hover:text-white transition">
                Home
              </Link>
              <span className="text-zinc-600">›</span>
              <Link href="/tournaments" className="hover:text-white transition">
                Tournaments
              </Link>
              <span className="text-zinc-600">›</span>
              <span className="text-zinc-100 font-medium">Bracket</span>
            </nav>

            <div className="inline-flex items-center gap-1 rounded-lg bg-[#11131a] border border-white/[0.08] p-1">
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.max(0.65, +(z - 0.15).toFixed(2)))
                }
                className="p-1.5 rounded text-zinc-300 hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
                aria-label="Perkecil"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-xs font-mono text-zinc-200 min-w-[44px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.min(1.3, +(z + 0.15).toFixed(2)))
                }
                className="p-1.5 rounded text-zinc-300 hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
                aria-label="Perbesar"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Clean Editorial Page Heading */}
          <div className="space-y-1.5 border-b border-white/[0.07] pb-6">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
              {active ? active.title : "Tournament Bracket"}
            </h1>
            <p className="text-sm text-zinc-400">
              {active
                ? `${active.game} · ${active.format} · Prize Pool ${active.prizePool}`
                : "Alur eliminasi tim dari babak awal di sebelah kiri menuju Grand Final di sebelah kanan."}
            </p>

            {tournamentsWithBracket.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pt-4 no-scrollbar">
                {tournamentsWithBracket.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                      t.id === active?.id
                        ? "bg-white text-zinc-950"
                        : "bg-[#11131a] text-zinc-400 hover:text-white"
                    }`}
                  >
                    {t.title}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Frameless Bracket Tree Stage */}
          <div className="pt-2">
            {active?.bracket ? (
              <HorizontalBracketTree bracket={active.bracket} zoom={zoom} />
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-zinc-500">
                  Contoh tampilan bagan 8 tim — aktifkan bagan turnamen resmi
                  melalui Admin → Tournament &amp; Daftar → Bracket Tree.
                </p>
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
