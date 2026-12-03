"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  GitBranch,
  MapPin,
  Ticket,
  Trophy,
  Users,
} from "lucide-react";
import { HomeSectionsConfig, TournamentItem } from "@/lib/types";
import { assetUrl, BASE_PATH } from "@/lib/base-path";
import { ScrollSection } from "./SmoothScroll";
import { LightboxMediaItem } from "./MediaDisplay";

const STATUS_META: Record<
  TournamentItem["status"],
  { label: string; badgeCls: string }
> = {
  open: {
    label: "Open Registration",
    badgeCls:
      "bg-emerald-500/90 text-white border border-emerald-300/60 shadow-sm",
  },
  "coming-soon": {
    label: "Coming Soon",
    badgeCls:
      "bg-amber-400 text-zinc-950 border border-amber-300/80 shadow-sm",
  },
  ongoing: {
    label: "Ongoing",
    badgeCls:
      "bg-[#E11D2E] text-white border border-rose-300/60 shadow-sm",
  },
  closed: {
    label: "Closed",
    badgeCls: "bg-zinc-800/95 text-zinc-300 border border-zinc-600/60",
  },
};

function TournamentGradedEmblem({
  game,
  logoUrl,
}: {
  game: string;
  logoUrl?: string;
}) {
  return (
    <div className="relative flex flex-col items-center justify-center gap-2.5 select-none">
      <div className="relative w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center">
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full blur-xl opacity-55"
          style={{
            background:
              "radial-gradient(circle, rgba(255,92,114,0.75) 0%, rgba(225,29,46,0.35) 55%, transparent 78%)",
          }}
        />
        {logoUrl ? (
          <img
            src={assetUrl(logoUrl)}
            alt={game}
            className="relative z-10 max-w-full max-h-full object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
          />
        ) : (
          <svg
            viewBox="0 0 120 120"
            className="relative z-10 w-full h-full drop-shadow-[0_8px_20px_rgba(0,0,0,0.55)]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient
                id="glShieldGradHome"
                x1="15"
                y1="10"
                x2="105"
                y2="112"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#ff6b7f" />
                <stop offset="45%" stopColor="#e11d2e" />
                <stop offset="100%" stopColor="#4f0711" />
              </linearGradient>
              <linearGradient
                id="glTrophyGradHome"
                x1="36"
                y1="26"
                x2="84"
                y2="88"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="55%" stopColor="#ffe4e8" />
                <stop offset="100%" stopColor="#fda4af" />
              </linearGradient>
            </defs>
            <path
              d="M60 8L102 24V58C102 84.5 83.8 103.8 60 112C36.2 103.8 18 84.5 18 58V24L60 8Z"
              fill="url(#glShieldGradHome)"
              stroke="rgba(255,255,255,0.5)"
              strokeWidth="2.5"
            />
            <path
              d="M44 34H76V49C76 58.2 68.8 65.5 60 65.5C51.2 65.5 44 58.2 44 49V34Z"
              fill="url(#glTrophyGradHome)"
            />
            <path
              d="M44 39H35C35 48 39 53.5 45.5 54.5"
              stroke="url(#glTrophyGradHome)"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              d="M76 39H85C85 48 81 53.5 74.5 54.5"
              stroke="url(#glTrophyGradHome)"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <rect
              x="56.5"
              y="65"
              width="7"
              height="12"
              rx="1.5"
              fill="url(#glTrophyGradHome)"
            />
            <path
              d="M46 82C46 78.7 48.7 76 52 76H68C71.3 76 74 78.7 74 82V84H46V82Z"
              fill="url(#glTrophyGradHome)"
            />
            <path
              d="M60 22L62.2 26.8L67.5 27.3L63.5 30.8L64.7 36L60 33.2L55.3 36L56.5 30.8L52.5 27.3L57.8 26.8L60 22Z"
              fill="#fde68a"
            />
          </svg>
        )}
      </div>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 border border-white/20 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-rose-100">
        {game || "ESPORTS TOURNAMENT"}
      </span>
    </div>
  );
}

/**
 * Compact Tournament Highlight Section on Main Page:
 * Links straight to the dedicated /tournaments registration page so the main page stays clean.
 */
export function TournamentsSection({
  tournaments: rawTournaments,
  homeSections,
}: {
  tournaments: TournamentItem[];
  homeSections: HomeSectionsConfig;
  fallbackWhatsapp?: string;
  onInspectMedia?: (item: LightboxMediaItem) => void;
}) {
  const tournaments = (rawTournaments || []).filter((t) => t.enabled !== false);
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    if (tournaments.length === 0) return;
    fetch(`${BASE_PATH}/api/tournaments?counts=1`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { counts?: Record<string, number> } | null) => {
        if (json?.counts) setCounts(json.counts);
      })
      .catch(() => {});
  }, [tournaments.length]);

  const previewList = tournaments.slice(0, 3);

  return (
    <ScrollSection
      id="tournaments"
      showDivider={true}
      className="py-10 sm:py-16 md:py-20"
    >
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        {previewList.length === 0 ? (
          /* Sleek Partnership-Gradient Register Tournament Banner (right above Scrim Request) */
          <div className="max-w-6xl mx-auto">
            <div className="godlike-sponsor-bg relative overflow-hidden rounded-2xl p-6 sm:p-10 md:p-12 shadow-2xl">
              <div
                className="godlike-sponsor-waves pointer-events-none absolute inset-0"
                aria-hidden="true"
              />
              <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                <div className="md:col-span-8 space-y-4">
                  <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-rose-100">
                    <Trophy className="w-3.5 h-3.5" />
                    {homeSections.tournamentsBadge || "Official Arena"}
                  </span>
                  <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase text-white leading-[0.94]">
                    {homeSections.tournamentsTitleWhite || "REGISTER"}{" "}
                    <span className="text-amber-300">
                      {homeSections.tournamentsTitleAccent || "TOURNAMENT"}
                    </span>
                  </h2>
                  <p className="text-sm sm:text-base text-rose-100/90 leading-relaxed max-w-xl">
                    {homeSections.tournamentsSubtitle ||
                      "Ikuti turnamen resmi Godlike Novus! Daftarkan tim kamu langsung melalui halaman pendaftaran dan pantau status tim secara real-time."}
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <Link
                      href="/tournaments"
                      className="inline-flex items-center gap-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 px-7 py-3.5 text-xs sm:text-sm font-bold uppercase tracking-wider text-zinc-950 shadow-lg transition"
                    >
                      <Ticket className="w-4 h-4" />
                      Daftar Tournament
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      href="/bracket"
                      className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-black/25 hover:bg-black/45 px-5 py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-wider text-white transition"
                    >
                      <GitBranch className="w-4 h-4 text-amber-300" />
                      Lihat Bracket
                    </Link>
                  </div>
                </div>

                <div className="md:col-span-4 flex items-center justify-center">
                  <Link
                    href="/tournaments"
                    className="group rounded-2xl bg-black/25 border border-white/15 p-6 hover:border-amber-300/60 transition"
                  >
                    <TournamentGradedEmblem game="GODLIKE ARENA" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-6 mb-6 sm:mb-9">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-[#E11D2E] mb-1 sm:mb-2">
                  <Trophy className="w-3.5 h-3.5" />
                  {homeSections.tournamentsBadge || "Register Tournament"}
                </span>
                <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase text-white leading-[0.94]">
                  {homeSections.tournamentsTitleWhite || "GODLIKE"}{" "}
                  <span className="godlike-gradient-text">
                    {homeSections.tournamentsTitleAccent || "TOURNAMENTS"}
                  </span>
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-end">
                <Link
                  href="/bracket"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 hover:border-amber-400/60 bg-white/[0.04] px-4 py-2.5 text-xs sm:text-sm font-semibold uppercase tracking-wider text-zinc-100 hover:text-amber-300 transition"
                >
                  <GitBranch className="w-4 h-4 text-amber-300" />
                  Lihat Bracket
                </Link>
                <Link
                  href="/tournaments"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#E11D2E] hover:bg-red-600 px-5 py-2.5 text-xs sm:text-sm font-semibold uppercase tracking-wider text-white transition"
                >
                  <Ticket className="w-4 h-4" />
                  Daftar Tournament
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-4 sm:gap-6">
              {previewList.map((t) => {
                const meta = STATUS_META[t.status] || STATUS_META.open;
                const registeredCount = counts[t.id] || 0;
                const isFull =
                  Boolean(t.maxSlots && t.maxSlots > 0) &&
                  registeredCount >= (t.maxSlots || 0);
                const canRegister = t.status === "open" && !isFull;

                return (
                  <Link
                    key={t.id}
                    href={`/tournaments?id=${encodeURIComponent(t.id)}`}
                    className="godlike-card group w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)] overflow-hidden flex flex-col"
                  >
                    <div className="godlike-sponsor-bg relative aspect-[16/10] w-full overflow-hidden flex items-center justify-center p-4">
                      <div
                        className="godlike-sponsor-waves pointer-events-none absolute inset-0"
                        aria-hidden="true"
                      />
                      {t.posterImage ? (
                        <img
                          src={assetUrl(t.posterImage)}
                          alt={t.title}
                          loading="lazy"
                          decoding="async"
                          className="relative z-10 max-w-full max-h-full w-auto h-auto object-contain rounded drop-shadow-[0_10px_24px_rgba(0,0,0,0.55)] group-hover:scale-[1.03] transition duration-500"
                        />
                      ) : (
                        <div className="relative z-10 group-hover:scale-[1.04] transition duration-500">
                          <TournamentGradedEmblem
                            game={t.game}
                            logoUrl={t.logoImage}
                          />
                        </div>
                      )}
                      <span
                        className={`absolute top-2.5 left-2.5 z-20 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          isFull && t.status === "open"
                            ? STATUS_META.closed.badgeCls
                            : meta.badgeCls
                        }`}
                      >
                        {isFull && t.status === "open"
                          ? "Slot Penuh"
                          : meta.label}
                      </span>
                    </div>

                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-rose-400">
                          <span>{t.game}</span>
                          <span className="text-amber-300">{t.prizePool}</span>
                        </div>
                        <h3 className="font-display text-xl sm:text-2xl font-bold uppercase text-white group-hover:text-[#E11D2E] transition leading-snug break-words">
                          {t.title}
                        </h3>
                        <div className="space-y-1 text-xs text-zinc-400 pt-0.5">
                          {t.date && (
                            <div className="flex items-center gap-2">
                              <Calendar className="w-3.5 h-3.5 text-[#E11D2E] shrink-0" />
                              <span>{t.date}</span>
                            </div>
                          )}
                          {t.location && (
                            <div className="flex items-center gap-2">
                              <MapPin className="w-3.5 h-3.5 text-[#E11D2E] shrink-0" />
                              <span>{t.location}</span>
                            </div>
                          )}
                          {t.maxSlots && t.maxSlots > 0 && (
                            <div className="flex items-center gap-2">
                              <Users className="w-3.5 h-3.5 text-[#E11D2E] shrink-0" />
                              <span>
                                {registeredCount} / {t.maxSlots} Tim Terdaftar
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-white/8 flex items-center justify-between text-xs font-semibold uppercase tracking-wider">
                        <span className="text-zinc-300">
                          {t.entryFee || "GRATIS"}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[#E11D2E] group-hover:translate-x-0.5 transition">
                          <Ticket className="w-3.5 h-3.5" />
                          {canRegister ? "Daftar →" : "Lihat Detail →"}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </div>
    </ScrollSection>
  );
}
