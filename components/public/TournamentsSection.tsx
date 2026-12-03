"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  Check,
  Copy,
  MapPin,
  MessageCircle,
  Shield,
  Ticket,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { HomeSectionsConfig, TournamentItem } from "@/lib/types";
import { assetUrl, BASE_PATH } from "@/lib/base-path";
import { trackAnalytics } from "@/lib/analytics-client";
import { useHistoryBack } from "@/lib/use-history-back";
import { ScrollSection, useLockBodyAndLenis } from "./SmoothScroll";
import { LightboxMediaItem, LinkifiedText, ModalPortal } from "./MediaDisplay";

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

/**
 * Custom Graded Godlike Partnership Tournament Emblem SVG
 * Crimson-to-Rose-to-White-Gold gradient matching the Partnership wave palette.
 */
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
        {/* Soft crimson-rose ambient aura */}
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
                id="glShieldGrad"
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
                id="glTrophyGrad"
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
              <linearGradient
                id="glRimGrad"
                x1="20"
                y1="12"
                x2="100"
                y2="108"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="rgba(255,255,255,0.85)" />
                <stop offset="50%" stopColor="rgba(255,130,148,0.45)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.2)" />
              </linearGradient>
            </defs>

            {/* Outer Hex-Shield */}
            <path
              d="M60 8L102 24V58C102 84.5 83.8 103.8 60 112C36.2 103.8 18 84.5 18 58V24L60 8Z"
              fill="url(#glShieldGrad)"
              stroke="url(#glRimGrad)"
              strokeWidth="2.5"
            />
            {/* Inner subtle bevel */}
            <path
              d="M60 16L94 29V57C94 79 79.2 95.2 60 102.5C40.8 95.2 26 79 26 57V29L60 16Z"
              fill="rgba(10,10,14,0.28)"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="1.2"
            />
            {/* Trophy Cup */}
            <path
              d="M44 34H76V49C76 58.2 68.8 65.5 60 65.5C51.2 65.5 44 58.2 44 49V34Z"
              fill="url(#glTrophyGrad)"
            />
            {/* Handles */}
            <path
              d="M44 39H35C35 48 39 53.5 45.5 54.5"
              stroke="url(#glTrophyGrad)"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              d="M76 39H85C85 48 81 53.5 74.5 54.5"
              stroke="url(#glTrophyGrad)"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* Stem & Base */}
            <rect
              x="56.5"
              y="65"
              width="7"
              height="12"
              rx="1.5"
              fill="url(#glTrophyGrad)"
            />
            <path
              d="M46 82C46 78.7 48.7 76 52 76H68C71.3 76 74 78.7 74 82V84H46V82Z"
              fill="url(#glTrophyGrad)"
            />
            {/* Crown Star */}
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

export function TournamentsSection({
  tournaments: rawTournaments,
  homeSections,
  fallbackWhatsapp,
  onInspectMedia,
}: {
  tournaments: TournamentItem[];
  homeSections: HomeSectionsConfig;
  fallbackWhatsapp: string;
  onInspectMedia?: (item: LightboxMediaItem) => void;
}) {
  const tournaments = (rawTournaments || []).filter((t) => t.enabled !== false);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [detailItem, setDetailItem] = useState<TournamentItem | null>(null);
  const [registerItem, setRegisterItem] = useState<TournamentItem | null>(null);

  // Registration form state
  const [teamName, setTeamName] = useState("");
  const [captainName, setCaptainName] = useState("");
  const [captainPhone, setCaptainPhone] = useState("");
  const [members, setMembers] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submittedReg, setSubmittedReg] = useState<{
    regCode: string;
    teamName: string;
    captainName: string;
    captainPhone: string;
    members: string;
    notes: string;
    tournament: TournamentItem;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useLockBodyAndLenis(Boolean(detailItem) || Boolean(registerItem));
  useHistoryBack(Boolean(detailItem), () => setDetailItem(null), "trn-detail");
  useHistoryBack(
    Boolean(registerItem),
    () => {
      setRegisterItem(null);
      setSubmittedReg(null);
    },
    "trn-reg"
  );

  useEffect(() => {
    if (tournaments.length === 0) return;
    fetch(`${BASE_PATH}/api/tournaments?counts=1`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { counts?: Record<string, number> } | null) => {
        if (json?.counts) setCounts(json.counts);
      })
      .catch(() => {
        // ignore count fetch error
      });
  }, [tournaments.length]);

  if (tournaments.length === 0) return null;

  const openRegister = (t: TournamentItem) => {
    setDetailItem(null);
    setRegisterItem(t);
    setSubmittedReg(null);
    setErrorMsg("");
    setTeamName("");
    setCaptainName("");
    setCaptainPhone("");
    setMembers("");
    setNotes("");
    setCopied(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registerItem) return;
    setSubmitting(true);
    setErrorMsg("");
    try {
      const res = await fetch(`${BASE_PATH}/api/tournaments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentId: registerItem.id,
          tournamentTitle: registerItem.title,
          game: registerItem.game,
          teamName,
          captainName,
          captainPhone,
          members: members || "-",
          notes: notes || "-",
        }),
      });
      const json = (await res.json()) as {
        registration?: { regCode: string };
        error?: string;
      };
      if (!res.ok || !json.registration) {
        setErrorMsg(json.error || "Gagal mendaftar. Coba lagi.");
        return;
      }
      setSubmittedReg({
        regCode: json.registration.regCode,
        teamName,
        captainName,
        captainPhone,
        members: members || "-",
        notes: notes || "-",
        tournament: registerItem,
      });
      setCounts((prev) => ({
        ...prev,
        [registerItem.id]: (prev[registerItem.id] || 0) + 1,
      }));
      trackAnalytics({
        type: "media",
        mediaKey: `tournament:${registerItem.id}`,
        mediaLabel: `${registerItem.title} (Daftar)`,
        mediaCategory: "Tournament",
      });
    } catch {
      setErrorMsg("Koneksi gagal. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  const openWhatsappConfirm = () => {
    if (!submittedReg) return;
    const rawWa =
      submittedReg.tournament.whatsappContact || fallbackWhatsapp || "";
    const cleanNumber = rawWa.replace(/[^0-9]/g, "");
    if (!cleanNumber) return;
    const lines = [
      "*PENDAFTARAN TOURNAMENT GODLIKE NOVUS*",
      "==============================",
      `Kode Pendaftaran: *${submittedReg.regCode}*`,
      `Tournament: ${submittedReg.tournament.title}`,
      `Game: ${submittedReg.tournament.game}`,
      "------------------------------",
      `Nama Tim: ${submittedReg.teamName}`,
      `Kapten / PIC: ${submittedReg.captainName}`,
      `No. WhatsApp: ${submittedReg.captainPhone}`,
      `Daftar Roster / IGN:\n${submittedReg.members}`,
      `Catatan: ${submittedReg.notes}`,
      "==============================",
      "Mohon konfirmasi pendaftaran tim kami. Terima kasih!",
    ];
    window.open(
      `https://wa.me/${cleanNumber}?text=${encodeURIComponent(
        lines.join("\n")
      )}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <ScrollSection
      id="tournaments"
      showDivider={true}
      className="py-10 sm:py-16 md:py-20"
    >
      {/* Partnership-Inspired Crimson Wave Section Header */}
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 mb-6 sm:mb-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-[#E11D2E] mb-1 sm:mb-2">
              <Trophy className="w-3.5 h-3.5" />
              {homeSections.tournamentsBadge || "Official Arena"}
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase text-white leading-[0.94]">
              {homeSections.tournamentsTitleWhite || "GODLIKE"}{" "}
              <span className="godlike-gradient-text">
                {homeSections.tournamentsTitleAccent || "TOURNAMENTS"}
              </span>
            </h2>
          </div>
          {homeSections.tournamentsSubtitle && (
            <p className="text-zinc-400 text-xs sm:text-sm max-w-md sm:text-right leading-relaxed">
              {homeSections.tournamentsSubtitle}
            </p>
          )}
        </div>
      </div>

      {/* Tournament Cards Grid */}
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap justify-center gap-4 sm:gap-6">
          {tournaments.map((t) => {
            const meta = STATUS_META[t.status] || STATUS_META.open;
            const registeredCount = counts[t.id] || 0;
            const isFull =
              Boolean(t.maxSlots && t.maxSlots > 0) &&
              registeredCount >= (t.maxSlots || 0);
            const canRegister = t.status === "open" && !isFull;

            return (
              <article
                key={t.id}
                className="godlike-card group w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)] overflow-hidden flex flex-col"
              >
                {/* Top Visual Stage: Partnership Crimson Gradient + Contour Waves + Graded Logo/Poster */}
                <div
                  onClick={() => {
                    if (t.posterImage && onInspectMedia) {
                      onInspectMedia({
                        url: t.posterImage,
                        items: [t.posterImage],
                        initialIndex: 0,
                        title: t.title,
                        caption: `${t.game} · ${t.date} · Prize Pool ${t.prizePool}`,
                      });
                    } else {
                      setDetailItem(t);
                    }
                  }}
                  className="godlike-sponsor-bg relative aspect-[16/10] w-full overflow-hidden flex items-center justify-center p-4 cursor-pointer"
                >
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

                  {/* Top Left Status Pill */}
                  <span
                    className={`absolute top-2.5 left-2.5 z-20 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      isFull && t.status === "open"
                        ? STATUS_META.closed.badgeCls
                        : meta.badgeCls
                    }`}
                  >
                    {isFull && t.status === "open" ? "Slot Penuh" : meta.label}
                  </span>

                  {/* Top Right Custom Logo Badge (if poster + logo both provided) */}
                  {t.posterImage && t.logoImage && (
                    <div className="absolute top-2.5 right-2.5 z-20 w-9 h-9 rounded-lg bg-black/70 border border-white/20 p-1 flex items-center justify-center">
                      <img
                        src={assetUrl(t.logoImage)}
                        alt=""
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>
                  )}
                </div>

                {/* Card Body */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-rose-400">
                      <span>{t.game}</span>
                      {t.format && (
                        <span className="text-zinc-400">{t.format}</span>
                      )}
                    </div>

                    <h3 className="font-display text-xl sm:text-2xl font-bold uppercase text-white leading-snug break-words">
                      {t.title}
                    </h3>

                    {/* Key Tournament Specs */}
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="rounded-lg border border-white/8 bg-white/[0.03] px-2.5 py-2">
                        <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                          Prize Pool
                        </span>
                        <span className="block text-xs sm:text-sm font-bold text-amber-300 mt-0.5 break-words">
                          {t.prizePool || "-"}
                        </span>
                      </div>
                      <div className="rounded-lg border border-white/8 bg-white/[0.03] px-2.5 py-2">
                        <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                          Biaya Daftar
                        </span>
                        <span className="block text-xs sm:text-sm font-bold text-white mt-0.5 break-words">
                          {t.entryFee || "GRATIS"}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-1 text-xs text-zinc-300">
                      {t.date && (
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-[#E11D2E] shrink-0" />
                          <span className="break-words">{t.date}</span>
                        </div>
                      )}
                      {t.location && (
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#E11D2E] shrink-0" />
                          <span className="break-words">{t.location}</span>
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

                  {/* Action Buttons */}
                  <div className="pt-3 border-t border-white/8 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openRegister(t)}
                      disabled={!canRegister}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#E11D2E] hover:bg-red-600 disabled:bg-zinc-800 disabled:text-zinc-500 px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition cursor-pointer"
                    >
                      <Ticket className="w-3.5 h-3.5" />
                      {canRegister
                        ? "Daftar Sekarang"
                        : isFull
                          ? "Slot Penuh"
                          : meta.label}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailItem(t)}
                      className="rounded-lg border border-white/15 hover:border-white/35 bg-white/[0.03] px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-200 hover:text-white transition cursor-pointer"
                    >
                      Detail
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Tournament Detail & Rules Modal */}
      <AnimatePresence>
        {detailItem && (
          <ModalPortal>
            <motion.div
              role="dialog"
              aria-modal="true"
              data-lenis-prevent
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setDetailItem(null)}
              className="fixed inset-0 h-[100dvh] z-[80] bg-black/90 p-2.5 sm:p-5 flex items-center justify-center"
            >
              <motion.div
                data-lenis-prevent
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 8 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-2xl max-h-[84dvh] sm:max-h-[90dvh] overflow-y-auto overscroll-contain rounded-2xl border border-white/12 bg-[#0e0e11] shadow-2xl"
              >
                <div className="godlike-sponsor-bg relative p-5 sm:p-6 overflow-hidden">
                  <div
                    className="godlike-sponsor-waves pointer-events-none absolute inset-0"
                    aria-hidden="true"
                  />
                  <div className="relative z-10 flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-rose-200">
                        {detailItem.game} · {detailItem.format}
                      </span>
                      <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white mt-1 leading-tight">
                        {detailItem.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetailItem(null)}
                      className="p-1.5 rounded-full bg-black/35 text-white hover:bg-black/60 transition cursor-pointer shrink-0"
                      aria-label="Tutup"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="p-5 pb-10 sm:p-6 space-y-5">
                  {detailItem.posterImage && (
                    <div className="rounded-xl bg-black border border-white/10 overflow-hidden flex items-center justify-center p-2">
                      <img
                        src={assetUrl(detailItem.posterImage)}
                        alt={detailItem.title}
                        className="max-h-[45dvh] max-w-full w-auto h-auto object-contain"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="rounded-lg border border-white/10 bg-zinc-900/70 p-3">
                      <span className="block text-[10px] uppercase text-zinc-500">
                        Prize Pool
                      </span>
                      <span className="block text-sm font-bold text-amber-300 mt-0.5">
                        {detailItem.prizePool || "-"}
                      </span>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-zinc-900/70 p-3">
                      <span className="block text-[10px] uppercase text-zinc-500">
                        Biaya Daftar
                      </span>
                      <span className="block text-sm font-bold text-white mt-0.5">
                        {detailItem.entryFee || "GRATIS"}
                      </span>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-zinc-900/70 p-3">
                      <span className="block text-[10px] uppercase text-zinc-500">
                        Tanggal
                      </span>
                      <span className="block text-xs font-semibold text-zinc-200 mt-0.5">
                        {detailItem.date || "-"}
                      </span>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-zinc-900/70 p-3">
                      <span className="block text-[10px] uppercase text-zinc-500">
                        Lokasi
                      </span>
                      <span className="block text-xs font-semibold text-zinc-200 mt-0.5">
                        {detailItem.location || "Online"}
                      </span>
                    </div>
                  </div>

                  {detailItem.description && (
                    <div className="space-y-1.5">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Deskripsi
                      </h4>
                      <LinkifiedText
                        text={detailItem.description}
                        className="text-sm text-zinc-200 leading-relaxed"
                      />
                    </div>
                  )}

                  {detailItem.rules && (
                    <div className="space-y-1.5 rounded-xl border border-white/10 bg-zinc-900/60 p-4">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-[#E11D2E] flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5" />
                        Peraturan &amp; Ketentuan
                      </h4>
                      <LinkifiedText
                        text={detailItem.rules}
                        className="text-xs sm:text-sm text-zinc-300 leading-relaxed"
                      />
                    </div>
                  )}

                  {detailItem.status === "open" && (
                    <button
                      type="button"
                      onClick={() => openRegister(detailItem)}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#E11D2E] hover:bg-red-600 py-3.5 text-sm font-semibold uppercase tracking-wider text-white transition cursor-pointer"
                    >
                      <Ticket className="w-4 h-4" />
                      Daftar Tournament Ini
                    </button>
                  )}
                </div>
              </motion.div>
            </motion.div>
          </ModalPortal>
        )}
      </AnimatePresence>

      {/* Tournament Registration Form Modal */}
      <AnimatePresence>
        {registerItem && (
          <ModalPortal>
            <motion.div
              role="dialog"
              aria-modal="true"
              data-lenis-prevent
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => {
                setRegisterItem(null);
                setSubmittedReg(null);
              }}
              className="fixed inset-0 h-[100dvh] z-[80] bg-black/90 p-2.5 sm:p-5 flex items-center justify-center"
            >
              <motion.div
                data-lenis-prevent
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 8 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-lg max-h-[84dvh] sm:max-h-[90dvh] overflow-y-auto overscroll-contain rounded-2xl border border-white/12 bg-[#0e0e11] shadow-2xl"
              >
                <div className="godlike-sponsor-bg relative px-5 py-4 overflow-hidden">
                  <div
                    className="godlike-sponsor-waves pointer-events-none absolute inset-0"
                    aria-hidden="true"
                  />
                  <div className="relative z-10 flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-rose-100">
                        <Trophy className="w-3.5 h-3.5" /> Pendaftaran Tournament
                      </span>
                      <h3 className="font-display text-xl sm:text-2xl font-bold uppercase text-white leading-tight mt-0.5">
                        {registerItem.title}
                      </h3>
                      <p className="text-xs text-rose-100/90 mt-0.5">
                        {registerItem.game} · {registerItem.entryFee || "GRATIS"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setRegisterItem(null);
                        setSubmittedReg(null);
                      }}
                      className="p-1.5 rounded-full bg-black/35 text-white hover:bg-black/60 transition cursor-pointer shrink-0"
                      aria-label="Tutup"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="p-5 pb-10 sm:p-6">
                  {submittedReg ? (
                    <div className="space-y-4 text-center">
                      <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-300">
                        <Check className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="font-display text-2xl font-bold uppercase text-white">
                          Pendaftaran Berhasil!
                        </h4>
                        <p className="text-xs text-zinc-400 mt-1">
                          Simpan kode pendaftaran di bawah untuk cek status di
                          menu <strong>Cek Status → Status Tournament</strong>.
                        </p>
                      </div>

                      <div className="rounded-xl border border-white/12 bg-zinc-900/80 p-4 flex items-center justify-between gap-3">
                        <div className="text-left">
                          <span className="block text-[10px] uppercase tracking-wider text-zinc-400">
                            Kode Pendaftaran
                          </span>
                          <span className="font-mono text-lg font-bold text-white">
                            {submittedReg.regCode}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(
                              submittedReg.regCode
                            );
                            setCopied(true);
                            setTimeout(() => setCopied(false), 2000);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-2 text-xs font-semibold text-white transition cursor-pointer"
                        >
                          {copied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              Disalin
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              Salin
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex flex-col gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={openWhatsappConfirm}
                          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#E11D2E] hover:bg-red-600 py-3 text-xs sm:text-sm font-semibold uppercase tracking-wider text-white transition cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4" />
                          Konfirmasi via WhatsApp Panitia
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRegisterItem(null);
                            setSubmittedReg(null);
                          }}
                          className="w-full rounded-lg border border-white/15 py-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-300 hover:text-white transition cursor-pointer"
                        >
                          Tutup
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                      {errorMsg && (
                        <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                          {errorMsg}
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                          Nama Tim / Peserta *
                        </label>
                        <input
                          type="text"
                          required
                          value={teamName}
                          onChange={(e) => setTeamName(e.target.value)}
                          placeholder="Contoh: Godlike Academy"
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#E11D2E] focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                            Nama Kapten / PIC *
                          </label>
                          <input
                            type="text"
                            required
                            value={captainName}
                            onChange={(e) => setCaptainName(e.target.value)}
                            placeholder="Nama lengkap / IGN"
                            className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#E11D2E] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                            No. WhatsApp Kapten *
                          </label>
                          <input
                            type="tel"
                            required
                            value={captainPhone}
                            onChange={(e) => setCaptainPhone(e.target.value)}
                            placeholder="0812xxxxxxxx"
                            className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#E11D2E] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                          Daftar Player &amp; ID Game (Opsional / Tim)
                        </label>
                        <textarea
                          rows={4}
                          value={members}
                          onChange={(e) => setMembers(e.target.value)}
                          placeholder={
                            "1. IGN Player 1 (ID)\n2. IGN Player 2 (ID)\n3. IGN Player 3 (ID)\n4. IGN Player 4 (ID)\n5. IGN Player 5 (ID)"
                          }
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3.5 py-2 text-sm text-white placeholder-zinc-500 focus:border-[#E11D2E] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                          Catatan Tambahan (Opsional)
                        </label>
                        <input
                          type="text"
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Asal komunitas / jadwal preferensi / dll"
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#E11D2E] focus:outline-none"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#E11D2E] hover:bg-red-600 disabled:opacity-60 py-3.5 text-sm font-semibold uppercase tracking-wider text-white transition cursor-pointer"
                      >
                        <Trophy className="w-4 h-4" />
                        {submitting
                          ? "Mengirim Pendaftaran..."
                          : "Kirim Pendaftaran"}
                      </button>
                    </form>
                  )}
                </div>
              </motion.div>
            </motion.div>
          </ModalPortal>
        )}
      </AnimatePresence>
    </ScrollSection>
  );
}
