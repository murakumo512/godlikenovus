"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Loader2,
  MessageCircle,
  Trash2,
  Upload,
} from "lucide-react";
import {
  SiteData,
  TournamentItem,
  TournamentProofRequirement,
} from "@/lib/types";
import { assetUrl, BASE_PATH } from "@/lib/base-path";
import { trackAnalytics } from "@/lib/analytics-client";
import {
  LightboxMediaItem,
  LinkifiedText,
  MediaLightbox,
} from "./MediaDisplay";
import { OrderStatusModal } from "./OrderStatusModal";
import { SmoothScrollProvider } from "./SmoothScroll";

const DEFAULT_SOLO_ROLES = [
  "Midlane",
  "Jungle",
  "Clashlane",
  "Roam",
  "Farmlane",
];

const DEFAULT_SOLO_AGREEMENTS = [
  "Saya siap dikeluarkan dari grup Godlike apabila melakukan ninja.",
  "Saya siap dikeluarkan apabila membuat drama di dalam komunitas.",
];

const DEFAULT_SOLO_PROOFS: TournamentProofRequirement[] = [
  {
    id: "ss-guild",
    label: "Bukti Join Guild In-Game Godlike",
    helper: "Kode Guild In-Game: 184913",
    required: true,
  },
  {
    id: "ss-tiktok-jma",
    label: "Bukti Follow TikTok JMA",
    helper: "Format JPG/PNG, maks. 10 MB",
    required: true,
  },
  {
    id: "ss-tiktok-godlike",
    label: "Bukti Follow TikTok Godlikenovus",
    helper: "Format JPG/PNG, maks. 10 MB",
    required: true,
  },
];

const STATUS_META: Record<
  TournamentItem["status"],
  { label: string; dotCls: string; textCls: string }
> = {
  open: {
    label: "Open Registration",
    dotCls: "bg-emerald-400",
    textCls: "text-emerald-400",
  },
  "coming-soon": {
    label: "Coming Soon",
    dotCls: "bg-amber-400",
    textCls: "text-amber-300",
  },
  ongoing: {
    label: "Ongoing",
    dotCls: "bg-rose-500",
    textCls: "text-rose-400",
  },
  closed: {
    label: "Registration Closed",
    dotCls: "bg-zinc-500",
    textCls: "text-zinc-400",
  },
};

function formatSentenceLabel(raw: string): string {
  const trimmed = raw.trim();
  // Keep short acronyms / mixed case as-is; soften screaming long ALL-CAPS labels
  if (trimmed.length > 14 && trimmed === trimmed.toUpperCase()) {
    return trimmed
      .toLowerCase()
      .replace(/(^\w|\s\w)/g, (m) => m.toUpperCase())
      .replace(/\bSs\b/g, "Screenshot")
      .replace(/\bJma\b/g, "JMA")
      .replace(/\bWa\b/g, "WA")
      .replace(/\bUid\b/g, "UID");
  }
  return trimmed;
}

export function TournamentsPageClient({
  data,
  initialTournamentId = "",
}: {
  data: SiteData;
  initialTournamentId?: string;
}) {
  const tournaments = (data.tournaments || []).filter(
    (t) => t.enabled !== false
  );
  const defaultSelected =
    tournaments.find((t) => t.id === initialTournamentId) ||
    tournaments.find((t) => t.status === "open") ||
    tournaments[0] ||
    null;

  const [selectedId, setSelectedId] = useState<string>(
    defaultSelected?.id || ""
  );
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [lightboxItem, setLightboxItem] = useState<LightboxMediaItem | null>(
    null
  );
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<"desc" | "rules" | null>(
    "desc"
  );

  // Team form state
  const [teamName, setTeamName] = useState("");
  const [captainName, setCaptainName] = useState("");
  const [captainPhone, setCaptainPhone] = useState("");
  const [members, setMembers] = useState("");
  const [notes, setNotes] = useState("");

  // Solo form state
  const [nickname, setNickname] = useState("");
  const [uid, setUid] = useState("");
  const [role1, setRole1] = useState("");
  const [role2, setRole2] = useState("");
  const [agreedMap, setAgreedMap] = useState<Record<number, boolean>>({});
  const [proofUrls, setProofUrls] = useState<Record<string, string>>({});
  const [uploadingProofId, setUploadingProofId] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const [submittedReg, setSubmittedReg] = useState<{
    regCode: string;
    isSolo: boolean;
    teamName: string;
    captainName: string;
    captainPhone: string;
    nickname?: string;
    uid?: string;
    role1?: string;
    role2?: string;
    members: string;
    notes: string;
    proofCount: number;
    tournament: TournamentItem;
  } | null>(null);

  const active =
    tournaments.find((t) => t.id === selectedId) || tournaments[0] || null;
  const isSoloMode = active?.registrationType === "solo";

  const rolesList =
    active?.roles && active.roles.length > 0
      ? active.roles
      : DEFAULT_SOLO_ROLES;
  const agreementsList =
    active?.agreements && active.agreements.length > 0
      ? active.agreements
      : DEFAULT_SOLO_AGREEMENTS;
  const proofRequirements =
    active?.proofUploads && active.proofUploads.length > 0
      ? active.proofUploads
      : DEFAULT_SOLO_PROOFS;

  useEffect(() => {
    fetch(`${BASE_PATH}/api/tournaments?counts=1`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { counts?: Record<string, number> } | null) => {
        if (json?.counts) setCounts(json.counts);
      })
      .catch(() => {});
  }, []);

  const resetForm = () => {
    setSubmittedReg(null);
    setErrorMsg("");
    setTeamName("");
    setCaptainName("");
    setCaptainPhone("");
    setMembers("");
    setNotes("");
    setNickname("");
    setUid("");
    setRole1("");
    setRole2("");
    setAgreedMap({});
    setProofUrls({});
  };

  const navbarLogo = data.branding.navbarLogo || data.branding.logoWhite;
  const siteTheme = data.branding.siteTheme || "dark-crimson";
  const fallbackWa =
    data.contact.whatsappNumber || data.branding.whatsappNumber;

  const registeredCount = active ? counts[active.id] || 0 : 0;
  const isFull =
    Boolean(active?.maxSlots && active.maxSlots > 0) &&
    registeredCount >= (active?.maxSlots || 0);
  const canRegister = active?.status === "open" && !isFull;

  const handleUploadProof = async (proofId: string, file: File) => {
    setUploadingProofId(proofId);
    setErrorMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${BASE_PATH}/api/tournaments/upload`, {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        setErrorMsg(json.error || "Gagal mengunggah screenshot.");
        return;
      }
      setProofUrls((prev) => ({ ...prev, [proofId]: json.url! }));
    } catch {
      setErrorMsg("Gagal mengunggah screenshot. Periksa koneksi internet.");
    } finally {
      setUploadingProofId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    setErrorMsg("");

    if (isSoloMode) {
      if (!role1 || !role2) {
        setErrorMsg("Pilih Role 1 dan Role 2 terlebih dahulu.");
        return;
      }
      for (let i = 0; i < agreementsList.length; i++) {
        if (!agreedMap[i]) {
          setErrorMsg("Centang seluruh pernyataan komitmen sebelum mengirim.");
          return;
        }
      }
      for (const req of proofRequirements) {
        if (req.required !== false && !proofUrls[req.id]) {
          setErrorMsg(
            `Lampirkan screenshot: ${formatSentenceLabel(req.label)}`
          );
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      const proofsPayload = isSoloMode
        ? proofRequirements
            .filter((r) => Boolean(proofUrls[r.id]))
            .map((r) => ({ label: r.label, url: proofUrls[r.id] }))
        : undefined;

      const res = await fetch(`${BASE_PATH}/api/tournaments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentId: active.id,
          tournamentTitle: active.title,
          game: active.game,
          registrationType: isSoloMode ? "solo" : "team",
          teamName: isSoloMode ? nickname || captainName : teamName,
          captainName,
          captainPhone,
          nickname: isSoloMode ? nickname : undefined,
          uid: isSoloMode ? uid : undefined,
          role1: isSoloMode ? role1 : undefined,
          role2: isSoloMode ? role2 : undefined,
          agreementsAccepted: isSoloMode ? agreementsList : undefined,
          proofs: proofsPayload,
          members: isSoloMode
            ? `Nickname: ${nickname} | UID: ${uid} | Role 1: ${role1} | Role 2: ${role2}`
            : members || "-",
          notes: notes || "-",
        }),
      });
      const json = (await res.json()) as {
        registration?: { regCode: string };
        error?: string;
      };
      if (!res.ok || !json.registration) {
        setErrorMsg(json.error || "Gagal mengirim pendaftaran.");
        return;
      }
      setSubmittedReg({
        regCode: json.registration.regCode,
        isSolo: isSoloMode,
        teamName: isSoloMode ? nickname || captainName : teamName,
        captainName,
        captainPhone,
        nickname,
        uid,
        role1,
        role2,
        members: members || "-",
        notes: notes || "-",
        proofCount: proofsPayload?.length || 0,
        tournament: active,
      });
      setCounts((prev) => ({
        ...prev,
        [active.id]: (prev[active.id] || 0) + 1,
      }));
      trackAnalytics({
        type: "media",
        mediaKey: `tournament:${active.id}`,
        mediaLabel: `${active.title} (Daftar)`,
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
    const rawWa = submittedReg.tournament.whatsappContact || fallbackWa || "";
    const cleanNumber = rawWa.replace(/[^0-9]/g, "");
    if (!cleanNumber) return;

    const lines = submittedReg.isSolo
      ? [
          "*PENDAFTARAN SOLO TOURNAMENT GODLIKE NOVUS*",
          "==============================",
          `Kode Pendaftaran: *${submittedReg.regCode}*`,
          `Event: ${submittedReg.tournament.title}`,
          `Game: ${submittedReg.tournament.game}`,
          "------------------------------",
          `Nama Player: ${submittedReg.captainName}`,
          `Nickname: ${submittedReg.nickname || "-"}`,
          `No UID: ${submittedReg.uid || "-"}`,
          `No. WA Aktif: ${submittedReg.captainPhone}`,
          `Role 1: ${submittedReg.role1 || "-"}`,
          `Role 2: ${submittedReg.role2 || "-"}`,
          `Bukti SS Terupload: ${submittedReg.proofCount} file`,
          "==============================",
          "Mohon verifikasi pendaftaran saya. Terima kasih!",
        ]
      : [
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
    <SmoothScrollProvider>
      <div
        data-site-theme={siteTheme}
        className="min-h-screen bg-[#08090d] text-zinc-100"
      >
        {/* Minimal Team Liquid-Style Editorial Navbar */}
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
                <Link href="/tournaments" className="text-white">
                  Tournaments
                </Link>
                <Link
                  href={
                    active
                      ? `/bracket?id=${encodeURIComponent(active.id)}`
                      : "/bracket"
                  }
                  className="text-zinc-400 hover:text-white transition"
                >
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

            <div className="flex items-center gap-2.5">
              <Link
                href={
                  active
                    ? `/bracket?id=${encodeURIComponent(active.id)}`
                    : "/bracket"
                }
                className="md:hidden rounded-lg bg-white/[0.05] hover:bg-white/[0.1] px-3 py-1.5 text-xs font-medium text-zinc-200 transition"
              >
                Bracket
              </Link>
              <button
                type="button"
                onClick={() => setStatusModalOpen(true)}
                className="rounded-lg bg-white/[0.06] hover:bg-white/[0.12] px-3.5 py-2 text-xs sm:text-sm font-medium text-zinc-100 transition cursor-pointer"
              >
                Cek Status
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-20 space-y-8">
          {/* Clean Breadcrumb (Team Liquid Product/Event Page Style) */}
          <nav className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <Link href="/" className="hover:text-white transition">
              Home
            </Link>
            <span className="text-zinc-600">›</span>
            <span className="text-zinc-300">Tournaments</span>
            {active && (
              <>
                <span className="text-zinc-600">›</span>
                <span className="text-zinc-100 font-medium truncate max-w-[260px] sm:max-w-md">
                  {active.title}
                </span>
              </>
            )}
          </nav>

          {tournaments.length === 0 ? (
            <div className="py-20 text-center space-y-4 border-y border-white/[0.06]">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Belum Ada Tournament Aktif
              </h1>
              <p className="text-sm text-zinc-400 max-w-md mx-auto">
                Jadwal turnamen berikutnya akan segera diumumkan di halaman ini.
              </p>
              <div className="pt-2">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 px-5 py-2.5 text-sm font-semibold transition"
                >
                  Kembali ke Beranda
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Clean Team Liquid Pill Selector when > 1 tournament */}
              {tournaments.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar border-b border-white/[0.06]">
                  {tournaments.map((t) => {
                    const isSel = t.id === active?.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(t.id);
                          resetForm();
                        }}
                        className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                          isSel
                            ? "bg-white text-zinc-950"
                            : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
                        }`}
                      >
                        {t.title}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Editorial 2-Column Layout (Zero Nested Card Clutter) */}
              {active && (
                <motion.div
                  key={active.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start"
                >
                  {/* Left: Poster Showcase + Hairline Specs + Accordions */}
                  <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
                    {/* Frameless Matte Studio Tile */}
                    <div
                      onClick={() => {
                        if (active.posterImage) {
                          setLightboxItem({
                            url: active.posterImage,
                            items: [active.posterImage],
                            initialIndex: 0,
                            title: active.title,
                            caption: `${active.game} · ${active.date}`,
                          });
                        }
                      }}
                      className={`tl-media-tile aspect-[4/4.2] w-full flex items-center justify-center p-5 sm:p-7 ${
                        active.posterImage ? "cursor-zoom-in" : ""
                      }`}
                    >
                      {active.posterImage ? (
                        <img
                          src={assetUrl(active.posterImage)}
                          alt={active.title}
                          className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg transition duration-500 hover:scale-[1.02]"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-3 text-center">
                          {active.logoImage ? (
                            <img
                              src={assetUrl(active.logoImage)}
                              alt={active.game}
                              className="w-24 h-24 object-contain"
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-2xl bg-white/[0.05] flex items-center justify-center font-display text-xl font-bold text-white">
                              GL
                            </div>
                          )}
                          <span className="text-sm font-medium text-zinc-400">
                            {active.game}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Title + Status */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs font-medium">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            (STATUS_META[active.status] || STATUS_META.open)
                              .dotCls
                          }`}
                        />
                        <span
                          className={
                            (STATUS_META[active.status] || STATUS_META.open)
                              .textCls
                          }
                        >
                          {isFull
                            ? "Slot Penuh"
                            : (STATUS_META[active.status] || STATUS_META.open)
                                .label}
                        </span>
                        <span className="text-zinc-600">·</span>
                        <span className="text-zinc-400">{active.game}</span>
                      </div>

                      <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-snug">
                        {active.title}
                      </h1>
                    </div>

                    {/* Clean Hairline Spec List (No Box Clutter) */}
                    <div className="divide-y divide-white/[0.07] border-y border-white/[0.07] text-sm">
                      <div className="py-3 flex items-center justify-between gap-4">
                        <span className="text-zinc-400">Prize Pool</span>
                        <span className="font-semibold text-[#f5c451]">
                          {active.prizePool || "-"}
                        </span>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4">
                        <span className="text-zinc-400">Biaya Pendaftaran</span>
                        <span className="font-semibold text-white">
                          {active.entryFee || "Gratis"}
                        </span>
                      </div>
                      {active.format && (
                        <div className="py-3 flex items-center justify-between gap-4">
                          <span className="text-zinc-400">Format</span>
                          <span className="text-zinc-200 text-right">
                            {active.format}
                          </span>
                        </div>
                      )}
                      {active.date && (
                        <div className="py-3 flex items-center justify-between gap-4">
                          <span className="text-zinc-400">Jadwal</span>
                          <span className="text-zinc-200 text-right">
                            {active.date}
                          </span>
                        </div>
                      )}
                      {active.location && (
                        <div className="py-3 flex items-center justify-between gap-4">
                          <span className="text-zinc-400">Lokasi</span>
                          <span className="text-zinc-200 text-right">
                            {active.location}
                          </span>
                        </div>
                      )}
                      {active.maxSlots && active.maxSlots > 0 && (
                        <div className="py-3 flex items-center justify-between gap-4">
                          <span className="text-zinc-400">Peserta Terdaftar</span>
                          <span className="text-zinc-200 font-medium">
                            {registeredCount} / {active.maxSlots}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Team Liquid-style Clean Accordions */}
                    <div className="divide-y divide-white/[0.07] border-b border-white/[0.07]">
                      {active.description && (
                        <div>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenAccordion((v) =>
                                v === "desc" ? null : "desc"
                              )
                            }
                            className="w-full py-3.5 flex items-center justify-between text-sm font-semibold text-white cursor-pointer"
                          >
                            <span>Detail Event</span>
                            <ChevronDown
                              className={`w-4 h-4 text-zinc-400 transition-transform duration-200 ${
                                openAccordion === "desc" ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                          <AnimatePresence initial={false}>
                            {openAccordion === "desc" && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.25 }}
                                className="overflow-hidden"
                              >
                                <div className="pb-4">
                                  <LinkifiedText
                                    text={active.description}
                                    className="text-sm text-zinc-400 leading-relaxed"
                                  />
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )}

                      {active.rules && (
                        <div>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenAccordion((v) =>
                                v === "rules" ? null : "rules"
                              )
                            }
                            className="w-full py-3.5 flex items-center justify-between text-sm font-semibold text-white cursor-pointer"
                          >
                            <span>Peraturan &amp; Ketentuan</span>
                            <ChevronDown
                              className={`w-4 h-4 text-zinc-400 transition-transform duration-200 ${
                                openAccordion === "rules" ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                          <AnimatePresence initial={false}>
                            {openAccordion === "rules" && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.25 }}
                                className="overflow-hidden"
                              >
                                <div className="pb-4">
                                  <LinkifiedText
                                    text={active.rules}
                                    className="text-sm text-zinc-400 leading-relaxed"
                                  />
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )}
                    </div>

                    <div>
                      <Link
                        href={`/bracket?id=${encodeURIComponent(active.id)}`}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-[#f5c451] hover:text-amber-300 transition"
                      >
                        Lihat Bagan Pertandingan (Bracket)
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>

                  {/* Right: Clean Frameless Editorial Form */}
                  <div className="lg:col-span-7 space-y-7">
                    <div className="border-b border-white/[0.07] pb-5">
                      <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                        {isSoloMode
                          ? "Formulir Pendaftaran Player"
                          : "Formulir Pendaftaran Tim"}
                      </h2>
                      <p className="text-sm text-zinc-400 mt-1.5">
                        Lengkapi seluruh data di bawah ini dengan benar untuk
                        mendapatkan kode registrasi resmi.
                      </p>
                    </div>

                    {!canRegister ? (
                      <div className="rounded-xl bg-[#11131a] border border-white/[0.07] p-8 space-y-2">
                        <h3 className="font-display text-lg font-bold text-white">
                          {isFull
                            ? "Kuota Peserta Sudah Penuh"
                            : "Pendaftaran Belum / Tidak Dibuka"}
                        </h3>
                        <p className="text-sm text-zinc-400">
                          Pendaftaran untuk turnamen ini sedang tidak tersedia.
                        </p>
                      </div>
                    ) : submittedReg ? (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-xl bg-[#11131a] border border-white/[0.08] p-6 sm:p-8 space-y-6"
                      >
                        <div className="space-y-1.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                            <Check className="w-4 h-4" />
                            Terdaftar
                          </span>
                          <h3 className="font-display text-2xl font-bold text-white">
                            Pendaftaran Berhasil Dikirim
                          </h3>
                          <p className="text-sm text-zinc-400">
                            Simpan kode di bawah ini untuk mengecek status
                            verifikasi melalui menu <strong>Cek Status</strong>.
                          </p>
                        </div>

                        <div className="rounded-lg bg-[#090b10] border border-white/[0.08] px-4 py-3.5 flex items-center justify-between gap-3">
                          <div>
                            <span className="block text-xs text-zinc-500">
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
                            className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer"
                          >
                            {copied ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                Disalin
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                Salin Kode
                              </>
                            )}
                          </button>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3">
                          <button
                            type="button"
                            onClick={openWhatsappConfirm}
                            className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 py-3.5 px-5 text-sm font-semibold transition cursor-pointer"
                          >
                            <MessageCircle className="w-4 h-4" />
                            Konfirmasi ke WhatsApp Panitia
                          </button>
                          <button
                            type="button"
                            onClick={resetForm}
                            className="rounded-lg bg-white/[0.06] hover:bg-white/[0.12] px-5 py-3.5 text-sm font-medium text-zinc-200 transition cursor-pointer"
                          >
                            Daftar Peserta Lain
                          </button>
                        </div>
                      </motion.div>
                    ) : isSoloMode ? (
                      /* CLEAN EDITORIAL SOLO FORM */
                      <form onSubmit={handleSubmit} className="space-y-6">
                        {errorMsg && (
                          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                            {errorMsg}
                          </div>
                        )}

                        {/* Identity Fields */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                          <div>
                            <label className="block text-sm font-medium text-zinc-200 mb-2">
                              Nama Player
                            </label>
                            <input
                              type="text"
                              required
                              value={captainName}
                              onChange={(e) => setCaptainName(e.target.value)}
                              placeholder="Nama lengkap"
                              className="w-full rounded-lg border border-white/[0.08] bg-[#11131a] px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-white/40 focus:outline-none transition"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-zinc-200 mb-2">
                              Nickname Player (IGN)
                            </label>
                            <input
                              type="text"
                              required
                              value={nickname}
                              onChange={(e) => setNickname(e.target.value)}
                              placeholder="Nickname di dalam game"
                              className="w-full rounded-lg border border-white/[0.08] bg-[#11131a] px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-white/40 focus:outline-none transition"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                          <div>
                            <label className="block text-sm font-medium text-zinc-200 mb-2">
                              No. UID Player
                            </label>
                            <input
                              type="text"
                              required
                              value={uid}
                              onChange={(e) => setUid(e.target.value)}
                              placeholder="Contoh: 1234567890"
                              className="w-full rounded-lg border border-white/[0.08] bg-[#11131a] px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-white/40 focus:outline-none transition"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-zinc-200 mb-2">
                              Nomor WhatsApp Aktif
                            </label>
                            <input
                              type="tel"
                              required
                              value={captainPhone}
                              onChange={(e) => setCaptainPhone(e.target.value)}
                              placeholder="0812xxxxxxxx"
                              className="w-full rounded-lg border border-white/[0.08] bg-[#11131a] px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-white/40 focus:outline-none transition"
                            />
                          </div>
                        </div>

                        {/* Role Selectors (Team Liquid White Active Pill Style) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
                          <div>
                            <label className="block text-sm font-medium text-zinc-200 mb-2.5">
                              Role Utama (Role 1)
                            </label>
                            <div className="flex flex-wrap gap-2">
                              {rolesList.map((r) => (
                                <button
                                  key={`r1-${r}`}
                                  type="button"
                                  onClick={() => setRole1(r)}
                                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                                    role1 === r
                                      ? "bg-white text-zinc-950"
                                      : "bg-[#11131a] border border-white/[0.08] text-zinc-300 hover:border-white/25 hover:text-white"
                                  }`}
                                >
                                  {formatSentenceLabel(r)}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-zinc-200 mb-2.5">
                              Role Cadangan (Role 2)
                            </label>
                            <div className="flex flex-wrap gap-2">
                              {rolesList.map((r) => (
                                <button
                                  key={`r2-${r}`}
                                  type="button"
                                  onClick={() => setRole2(r)}
                                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                                    role2 === r
                                      ? "bg-white text-zinc-950"
                                      : "bg-[#11131a] border border-white/[0.08] text-zinc-300 hover:border-white/25 hover:text-white"
                                  }`}
                                >
                                  {formatSentenceLabel(r)}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Screenshot Proofs (Clean Flat Rows) */}
                        <div className="space-y-3 pt-2 border-t border-white/[0.07]">
                          <div className="pt-2">
                            <h3 className="text-sm font-semibold text-white">
                              Lampiran Bukti Persyaratan
                            </h3>
                            <p className="text-xs text-zinc-400 mt-0.5">
                              Unggah screenshot sesuai persyaratan di bawah ini.
                            </p>
                          </div>

                          <div className="space-y-2.5">
                            {proofRequirements.map((req) => {
                              const uploaded = proofUrls[req.id];
                              const isUploading = uploadingProofId === req.id;
                              return (
                                <div
                                  key={req.id}
                                  className="rounded-xl bg-[#11131a] border border-white/[0.07] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                >
                                  <div className="min-w-0">
                                    <div className="text-sm font-medium text-zinc-100">
                                      {formatSentenceLabel(req.label)}
                                    </div>
                                    {req.helper && (
                                      <div className="text-xs text-zinc-400 mt-0.5">
                                        {formatSentenceLabel(req.helper)}
                                      </div>
                                    )}
                                  </div>

                                  {uploaded ? (
                                    <div className="flex items-center gap-3 shrink-0">
                                      <img
                                        src={assetUrl(uploaded)}
                                        alt={req.label}
                                        onClick={() =>
                                          setLightboxItem({
                                            url: uploaded,
                                            items: [uploaded],
                                            initialIndex: 0,
                                            title: formatSentenceLabel(
                                              req.label
                                            ),
                                          })
                                        }
                                        className="w-11 h-11 rounded-lg object-contain bg-black border border-white/10 cursor-zoom-in"
                                      />
                                      <span className="text-xs font-medium text-emerald-400">
                                        Terlampir
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setProofUrls((prev) => {
                                            const copy = { ...prev };
                                            delete copy[req.id];
                                            return copy;
                                          })
                                        }
                                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-white/[0.05] transition cursor-pointer"
                                        title="Hapus & ganti"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  ) : (
                                    <label className="inline-flex items-center justify-center gap-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] px-4 py-2 text-xs font-semibold text-white transition cursor-pointer shrink-0">
                                      {isUploading ? (
                                        <>
                                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                          Mengunggah...
                                        </>
                                      ) : (
                                        <>
                                          <Upload className="w-3.5 h-3.5" />
                                          Pilih File
                                        </>
                                      )}
                                      <input
                                        type="file"
                                        accept="image/*"
                                        disabled={isUploading}
                                        onChange={(e) => {
                                          const f = e.target.files?.[0];
                                          if (f) handleUploadProof(req.id, f);
                                          e.target.value = "";
                                        }}
                                        className="hidden"
                                      />
                                    </label>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Clean Checkboxes for Commitments */}
                        <div className="space-y-3 pt-2 border-t border-white/[0.07]">
                          <div className="pt-2 text-sm font-semibold text-white">
                            Pernyataan Komitmen
                          </div>
                          {agreementsList.map((agr, idx) => {
                            const checked = Boolean(agreedMap[idx]);
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() =>
                                  setAgreedMap((prev) => ({
                                    ...prev,
                                    [idx]: !checked,
                                  }))
                                }
                                className="w-full text-left flex items-start gap-3 py-1.5 group cursor-pointer"
                              >
                                <span
                                  className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                                    checked
                                      ? "bg-white border-white text-zinc-950"
                                      : "border-white/20 bg-[#11131a] group-hover:border-white/40"
                                  }`}
                                >
                                  {checked && (
                                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                                  )}
                                </span>
                                <span className="text-sm text-zinc-300 group-hover:text-white transition leading-snug">
                                  {formatSentenceLabel(agr)}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="pt-2">
                          <button
                            type="submit"
                            disabled={submitting || Boolean(uploadingProofId)}
                            className="w-full rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 disabled:opacity-50 py-3.5 px-6 text-sm font-semibold transition cursor-pointer"
                          >
                            {submitting
                              ? "Memproses Pendaftaran..."
                              : "Kirim Pendaftaran"}
                          </button>
                        </div>
                      </form>
                    ) : (
                      /* CLEAN EDITORIAL TEAM 5v5 FORM */
                      <form onSubmit={handleSubmit} className="space-y-5">
                        {errorMsg && (
                          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                            {errorMsg}
                          </div>
                        )}

                        <div>
                          <label className="block text-sm font-medium text-zinc-200 mb-2">
                            Nama Tim
                          </label>
                          <input
                            type="text"
                            required
                            value={teamName}
                            onChange={(e) => setTeamName(e.target.value)}
                            placeholder="Contoh: Godlike Academy"
                            className="w-full rounded-lg border border-white/[0.08] bg-[#11131a] px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-white/40 focus:outline-none transition"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                          <div>
                            <label className="block text-sm font-medium text-zinc-200 mb-2">
                              Nama Kapten / PIC
                            </label>
                            <input
                              type="text"
                              required
                              value={captainName}
                              onChange={(e) => setCaptainName(e.target.value)}
                              placeholder="Nama lengkap / IGN"
                              className="w-full rounded-lg border border-white/[0.08] bg-[#11131a] px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-white/40 focus:outline-none transition"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-zinc-200 mb-2">
                              Nomor WhatsApp Kapten
                            </label>
                            <input
                              type="tel"
                              required
                              value={captainPhone}
                              onChange={(e) => setCaptainPhone(e.target.value)}
                              placeholder="0812xxxxxxxx"
                              className="w-full rounded-lg border border-white/[0.08] bg-[#11131a] px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-white/40 focus:outline-none transition"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-zinc-200 mb-2">
                            Daftar Pemain &amp; UID
                          </label>
                          <textarea
                            rows={5}
                            value={members}
                            onChange={(e) => setMembers(e.target.value)}
                            placeholder={
                              "1. IGN Player 1 (UID)\n2. IGN Player 2 (UID)\n3. IGN Player 3 (UID)\n4. IGN Player 4 (UID)\n5. IGN Player 5 (UID)"
                            }
                            className="w-full rounded-lg border border-white/[0.08] bg-[#11131a] px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-white/40 focus:outline-none transition"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-zinc-200 mb-2">
                            Catatan Tambahan (Opsional)
                          </label>
                          <input
                            type="text"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Asal komunitas / catatan untuk panitia"
                            className="w-full rounded-lg border border-white/[0.08] bg-[#11131a] px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-white/40 focus:outline-none transition"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={submitting}
                          className="w-full rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 disabled:opacity-50 py-3.5 px-6 text-sm font-semibold transition cursor-pointer"
                        >
                          {submitting
                            ? "Memproses Pendaftaran..."
                            : "Kirim Pendaftaran Tim"}
                        </button>
                      </form>
                    )}
                  </div>
                </motion.div>
              )}
            </>
          )}
        </main>

        <OrderStatusModal
          open={statusModalOpen}
          mode="tournament"
          onClose={() => setStatusModalOpen(false)}
        />
        <MediaLightbox
          item={lightboxItem}
          onClose={() => setLightboxItem(null)}
        />
      </div>
    </SmoothScrollProvider>
  );
}
