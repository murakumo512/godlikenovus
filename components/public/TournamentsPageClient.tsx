"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  GitBranch,
  ImagePlus,
  Loader2,
  MapPin,
  MessageCircle,
  PackageCheck,
  Shield,
  Trash2,
  Trophy,
  Users,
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
  "MIDLANE",
  "JUNGLE",
  "CLASHLANE",
  "ROAM",
  "FARMLANE",
];

const DEFAULT_SOLO_AGREEMENTS = [
  "SAYA SIAP DI KICK DARI GRUP GODLIKE JIKA SAYA NINJA",
  "SAYA SIAP DI KICK JIKA SAYA DRAMA",
];

const DEFAULT_SOLO_PROOFS: TournamentProofRequirement[] = [
  {
    id: "ss-guild",
    label: "SS KALIAN SUDAH JOIN GUILD IN GAME GODLIKE",
    helper: "KODE GUILD IN GAME : 184913",
    required: true,
  },
  {
    id: "ss-tiktok-jma",
    label: "SS FOLLOW TIKTOK JMA",
    helper: "Upload 1 screenshot bukti follow TikTok JMA (maks. 10 MB)",
    required: true,
  },
  {
    id: "ss-tiktok-godlike",
    label: "SS FOLLOW TIKTOK GODLIKENOVUS",
    helper: "Upload 1 screenshot bukti follow TikTok Godlikenovus (maks. 10 MB)",
    required: true,
  },
];

const STATUS_META: Record<
  TournamentItem["status"],
  { label: string; badgeCls: string }
> = {
  open: {
    label: "Open Registration",
    badgeCls: "bg-emerald-500/90 text-white border border-emerald-300/60",
  },
  "coming-soon": {
    label: "Coming Soon",
    badgeCls: "bg-amber-400 text-zinc-950 border border-amber-300/80",
  },
  ongoing: {
    label: "Ongoing",
    badgeCls: "bg-[#E11D2E] text-white border border-rose-300/60",
  },
  closed: {
    label: "Closed",
    badgeCls: "bg-zinc-800/95 text-zinc-300 border border-zinc-600/60",
  },
};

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

  // Shared / Team form state
  const [teamName, setTeamName] = useState("");
  const [captainName, setCaptainName] = useState("");
  const [captainPhone, setCaptainPhone] = useState("");
  const [members, setMembers] = useState("");
  const [notes, setNotes] = useState("");

  // Solo Player form state (matching GCL Season 10 Google Form)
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
        setErrorMsg("Silakan pilih Role 1 dan Role 2 terlebih dahulu.");
        return;
      }
      for (let i = 0; i < agreementsList.length; i++) {
        if (!agreedMap[i]) {
          setErrorMsg(
            "Kamu wajib menyetujui (pilih YA) seluruh pernyataan komitmen di atas."
          );
          return;
        }
      }
      for (const req of proofRequirements) {
        if (req.required !== false && !proofUrls[req.id]) {
          setErrorMsg(`Wajib upload bukti: ${req.label}`);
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
        className="min-h-screen bg-[#0a0a0c] text-zinc-100"
      >
        {/* Top Sticky Header */}
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0a0a0c]/92 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <Link
              href="/#tournaments"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold uppercase tracking-wider text-zinc-200 hover:text-white transition"
            >
              <ArrowLeft className="w-4 h-4 text-[#E11D2E]" />
              Kembali ke Home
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

            <div className="flex items-center gap-2">
              <Link
                href={
                  active
                    ? `/bracket?id=${encodeURIComponent(active.id)}`
                    : "/bracket"
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 hover:bg-amber-400/20 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300 transition whitespace-nowrap"
              >
                <GitBranch className="w-3.5 h-3.5" />
                Bracket
              </Link>
              <button
                type="button"
                onClick={() => setStatusModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 hover:border-[#E11D2E]/70 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-100 hover:text-white transition cursor-pointer whitespace-nowrap"
              >
                <PackageCheck className="w-3.5 h-3.5 text-[#E11D2E]" />
                Cek Status
              </button>
            </div>
          </div>
        </header>

        {/* Partnership Crimson Wave Hero Strip */}
        <section className="godlike-sponsor-bg relative overflow-hidden py-10 sm:py-14 px-4 sm:px-6 lg:px-8">
          <div
            className="godlike-sponsor-waves pointer-events-none absolute inset-0"
            aria-hidden="true"
          />
          <div className="relative z-10 max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-rose-100/90">
                <Trophy className="w-3.5 h-3.5" />
                {data.homeSections.tournamentsBadge || "Official Arena"}
              </span>
              <h1 className="font-display text-4xl sm:text-6xl font-bold uppercase text-white leading-[0.94] mt-1">
                PENDAFTARAN TOURNAMENT
              </h1>
              <p className="text-xs sm:text-sm text-rose-100/85 mt-2 max-w-xl leading-relaxed">
                {data.homeSections.tournamentsSubtitle ||
                  "Pilih tournament yang sedang dibuka, lengkapi data pendaftaran, dan dapatkan kode untuk melacak status kamu."}
              </p>
            </div>
            <div className="text-xs font-semibold uppercase text-rose-100/90 bg-black/25 border border-white/15 rounded-full px-4 py-2 self-start sm:self-end">
              {tournaments.length} Event Aktif
            </div>
          </div>
        </section>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
          {tournaments.length === 0 ? (
            <div className="godlike-card p-10 text-center space-y-3">
              <Trophy className="w-10 h-10 text-zinc-600 mx-auto" />
              <h2 className="font-display text-2xl font-bold uppercase text-white">
                Belum Ada Tournament Dibuka
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400">
                Pantau terus halaman ini untuk jadwal turnamen Godlike Novus
                berikutnya.
              </p>
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-lg bg-[#E11D2E] hover:bg-red-600 px-5 py-2.5 text-xs font-semibold uppercase text-white transition"
              >
                Kembali ke Beranda
              </Link>
            </div>
          ) : (
            <>
              {/* Tournament Selector Tabs */}
              {tournaments.length > 1 && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-zinc-400">
                    Pilih Tournament:
                  </span>
                  <div className="flex items-stretch gap-3 overflow-x-auto pb-2 no-scrollbar">
                    {tournaments.map((t) => {
                      const isSel = t.id === active?.id;
                      const meta = STATUS_META[t.status] || STATUS_META.open;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setSelectedId(t.id);
                            resetForm();
                          }}
                          className={`shrink-0 text-left rounded-xl border px-4 py-3 transition cursor-pointer min-w-[230px] max-w-[290px] ${
                            isSel
                              ? "border-[#E11D2E] bg-[#E11D2E]/12"
                              : "border-white/10 bg-zinc-900/70 hover:border-white/25"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase text-rose-400 truncate">
                              {t.game}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${meta.badgeCls}`}
                            >
                              {meta.label}
                            </span>
                          </div>
                          <div className="font-display text-base font-bold uppercase text-white mt-1 leading-snug line-clamp-2">
                            {t.title}
                          </div>
                          <div className="text-xs text-amber-300 font-semibold mt-1">
                            {t.prizePool}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Active Tournament: Left = Info & Poster, Right = Registration Form */}
              {active && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                  {/* Left: Tournament Details */}
                  <div className="lg:col-span-5 space-y-5">
                    <div className="godlike-card overflow-hidden">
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
                        className={`godlike-sponsor-bg relative aspect-[16/10] w-full flex items-center justify-center p-5 overflow-hidden ${
                          active.posterImage ? "cursor-zoom-in" : ""
                        }`}
                      >
                        <div
                          className="godlike-sponsor-waves pointer-events-none absolute inset-0"
                          aria-hidden="true"
                        />
                        {active.posterImage ? (
                          <img
                            src={assetUrl(active.posterImage)}
                            alt={active.title}
                            className="relative z-10 max-w-full max-h-full w-auto h-auto object-contain rounded drop-shadow-[0_12px_28px_rgba(0,0,0,0.6)]"
                          />
                        ) : (
                          <div className="relative z-10 flex flex-col items-center gap-3 text-center">
                            {active.logoImage ? (
                              <img
                                src={assetUrl(active.logoImage)}
                                alt={active.game}
                                className="w-24 h-24 object-contain drop-shadow-xl"
                              />
                            ) : (
                              <Trophy className="w-16 h-16 text-white drop-shadow-xl" />
                            )}
                            <span className="rounded-full bg-black/45 border border-white/20 px-3.5 py-1 text-xs font-bold uppercase text-rose-100">
                              {active.game}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="p-5 sm:p-6 space-y-5">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span className="text-xs font-bold uppercase text-[#E11D2E]">
                              {active.game}
                            </span>
                            {active.format && (
                              <span className="text-xs text-zinc-400">
                                · {active.format}
                              </span>
                            )}
                          </div>
                          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white leading-tight">
                            {active.title}
                          </h2>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="rounded-xl border border-white/10 bg-zinc-900/70 p-3.5">
                            <span className="block text-[11px] text-zinc-400">
                              Prize Pool
                            </span>
                            <span className="block text-base sm:text-lg font-bold text-amber-300 mt-0.5">
                              {active.prizePool || "-"}
                            </span>
                          </div>
                          <div className="rounded-xl border border-white/10 bg-zinc-900/70 p-3.5">
                            <span className="block text-[11px] text-zinc-400">
                              Biaya Daftar
                            </span>
                            <span className="block text-base sm:text-lg font-bold text-white mt-0.5">
                              {active.entryFee || "GRATIS"}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-2 text-xs sm:text-sm text-zinc-300">
                          {active.date && (
                            <div className="flex items-center gap-2.5">
                              <Calendar className="w-4 h-4 text-[#E11D2E] shrink-0" />
                              <span>{active.date}</span>
                            </div>
                          )}
                          {active.location && (
                            <div className="flex items-center gap-2.5">
                              <MapPin className="w-4 h-4 text-[#E11D2E] shrink-0" />
                              <span>{active.location}</span>
                            </div>
                          )}
                          {active.maxSlots && active.maxSlots > 0 && (
                            <div className="flex items-center gap-2.5">
                              <Users className="w-4 h-4 text-[#E11D2E] shrink-0" />
                              <span>
                                {registeredCount} / {active.maxSlots}{" "}
                                {isSoloMode ? "Player" : "Tim"} Terdaftar
                              </span>
                            </div>
                          )}
                        </div>

                        {active.description && (
                          <div className="pt-3 border-t border-white/10 space-y-1.5">
                            <h3 className="text-xs font-semibold text-zinc-400">
                              Informasi Event
                            </h3>
                            <LinkifiedText
                              text={active.description}
                              className="text-xs sm:text-sm text-zinc-300 leading-relaxed"
                            />
                          </div>
                        )}

                        {active.rules && (
                          <div className="rounded-xl border border-white/10 bg-zinc-900/60 p-4 space-y-1.5">
                            <h3 className="text-xs font-semibold text-[#E11D2E] flex items-center gap-1.5">
                              <Shield className="w-3.5 h-3.5" />
                              Peraturan &amp; Ketentuan
                            </h3>
                            <LinkifiedText
                              text={active.rules}
                              className="text-xs sm:text-sm text-zinc-300 leading-relaxed"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Standalone Registration Form (Solo Player OR Team) */}
                  <div className="lg:col-span-7">
                    <div className="godlike-card p-5 sm:p-7 space-y-5">
                      <div className="border-b border-white/10 pb-4">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E11D2E]">
                          <Trophy className="w-3.5 h-3.5" />
                          {isSoloMode
                            ? "Formulir Solo Player"
                            : "Formulir Pendaftaran Tim"}
                        </span>
                        <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white mt-0.5">
                          {isSoloMode ? "Daftar Solo Player" : "Daftar Tim Sekarang"}
                        </h3>
                        <p className="text-xs text-zinc-400 mt-1">
                          Mendaftar untuk:{" "}
                          <strong className="text-white">{active.title}</strong>
                        </p>
                      </div>

                      {!canRegister ? (
                        <div className="rounded-xl border border-white/10 bg-zinc-900/70 p-6 text-center space-y-2">
                          <div className="font-display text-xl font-bold uppercase text-white">
                            {isFull
                              ? "Slot Tournament Sudah Penuh"
                              : STATUS_META[active.status]?.label ||
                                "Pendaftaran Ditutup"}
                          </div>
                          <p className="text-xs text-zinc-400">
                            Pendaftaran untuk event ini sedang tidak tersedia.
                          </p>
                        </div>
                      ) : submittedReg ? (
                        <div className="space-y-4 text-center py-2">
                          <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-300">
                            <Check className="w-6 h-6" />
                          </div>
                          <div>
                            <h4 className="font-display text-2xl font-bold uppercase text-white">
                              Pendaftaran Berhasil!
                            </h4>
                            <p className="text-xs text-zinc-400 mt-1">
                              Simpan kode di bawah untuk melacak status kamu di
                              tombol <strong>Cek Status</strong>.
                            </p>
                          </div>

                          <div className="rounded-xl border border-white/12 bg-zinc-900/80 p-4 flex items-center justify-between gap-3">
                            <div className="text-left">
                              <span className="block text-[11px] text-zinc-400">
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
                              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#E11D2E] hover:bg-red-600 py-3.5 text-xs sm:text-sm font-semibold uppercase text-white transition cursor-pointer"
                            >
                              <MessageCircle className="w-4 h-4" />
                              Konfirmasi via WhatsApp Panitia
                            </button>
                            <button
                              type="button"
                              onClick={resetForm}
                              className="w-full rounded-lg border border-white/15 py-2.5 text-xs font-semibold uppercase text-zinc-300 hover:text-white transition cursor-pointer"
                            >
                              Daftar Peserta Lain
                            </button>
                          </div>
                        </div>
                      ) : isSoloMode ? (
                        /* SOLO PLAYER FORM (11 Exact Fields matching GCL Season 10 Google Form) */
                        <form onSubmit={handleSubmit} className="space-y-5">
                          {errorMsg && (
                            <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                              {errorMsg}
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                                NAMA PLAYER <span className="text-[#E11D2E]">*</span>
                              </label>
                              <input
                                type="text"
                                required
                                value={captainName}
                                onChange={(e) => setCaptainName(e.target.value)}
                                placeholder="Nama lengkap kamu"
                                className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#E11D2E] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                                NICKNAME PLAYER{" "}
                                <span className="text-[#E11D2E]">*</span>
                              </label>
                              <input
                                type="text"
                                required
                                value={nickname}
                                onChange={(e) => setNickname(e.target.value)}
                                placeholder="IGN di dalam game"
                                className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#E11D2E] focus:outline-none"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                                NO UID PLAYER{" "}
                                <span className="text-[#E11D2E]">*</span>
                              </label>
                              <input
                                type="text"
                                required
                                value={uid}
                                onChange={(e) => setUid(e.target.value)}
                                placeholder="Contoh: 1234567890"
                                className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#E11D2E] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                                NOMOR WA AKTIF{" "}
                                <span className="text-[#E11D2E]">*</span>
                              </label>
                              <input
                                type="tel"
                                required
                                value={captainPhone}
                                onChange={(e) =>
                                  setCaptainPhone(e.target.value)
                                }
                                placeholder="0812xxxxxxxx"
                                className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#E11D2E] focus:outline-none"
                              />
                            </div>
                          </div>

                          {/* Role 1 */}
                          <div>
                            <label className="block text-xs font-semibold text-zinc-300 mb-2">
                              ROLE 1 <span className="text-[#E11D2E]">*</span>
                            </label>
                            <div className="flex flex-wrap gap-2">
                              {rolesList.map((r) => (
                                <button
                                  key={`r1-${r}`}
                                  type="button"
                                  onClick={() => setRole1(r)}
                                  className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                                    role1 === r
                                      ? "bg-[#E11D2E] border-[#E11D2E] text-white"
                                      : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600"
                                  }`}
                                >
                                  {r}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Role 2 */}
                          <div>
                            <label className="block text-xs font-semibold text-zinc-300 mb-2">
                              ROLE 2 <span className="text-[#E11D2E]">*</span>
                            </label>
                            <div className="flex flex-wrap gap-2">
                              {rolesList.map((r) => (
                                <button
                                  key={`r2-${r}`}
                                  type="button"
                                  onClick={() => setRole2(r)}
                                  className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                                    role2 === r
                                      ? "bg-[#E11D2E] border-[#E11D2E] text-white"
                                      : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600"
                                  }`}
                                >
                                  {r}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Komitmen / Agreements */}
                          <div className="space-y-3 pt-1">
                            {agreementsList.map((agr, idx) => {
                              const checked = Boolean(agreedMap[idx]);
                              return (
                                <div
                                  key={idx}
                                  className="rounded-xl border border-white/10 bg-zinc-900/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                >
                                  <span className="text-xs font-semibold text-zinc-200 leading-snug">
                                    {agr}{" "}
                                    <span className="text-[#E11D2E]">*</span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setAgreedMap((prev) => ({
                                        ...prev,
                                        [idx]: !checked,
                                      }))
                                    }
                                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-4 py-1.5 text-xs font-bold transition cursor-pointer shrink-0 ${
                                      checked
                                        ? "bg-emerald-600 border-emerald-500 text-white"
                                        : "bg-zinc-950 border-zinc-700 text-zinc-400 hover:border-zinc-500"
                                    }`}
                                  >
                                    {checked && <Check className="w-3.5 h-3.5" />}
                                    YA
                                  </button>
                                </div>
                              );
                            })}
                          </div>

                          {/* Screenshot Proof Uploads */}
                          <div className="space-y-3.5 pt-1">
                            {proofRequirements.map((req) => {
                              const uploaded = proofUrls[req.id];
                              const isUploading = uploadingProofId === req.id;
                              return (
                                <div
                                  key={req.id}
                                  className="rounded-xl border border-white/10 bg-zinc-900/60 p-4 space-y-2.5"
                                >
                                  <div>
                                    <label className="block text-xs font-semibold text-zinc-100 leading-snug">
                                      {req.label}{" "}
                                      {req.required !== false && (
                                        <span className="text-[#E11D2E]">*</span>
                                      )}
                                    </label>
                                    {req.helper && (
                                      <p className="text-[11px] text-amber-300/90 mt-0.5 font-medium">
                                        {req.helper}
                                      </p>
                                    )}
                                  </div>

                                  {uploaded ? (
                                    <div className="flex items-center gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5">
                                      <img
                                        src={assetUrl(uploaded)}
                                        alt={req.label}
                                        onClick={() =>
                                          setLightboxItem({
                                            url: uploaded,
                                            items: [uploaded],
                                            initialIndex: 0,
                                            title: req.label,
                                          })
                                        }
                                        className="w-14 h-14 rounded object-contain bg-black cursor-zoom-in shrink-0"
                                      />
                                      <div className="flex-1 min-w-0">
                                        <span className="block text-xs font-semibold text-emerald-300">
                                          Screenshot terupload
                                        </span>
                                        <span className="block text-[11px] text-zinc-400 truncate">
                                          Klik gambar untuk preview
                                        </span>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setProofUrls((prev) => {
                                            const copy = { ...prev };
                                            delete copy[req.id];
                                            return copy;
                                          })
                                        }
                                        className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-white/5 transition cursor-pointer"
                                        title="Hapus & ganti screenshot"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  ) : (
                                    <label className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-700 hover:border-[#E11D2E] bg-zinc-950/60 px-4 py-3 text-xs font-semibold text-zinc-300 hover:text-white transition cursor-pointer">
                                      {isUploading ? (
                                        <>
                                          <Loader2 className="w-4 h-4 animate-spin text-[#E11D2E]" />
                                          Mengunggah screenshot...
                                        </>
                                      ) : (
                                        <>
                                          <ImagePlus className="w-4 h-4 text-[#E11D2E]" />
                                          Pilih / Upload Screenshot (JPG/PNG)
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

                          <button
                            type="submit"
                            disabled={submitting || Boolean(uploadingProofId)}
                            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#E11D2E] hover:bg-red-600 disabled:opacity-60 py-3.5 text-sm font-semibold uppercase text-white transition cursor-pointer"
                          >
                            <Trophy className="w-4 h-4" />
                            {submitting
                              ? "Mengirim Pendaftaran..."
                              : "Kirim Pendaftaran"}
                          </button>
                        </form>
                      ) : (
                        /* TEAM 5v5 FORM */
                        <form onSubmit={handleSubmit} className="space-y-4">
                          {errorMsg && (
                            <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                              {errorMsg}
                            </div>
                          )}

                          <div>
                            <label className="block text-xs font-semibold text-zinc-400 mb-1">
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
                              <label className="block text-xs font-semibold text-zinc-400 mb-1">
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
                              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                                No. WhatsApp Kapten *
                              </label>
                              <input
                                type="tel"
                                required
                                value={captainPhone}
                                onChange={(e) =>
                                  setCaptainPhone(e.target.value)
                                }
                                placeholder="0812xxxxxxxx"
                                className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#E11D2E] focus:outline-none"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-zinc-400 mb-1">
                              Daftar Player &amp; ID Game
                            </label>
                            <textarea
                              rows={5}
                              value={members}
                              onChange={(e) => setMembers(e.target.value)}
                              placeholder={
                                "1. IGN Player 1 (ID)\n2. IGN Player 2 (ID)\n3. IGN Player 3 (ID)\n4. IGN Player 4 (ID)\n5. IGN Player 5 (ID)"
                              }
                              className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3.5 py-2 text-sm text-white placeholder-zinc-500 focus:border-[#E11D2E] focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-zinc-400 mb-1">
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
                            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#E11D2E] hover:bg-red-600 disabled:opacity-60 py-3.5 text-sm font-semibold uppercase text-white transition cursor-pointer"
                          >
                            <Trophy className="w-4 h-4" />
                            {submitting
                              ? "Mengirim Pendaftaran..."
                              : "Kirim Pendaftaran Tim"}
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                </div>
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
