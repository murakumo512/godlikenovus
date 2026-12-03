"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Award, X } from "lucide-react";
import { GameDivision, RosterMember, SiteData } from "@/lib/types";
import { assetUrl } from "@/lib/base-path";
import { collectVisibleMediaList } from "@/lib/media";
import { SmoothScrollProvider, useLockBodyAndLenis } from "./SmoothScroll";
import {
  LightboxMediaItem,
  LinkifiedText,
  MediaCarousel,
  MediaLightbox,
  ModalPortal,
  SmartMedia,
} from "./MediaDisplay";

export function GameDetailClient({
  data,
  game,
}: {
  data: SiteData;
  game: GameDivision;
}) {
  const allGames = (data.games || []).filter((g) => g.enabled !== false);
  const otherGames = allGames.filter((g) => g.id !== game.id);
  const subTeams = (game.subTeams || []).filter((st) => st.enabled !== false);
  const hasSubTeams = subTeams.length > 0;

  const [activeSubTeamId, setActiveSubTeamId] = useState<string>(
    hasSubTeams ? subTeams[0].id : ""
  );
  const [selectedMember, setSelectedMember] = useState<RosterMember | null>(
    null
  );
  const [lightboxItem, setLightboxItem] = useState<LightboxMediaItem | null>(
    null
  );

  useLockBodyAndLenis(Boolean(selectedMember));

  const activeSubTeam = hasSubTeams
    ? subTeams.find((st) => st.id === activeSubTeamId) || subTeams[0]
    : null;

  const currentRoster = (
    activeSubTeam ? activeSubTeam.roster : game.roster
  ).filter((m) => m.enabled !== false);

  const players = currentRoster.filter((m) => !m.isCoach);
  const coaches = currentRoster.filter((m) => m.isCoach);

  const heroBanner =
    activeSubTeam?.bannerImage ||
    activeSubTeam?.logo ||
    game.bannerImage ||
    "";
  const heroMediaList = collectVisibleMediaList(
    activeSubTeam ? activeSubTeam.hiddenImages : game.hiddenImages,
    heroBanner,
    activeSubTeam ? activeSubTeam.bannerImages : game.bannerImages
  );

  const currentDescription =
    activeSubTeam?.description || game.description || "";
  const logoSrc = data.branding?.logoWhite || data.branding?.logoRed || "/logo.png";
  const brandName = data.branding?.teamName || "Godlike Novus";

  const totalMembersAcrossGame = hasSubTeams
    ? subTeams.reduce(
        (acc, st) =>
          acc + st.roster.filter((m) => m.enabled !== false).length,
        0
      )
    : game.roster.filter((m) => m.enabled !== false).length;

  return (
    <SmoothScrollProvider>
      <div className="godlike-crimson-canvas min-h-screen text-zinc-100 overflow-x-clip">
        <div
          className="godlike-sponsor-waves pointer-events-none absolute inset-0 opacity-80"
          aria-hidden="true"
        />

        {/* Minimal Editorial Top Nav */}
        <header className="sticky top-0 z-40 bg-[#140309]/85 backdrop-blur-md border-b border-rose-200/[0.10]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <Link
              href="/games"
              className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Semua Tim</span>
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

        <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 md:py-16 space-y-14 sm:space-y-18">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs text-zinc-500">
            <Link href="/" className="hover:text-zinc-200 transition">
              Home
            </Link>
            <span>/</span>
            <Link href="/games" className="hover:text-zinc-200 transition">
              Teams
            </Link>
            <span>/</span>
            <span className="text-zinc-200 font-medium">{game.name}</span>
          </nav>

          {/* Team Liquid Style Division Hero */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div
              className={
                heroMediaList.length > 0
                  ? "lg:col-span-6 space-y-5"
                  : "lg:col-span-9 space-y-5"
              }
            >
              <div className="flex items-center gap-4">
                {game.logo && (
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-[#22060f]/80 border border-rose-200/[0.12] flex items-center justify-center p-2.5 shrink-0">
                    <img
                      src={assetUrl(game.logo)}
                      alt={game.name}
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                )}
                <div>
                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E11D2E] block">
                    Godlike Novus Division
                  </span>
                  <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-bold uppercase tracking-tight text-white leading-[0.95] mt-1">
                    {game.name}
                  </h1>
                </div>
              </div>

              {currentDescription && (
                <LinkifiedText
                  text={currentDescription}
                  className="text-sm sm:text-base text-zinc-300/90 leading-relaxed max-w-xl"
                />
              )}

              <div className="flex flex-wrap items-center gap-6 pt-2 text-xs sm:text-sm text-zinc-400">
                {hasSubTeams && (
                  <div>
                    <span className="font-display text-xl sm:text-2xl font-bold text-white mr-1.5">
                      {subTeams.length}
                    </span>
                    <span>Tim Aktif</span>
                  </div>
                )}
                <div>
                  <span className="font-display text-xl sm:text-2xl font-bold text-white mr-1.5">
                    {totalMembersAcrossGame}
                  </span>
                  <span>Anggota Roster</span>
                </div>
              </div>
            </div>

            {heroMediaList.length > 0 && (
              <div className="lg:col-span-6">
                <div className="tl-media-tile aspect-[16/10] w-full overflow-hidden">
                  <MediaCarousel
                    items={heroMediaList}
                    alt={activeSubTeam?.name || game.name}
                    fit="contain-ambient"
                    stageClassName="aspect-[16/10]"
                    onInspect={(url, idx) =>
                      setLightboxItem({
                        url,
                        items: heroMediaList,
                        initialIndex: idx,
                        title: activeSubTeam?.name || game.name,
                        caption: game.name,
                      })
                    }
                  />
                </div>
              </div>
            )}
          </section>

          {/* Sub-Teams Selector Bar (if division has multiple squads) */}
          {hasSubTeams && (
            <section className="border-y border-white/[0.07] py-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {subTeams.map((team) => {
                  const isActive = activeSubTeam?.id === team.id;
                  return (
                    <button
                      key={team.id}
                      type="button"
                      onClick={() => setActiveSubTeamId(team.id)}
                      className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                        isActive
                          ? "bg-white text-zinc-950"
                          : "bg-[#22060f]/75 text-rose-100/80 hover:bg-[#330916]/90 hover:text-white border border-rose-200/[0.10]"
                      }`}
                    >
                      {team.name}
                    </button>
                  );
                })}
              </div>
              {activeSubTeam && (
                <span className="text-xs text-zinc-400">
                  {players.length} Pemain
                  {coaches.length > 0 ? ` · ${coaches.length} Coach` : ""}
                </span>
              )}
            </section>
          )}

          {/* Players Grid — Team Liquid Editorial Roster Cards */}
          <section className="space-y-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl sm:text-4xl font-bold uppercase tracking-tight text-white">
                  {activeSubTeam ? activeSubTeam.name : "Roster"}
                </h2>
                <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                  Klik profil pemain untuk melihat detail bio dan pencapaian.
                </p>
              </div>
            </div>

            {players.length === 0 ? (
              <div className="rounded-xl bg-[#22060f]/75 border border-rose-200/[0.10] p-10 text-center text-sm text-rose-100/75">
                Belum ada pemain yang terdaftar pada divisi ini.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                {players.map((member, idx) => (
                  <motion.button
                    key={member.id}
                    type="button"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.3,
                      delay: Math.min(idx * 0.04, 0.25),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    onClick={() => setSelectedMember(member)}
                    className="group text-left cursor-pointer focus:outline-none"
                  >
                    <div className="rounded-lg bg-[#22060f]/75 group-hover:bg-[#330916]/90 backdrop-blur-sm border border-rose-200/[0.10] group-hover:border-rose-200/[0.26] aspect-[4/5] w-full overflow-hidden flex items-center justify-center p-2 transition-all duration-300 shadow-[0_12px_30px_rgba(0,0,0,0.28)]">
                      <SmartMedia
                        src={member.photo}
                        alt={member.ign}
                        fit="contain-ambient"
                        className="w-full h-full rounded-md"
                        imgClassName="transition-transform duration-500 group-hover:scale-[1.03]"
                        mutedLoop
                      />
                    </div>
                    <div className="pt-3 space-y-0.5">
                      <div className="font-display text-base sm:text-xl font-bold text-white group-hover:text-[#f5c451] transition leading-tight">
                        {member.ign}
                      </div>
                      <div className="text-xs font-medium text-zinc-400">
                        {member.role}
                      </div>
                      {member.realName && (
                        <div className="text-[11px] text-zinc-500">
                          {member.realName}
                        </div>
                      )}
                    </div>
                  </motion.button>
                ))}
              </div>
            )}
          </section>

          {/* Coaching Staff (if any) */}
          {coaches.length > 0 && (
            <section className="space-y-6 pt-4 border-t border-white/[0.07]">
              <h2 className="font-display text-xl sm:text-3xl font-bold uppercase tracking-tight text-white">
                Coaching &amp; Staff
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                {coaches.map((coach) => (
                  <button
                    key={coach.id}
                    type="button"
                    onClick={() => setSelectedMember(coach)}
                    className="group text-left cursor-pointer focus:outline-none"
                  >
                    <div className="rounded-lg bg-[#22060f]/75 group-hover:bg-[#330916]/90 backdrop-blur-sm border border-rose-200/[0.10] group-hover:border-rose-200/[0.26] aspect-[4/5] w-full overflow-hidden flex items-center justify-center p-2 transition-all duration-300 shadow-[0_12px_30px_rgba(0,0,0,0.28)]">
                      <SmartMedia
                        src={coach.photo}
                        alt={coach.ign}
                        fit="contain-ambient"
                        className="w-full h-full rounded-md"
                        imgClassName="transition-transform duration-500 group-hover:scale-[1.03]"
                        mutedLoop
                      />
                    </div>
                    <div className="pt-3 space-y-0.5">
                      <div className="font-display text-base sm:text-xl font-bold text-white group-hover:text-[#f5c451] transition leading-tight">
                        {coach.ign}
                      </div>
                      <div className="text-xs font-medium text-[#f5c451]">
                        {coach.role || "Coach"}
                      </div>
                      {coach.realName && (
                        <div className="text-[11px] text-zinc-500">
                          {coach.realName}
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Explore Other Divisions Strip */}
          {otherGames.length > 0 && (
            <section className="space-y-6 pt-8 border-t border-white/[0.07]">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-tight text-white">
                  Divisi Lainnya
                </h2>
                <Link
                  href="/games"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#f5c451] hover:text-amber-300 transition"
                >
                  <span>All teams</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
                {otherGames.map((og) => (
                  <Link
                    key={og.id}
                    href={`/games/${encodeURIComponent(og.slug || og.id)}`}
                    className="group rounded-lg bg-[#22060f]/75 hover:bg-[#330916]/90 backdrop-blur-sm border border-rose-200/[0.10] hover:border-rose-200/[0.26] aspect-[16/9] px-4 py-4 flex flex-col items-center justify-center gap-2.5 text-center transition-all duration-300 hover:-translate-y-0.5"
                  >
                    {og.logo ? (
                      <img
                        src={assetUrl(og.logo)}
                        alt={og.name}
                        className="h-9 sm:h-11 w-auto max-w-[110px] object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <span className="font-display text-xl font-bold uppercase text-white">
                        {og.shortName || og.name.slice(0, 3)}
                      </span>
                    )}
                    <span className="font-display text-xs font-semibold text-zinc-300 group-hover:text-white line-clamp-1">
                      {og.name}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </main>

        {/* Player / Coach Profile Modal */}
        <AnimatePresence>
          {selectedMember && (
            <ModalPortal>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedMember(null)}
                className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 12 }}
                  transition={{ duration: 0.2 }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-[#1a050c] border border-rose-200/[0.14] p-5 sm:p-7"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedMember(null)}
                    className="absolute top-4 right-4 p-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 hover:text-white transition cursor-pointer z-10"
                    aria-label="Tutup"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
                    <div className="sm:col-span-5">
                      {(() => {
                        const photos = collectVisibleMediaList(
                          selectedMember.hiddenImages,
                          selectedMember.photo,
                          selectedMember.images
                        );
                        return (
                          <div className="rounded-lg bg-[#08090d] border border-white/[0.06] aspect-[4/5] overflow-hidden">
                            <MediaCarousel
                              items={photos}
                              alt={selectedMember.ign}
                              fit="contain-ambient"
                              stageClassName="aspect-[4/5]"
                              onInspect={(url, idx) =>
                                setLightboxItem({
                                  url,
                                  items: photos,
                                  initialIndex: idx,
                                  title: selectedMember.ign,
                                  caption: `${selectedMember.role} · ${game.name}`,
                                })
                              }
                            />
                          </div>
                        );
                      })()}
                    </div>

                    <div className="sm:col-span-7 space-y-4 pr-6">
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#f5c451]">
                          {selectedMember.role || (selectedMember.isCoach ? "Coach" : "Player")}
                        </span>
                        <h3 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                          {selectedMember.ign}
                        </h3>
                        {selectedMember.realName && (
                          <p className="text-sm text-zinc-400 mt-0.5">
                            {selectedMember.realName}
                          </p>
                        )}
                      </div>

                      {selectedMember.bio && (
                        <div className="pt-3 border-t border-white/[0.07]">
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                            Profil
                          </div>
                          <LinkifiedText
                            text={selectedMember.bio}
                            className="text-sm text-zinc-300 leading-relaxed"
                          />
                        </div>
                      )}

                      {selectedMember.achievements && (
                        <div className="pt-3 border-t border-white/[0.07]">
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#f5c451] mb-1.5">
                            <Award className="w-3.5 h-3.5" />
                            Prestasi
                          </div>
                          <LinkifiedText
                            text={selectedMember.achievements}
                            className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            </ModalPortal>
          )}
        </AnimatePresence>

        <MediaLightbox
          item={lightboxItem}
          onClose={() => setLightboxItem(null)}
        />
      </div>
    </SmoothScrollProvider>
  );
}
