"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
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
    badgeCls: "bg-emerald-500 text-zinc-950",
  },
  "coming-soon": {
    label: "Coming Soon",
    badgeCls: "bg-[#f5c451] text-zinc-950",
  },
  ongoing: {
    label: "Ongoing",
    badgeCls: "bg-[#E11D2E] text-white",
  },
  closed: {
    label: "Closed",
    badgeCls: "bg-zinc-800 text-zinc-300",
  },
};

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
      className="py-12 sm:py-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {previewList.length === 0 ? (
          <div className="godlike-sponsor-bg relative overflow-hidden rounded-2xl p-8 sm:p-12 md:p-14">
            <div
              className="godlike-sponsor-waves pointer-events-none absolute inset-0"
              aria-hidden="true"
            />
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
              <div className="space-y-3 max-w-xl">
                <span className="text-xs font-medium text-rose-200 block">
                  {homeSections.tournamentsBadge || "Godlike Arena"}
                </span>
                <h2 className="font-display text-3xl sm:text-5xl font-bold text-white leading-[1.04]">
                  Community League &amp; Tournaments
                </h2>
                <p className="text-sm sm:text-base text-rose-100/85 leading-relaxed">
                  {homeSections.tournamentsSubtitle ||
                    "Daftarkan dirimu atau tim kamu langsung lewat halaman turnamen resmi Godlike Novus."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/tournaments"
                  className="inline-flex items-center gap-2 rounded-full bg-white hover:bg-zinc-200 active:scale-[0.97] px-7 py-3.5 text-sm font-semibold text-zinc-950 transition"
                >
                  Daftar Tournament
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/bracket"
                  className="inline-flex items-center gap-2 rounded-full bg-black/30 hover:bg-black/50 active:scale-[0.97] border border-white/20 px-6 py-3.5 text-sm font-medium text-white transition"
                >
                  Lihat Bracket
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
                  Tournaments
                </h2>
                {homeSections.tournamentsSubtitle && (
                  <p className="text-sm text-zinc-400 mt-1">
                    {homeSections.tournamentsSubtitle}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-4 text-sm font-semibold">
                <Link
                  href="/bracket"
                  className="text-zinc-400 hover:text-white transition"
                >
                  Bracket
                </Link>
                <Link
                  href="/tournaments"
                  className="inline-flex items-center gap-1.5 text-[#f5c451] hover:text-amber-300 transition"
                >
                  Semua Tournament
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Frameless Editorial Tournament Tiles (Team Liquid Style) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {previewList.map((t) => {
                const meta = STATUS_META[t.status] || STATUS_META.open;
                const registeredCount = counts[t.id] || 0;
                const isFull =
                  Boolean(t.maxSlots && t.maxSlots > 0) &&
                  registeredCount >= (t.maxSlots || 0);

                return (
                  <Link
                    key={t.id}
                    href={`/tournaments?id=${encodeURIComponent(t.id)}`}
                    className="group flex flex-col"
                  >
                    <div className="tl-media-tile aspect-[16/10] w-full flex items-center justify-center p-5">
                      {t.posterImage ? (
                        <img
                          src={assetUrl(t.posterImage)}
                          alt={t.title}
                          loading="lazy"
                          decoding="async"
                          className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg group-hover:scale-[1.03] transition duration-500 ease-out"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-center">
                          {t.logoImage ? (
                            <img
                              src={assetUrl(t.logoImage)}
                              alt={t.game}
                              className="w-16 h-16 object-contain"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-white/[0.06] flex items-center justify-center font-display text-base font-bold text-white">
                              GL
                            </div>
                          )}
                          <span className="text-xs font-medium text-zinc-400">
                            {t.game}
                          </span>
                        </div>
                      )}

                      <span
                        className={`absolute top-3 left-3 z-10 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-wide ${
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

                    <div className="pt-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                        <span>{t.game}</span>
                        <span className="font-semibold text-[#f5c451]">
                          {t.prizePool}
                        </span>
                      </div>

                      <h3 className="font-display text-lg sm:text-xl font-bold text-white group-hover:text-zinc-300 transition leading-snug break-words">
                        {t.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 pt-0.5">
                        {t.date && <span>{t.date}</span>}
                        {t.maxSlots && t.maxSlots > 0 && (
                          <span>
                            · {registeredCount}/{t.maxSlots} terdaftar
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </ScrollSection>
  );
}
