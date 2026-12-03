"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { SiteData } from "@/lib/types";
import { assetUrl } from "@/lib/base-path";
import { SmoothScrollProvider } from "./SmoothScroll";

export function GamesDirectoryClient({ data }: { data: SiteData }) {
  const games = (data.games || []).filter((g) => g.enabled !== false);
  const logoSrc = data.branding?.logoWhite || data.branding?.logoRed || "/logo.png";
  const brandName = data.branding?.teamName || "Godlike Novus";

  const totalMembers = games.reduce((sum, g) => {
    const subs = (g.subTeams || []).filter((st) => st.enabled !== false);
    if (subs.length > 0) {
      return (
        sum +
        subs.reduce(
          (a, st) => a + st.roster.filter((m) => m.enabled !== false).length,
          0
        )
      );
    }
    return sum + g.roster.filter((m) => m.enabled !== false).length;
  }, 0);

  return (
    <SmoothScrollProvider>
      <div className="godlike-crimson-canvas min-h-screen text-zinc-100 overflow-x-clip">
        <div
          className="godlike-sponsor-waves pointer-events-none absolute inset-0 opacity-85"
          aria-hidden="true"
        />

        {/* Minimal Editorial Top Nav */}
        <header className="sticky top-0 z-40 bg-[#140309]/85 backdrop-blur-md border-b border-rose-200/[0.10]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Home</span>
            </Link>

            <Link href="/" className="flex items-center gap-2.5">
              <img
                src={assetUrl(logoSrc)}
                alt={brandName}
                className="w-7 h-7 object-contain"
              />
              <span className="font-display text-sm font-bold tracking-wide text-white hidden sm:inline">
                {brandName}
              </span>
            </Link>

            <div className="flex items-center gap-4 text-xs font-medium">
              <Link
                href="/tournaments"
                className="text-zinc-400 hover:text-white transition"
              >
                Tournaments
              </Link>
              <Link
                href="/store"
                className="text-zinc-400 hover:text-white transition"
              >
                Store
              </Link>
            </div>
          </div>
        </header>

        <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 md:py-20">
          {/* Team Liquid Split Header */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start mb-12 sm:mb-16">
            <div className="lg:col-span-5">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#f5c451] block mb-2">
                Godlike Novus Esports
              </span>
              <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold uppercase tracking-tight text-white leading-[0.94]">
                ALL <span className="text-[#ff6b81]">TEAMS</span>
              </h1>
            </div>
            <div className="lg:col-span-7 lg:pt-6">
              <p className="text-sm sm:text-base text-rose-100/85 leading-relaxed max-w-xl">
                Pilih divisi game untuk melihat daftar tim, profil lengkap pemain,
                pelatih, serta pencapaian resmi Godlike Novus Esports (
                {games.length} divisi · {totalMembers}+ anggota aktif).
              </p>
            </div>
          </div>

          {games.length === 0 ? (
            <div className="rounded-xl bg-[#22060f]/75 border border-rose-200/[0.10] p-12 text-center text-sm text-rose-100/75">
              Belum ada divisi game aktif saat ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {games.map((game, idx) => {
                const subs = (game.subTeams || []).filter(
                  (st) => st.enabled !== false
                );
                const memberCount =
                  subs.length > 0
                    ? subs.reduce(
                        (acc, st) =>
                          acc +
                          st.roster.filter((m) => m.enabled !== false).length,
                        0
                      )
                    : game.roster.filter((m) => m.enabled !== false).length;

                return (
                  <motion.div
                    key={game.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.35,
                      delay: Math.min(idx * 0.05, 0.3),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  >
                    <Link
                      href={`/games/${encodeURIComponent(game.slug || game.id)}`}
                      className="group flex flex-col justify-between rounded-lg bg-[#22060f]/75 hover:bg-[#330916]/90 backdrop-blur-sm border border-rose-200/[0.10] hover:border-rose-200/[0.26] p-6 min-h-[210px] transition-all duration-300 hover:-translate-y-0.5 shadow-[0_12px_32px_rgba(0,0,0,0.28)]"
                    >
                      <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center py-4">
                        {game.logo ? (
                          <img
                            src={assetUrl(game.logo)}
                            alt={game.name}
                            className="h-12 sm:h-14 w-auto max-w-[140px] object-contain transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <span className="font-display text-3xl font-bold uppercase tracking-wider text-white group-hover:text-[#f5c451] transition">
                            {game.shortName || game.name.slice(0, 3)}
                          </span>
                        )}
                        <h2 className="font-display text-base sm:text-lg font-bold text-white tracking-wide">
                          {game.name}
                        </h2>
                      </div>

                      <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-400">
                        <span>
                          {subs.length > 0
                            ? `${subs.length} Tim · ${memberCount} Roster`
                            : `${memberCount} Roster`}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#f5c451] group-hover:translate-x-0.5 transition">
                          Lihat
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </SmoothScrollProvider>
  );
}
