"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Copy,
  History,
  MessageCircle,
  PackageCheck,
  Search,
  Swords,
  Trophy,
} from "lucide-react";
import { SiteData } from "@/lib/types";
import { assetUrl, BASE_PATH } from "@/lib/base-path";
import { SmoothScrollProvider } from "./SmoothScroll";

export interface PublicScrimItem {
  id: string;
  scrimCode: string;
  teamName: string;
  gameName: string;
  preferredDate: string;
  preferredTime: string;
  format: string;
  status: string;
  adminNote: string;
  createdAt: string;
}

interface PublicOrderInfo {
  id: string;
  orderCode: string;
  productName: string;
  size: string;
  qty: number;
  totalPrice: number;
  customerName: string;
  status: string;
  adminNote: string;
  createdAt: string;
}

interface PublicTournamentRegInfo {
  id: string;
  regCode: string;
  tournamentTitle: string;
  game: string;
  teamName: string;
  captainName: string;
  status: string;
  adminNote: string;
  createdAt: string;
}

const ORDER_STATUS_META: Record<string, { label: string; cls: string }> = {
  pending: {
    label: "Menunggu Konfirmasi",
    cls: "bg-amber-500/20 text-amber-200 border-amber-400/30",
  },
  processing: {
    label: "Sedang Diproses",
    cls: "bg-sky-500/20 text-sky-200 border-sky-400/30",
  },
  shipped: {
    label: "Dikirim",
    cls: "bg-purple-500/20 text-purple-200 border-purple-400/30",
  },
  completed: {
    label: "Selesai",
    cls: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
  },
  cancelled: {
    label: "Dibatalkan",
    cls: "bg-rose-500/20 text-rose-200 border-rose-400/30",
  },
};

const SCRIM_STATUS_META: Record<string, { label: string; cls: string }> = {
  pending: {
    label: "Menunggu Jadwal",
    cls: "bg-amber-500/20 text-amber-200 border-amber-400/30",
  },
  approved: {
    label: "Disetujui / Terjadwal",
    cls: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
  },
  completed: {
    label: "Selesai",
    cls: "bg-sky-500/20 text-sky-200 border-sky-400/30",
  },
  rejected: {
    label: "Ditolak / Penuh",
    cls: "bg-rose-500/20 text-rose-200 border-rose-400/30",
  },
};

const TOURNAMENT_STATUS_META: Record<string, { label: string; cls: string }> = {
  pending: {
    label: "Menunggu Verifikasi",
    cls: "bg-amber-500/20 text-amber-200 border-amber-400/30",
  },
  approved: {
    label: "Terdaftar / Disetujui",
    cls: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
  },
  "checked-in": {
    label: "Checked-In",
    cls: "bg-sky-500/20 text-sky-200 border-sky-400/30",
  },
  rejected: {
    label: "Ditolak / Slot Penuh",
    cls: "bg-rose-500/20 text-rose-200 border-rose-400/30",
  },
};

function formatRupiah(n: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

export type StatusTab = "scrim" | "order" | "tournament";

export function StatusCenterClient({
  data,
  initialTab = "scrim",
  initialScrimHistory = [],
}: {
  data: SiteData;
  initialTab?: StatusTab;
  initialScrimHistory?: PublicScrimItem[];
}) {
  const [activeTab, setActiveTab] = useState<StatusTab>(initialTab);
  const logoSrc =
    data.branding?.logoWhite || data.branding?.logoRed || "/logo.png";
  const brandName = data.branding?.teamName || "Godlike Novus";

  // Lookup state
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchedTab, setSearchedTab] = useState<StatusTab | null>(null);
  const [foundOrders, setFoundOrders] = useState<PublicOrderInfo[]>([]);
  const [foundScrims, setFoundScrims] = useState<PublicScrimItem[]>([]);
  const [foundTRegs, setFoundTRegs] = useState<PublicTournamentRegInfo[]>([]);

  // Scrim History state
  const [scrimHistory, setScrimHistory] =
    useState<PublicScrimItem[]>(initialScrimHistory);
  const [historyFilterStatus, setHistoryFilterStatus] = useState<string>("all");
  const [historyFilterGame, setHistoryFilterGame] = useState<string>("all");
  const [historySearch, setHistorySearch] = useState("");

  // New Scrim Request Form state
  const activeGames = (data.games || []).filter((g) => g.enabled !== false);
  const activePics = (data.scrimContacts || []).filter(
    (c) => c.enabled !== false && c.phone.trim()
  );
  const [teamName, setTeamName] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [gameName, setGameName] = useState(
    activeGames[0]?.name || "Honor of Kings"
  );
  const [selectedPicId, setSelectedPicId] = useState(activePics[0]?.id || "");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("20:00");
  const [format, setFormat] = useState("BO3");
  const [notes, setNotes] = useState("");
  const [submittingScrim, setSubmittingScrim] = useState(false);
  const [submittedScrimCode, setSubmittedScrimCode] = useState<string | null>(
    null
  );
  const [copiedCode, setCopiedCode] = useState(false);
  const [scrimFormOpen, setScrimFormOpen] = useState(false);

  const selectedPic =
    activePics.find((p) => p.id === selectedPicId) || activePics[0] || null;
  const targetWhatsapp =
    selectedPic?.phone ||
    data.contact?.whatsappNumber ||
    data.branding?.whatsappNumber ||
    "";

  const handleTabSwitch = (nextTab: StatusTab) => {
    setActiveTab(nextTab);
    setSearchedTab(null);
    setQuery("");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", nextTab);
      window.history.replaceState({}, "", url.toString());
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    setSearchedTab(activeTab);
    try {
      const q = encodeURIComponent(query.trim());
      if (activeTab === "order") {
        const res = await fetch(`${BASE_PATH}/api/orders?q=${q}`);
        if (res.ok) {
          const json = (await res.json()) as { orders: PublicOrderInfo[] };
          setFoundOrders(json.orders || []);
        }
      } else if (activeTab === "scrim") {
        const res = await fetch(`${BASE_PATH}/api/scrim?q=${q}`);
        if (res.ok) {
          const json = (await res.json()) as { scrims: PublicScrimItem[] };
          setFoundScrims(json.scrims || []);
        }
      } else {
        const res = await fetch(`${BASE_PATH}/api/tournaments?q=${q}`);
        if (res.ok) {
          const json = (await res.json()) as {
            registrations: PublicTournamentRegInfo[];
          };
          setFoundTRegs(json.registrations || []);
        }
      }
    } finally {
      setSearching(false);
    }
  };

  const handleSubmitScrim = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingScrim(true);
    let scrimCode = "";
    try {
      const res = await fetch(`${BASE_PATH}/api/scrim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamName,
          contactName,
          contactPhone,
          gameName,
          preferredDate,
          preferredTime,
          format,
          notes,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { scrim?: PublicScrimItem };
        if (json.scrim) {
          scrimCode = json.scrim.scrimCode;
          setScrimHistory((prev) => [
            {
              id: json.scrim!.id,
              scrimCode: json.scrim!.scrimCode,
              teamName: json.scrim!.teamName,
              gameName: json.scrim!.gameName,
              preferredDate: json.scrim!.preferredDate,
              preferredTime: json.scrim!.preferredTime,
              format: json.scrim!.format,
              status: json.scrim!.status,
              adminNote: json.scrim!.adminNote || "",
              createdAt: json.scrim!.createdAt,
            },
            ...prev,
          ]);
        }
      }
    } finally {
      setSubmittingScrim(false);
    }

    if (scrimCode) {
      setSubmittedScrimCode(scrimCode);
    }

    const cleanNumber = targetWhatsapp.replace(/[^0-9]/g, "");
    if (cleanNumber) {
      const message = [
        `Halo ${selectedPic ? selectedPic.name : "Godlike Novus"}, kami ingin mengajukan *Scrim Request*!`,
        scrimCode ? `Kode Scrim: *${scrimCode}*` : "",
        `Nama Tim: ${teamName}`,
        `PIC / Kontak: ${contactName} (${contactPhone})`,
        `Divisi Game: ${gameName}`,
        `Jadwal: ${preferredDate || "-"} jam ${preferredTime || "-"} WIB`,
        `Format: ${format}`,
        notes ? `Catatan: ${notes}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      window.open(
        `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`,
        "_blank",
        "noopener,noreferrer"
      );
    }
  };

  // Distinct games present in scrim history
  const historyGames = Array.from(
    new Set(scrimHistory.map((s) => s.gameName).filter(Boolean))
  );

  const filteredHistory = scrimHistory.filter((s) => {
    if (historyFilterStatus !== "all" && s.status !== historyFilterStatus) {
      return false;
    }
    if (historyFilterGame !== "all" && s.gameName !== historyFilterGame) {
      return false;
    }
    if (historySearch.trim()) {
      const q = historySearch.trim().toLowerCase();
      if (
        !s.teamName.toLowerCase().includes(q) &&
        !s.gameName.toLowerCase().includes(q) &&
        !s.scrimCode.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const totalCompletedScrims = scrimHistory.filter(
    (s) => s.status === "completed"
  ).length;
  const totalApprovedScrims = scrimHistory.filter(
    (s) => s.status === "approved"
  ).length;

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
              className="inline-flex items-center gap-2 text-xs font-medium text-rose-100/75 hover:text-white transition"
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
                href="/games"
                className="text-rose-100/75 hover:text-white transition"
              >
                Teams
              </Link>
              <Link
                href="/tournaments"
                className="text-rose-100/75 hover:text-white transition"
              >
                Tournaments
              </Link>
              <Link
                href="/store"
                className="text-rose-100/75 hover:text-white transition"
              >
                Store
              </Link>
            </div>
          </div>
        </header>

        <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10">
          {/* Header + Tab Switcher */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-6 space-y-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#f5c451] block">
                Status &amp; Scrim Center
              </span>
              <h1 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white leading-[0.95]">
                {activeTab === "scrim"
                  ? "SCRIM REQUEST"
                  : activeTab === "order"
                  ? "STATUS PESANAN"
                  : "STATUS TOURNAMENT"}
              </h1>
              <p className="text-sm text-rose-100/80 max-w-xl leading-relaxed">
                {activeTab === "scrim"
                  ? "Ajukan tantangan scrim, cek status jadwal tim kamu, dan lihat riwayat tim yang pernah bertanding melawan Godlike Novus."
                  : activeTab === "order"
                  ? "Lacak status Pre Order / pesanan merchandise Godlike Store dengan kode order, nama, atau nomor WhatsApp."
                  : "Cek status verifikasi pendaftaran turnamen Godlike Novus menggunakan kode registrasi atau nama tim/player."}
              </p>
            </div>

            <div className="lg:col-span-6 flex lg:justify-end">
              <div className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-[#22060f]/80 border border-rose-200/[0.12]">
                {[
                  {
                    id: "scrim" as StatusTab,
                    label: "Scrim & History",
                    icon: Swords,
                  },
                  {
                    id: "order" as StatusTab,
                    label: "Status Pre Order",
                    icon: PackageCheck,
                  },
                  {
                    id: "tournament" as StatusTab,
                    label: "Status Tournament",
                    icon: Trophy,
                  },
                ].map((t) => {
                  const Icon = t.icon;
                  const isActive = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleTabSwitch(t.id)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        isActive
                          ? "bg-white text-zinc-950 shadow-sm"
                          : "text-rose-100/80 hover:text-white hover:bg-white/[0.06]"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Search Status Box (Shared across all 3 tabs) */}
          <section className="rounded-xl bg-[#22060f]/75 backdrop-blur-sm border border-rose-200/[0.12] p-5 sm:p-6 space-y-5">
            <form
              onSubmit={handleLookup}
              className="flex flex-col sm:flex-row gap-3"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-rose-200/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    activeTab === "scrim"
                      ? "Cari kode scrim (SCR-...), nama tim, atau no. WA..."
                      : activeTab === "order"
                      ? "Cari kode pesanan (ORD-...), nama pemesan, atau no. WA..."
                      : "Cari kode pendaftaran (TRN-...), nama tim/player, atau no. WA..."
                  }
                  className="w-full rounded-lg bg-[#140309]/80 border border-rose-200/[0.14] pl-10 pr-4 py-3 text-sm text-white placeholder-rose-200/45 focus:outline-none focus:border-white/40 transition"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 disabled:opacity-50 px-6 py-3 text-xs sm:text-sm font-semibold transition cursor-pointer shrink-0"
              >
                {searching ? "Mencari..." : "Cek Status"}
              </button>
              {activeTab === "scrim" && (
                <button
                  type="button"
                  onClick={() => setScrimFormOpen((v) => !v)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#E11D2E] hover:bg-rose-600 text-white px-5 py-3 text-xs sm:text-sm font-semibold transition cursor-pointer shrink-0"
                >
                  <Swords className="w-4 h-4" />
                  {scrimFormOpen ? "Tutup Form Scrim" : "Ajukan Scrim"}
                </button>
              )}
            </form>

            {/* Lookup Results */}
            {searchedTab === activeTab && !searching && (
              <div className="pt-2 border-t border-rose-200/[0.10] space-y-3">
                {activeTab === "order" && (
                  <>
                    {foundOrders.length === 0 ? (
                      <p className="text-sm text-rose-100/70">
                        Pesanan tidak ditemukan untuk &ldquo;{query}&rdquo;.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {foundOrders.map((ord) => {
                          const meta =
                            ORDER_STATUS_META[ord.status] ||
                            ORDER_STATUS_META.pending;
                          return (
                            <div
                              key={ord.id}
                              className="rounded-lg bg-[#140309]/80 border border-rose-200/[0.12] p-4 space-y-2.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span className="font-mono text-xs font-bold text-[#f5c451]">
                                    {ord.orderCode}
                                  </span>
                                  <h3 className="font-display text-base font-bold text-white">
                                    {ord.productName}
                                  </h3>
                                </div>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${meta.cls}`}
                                >
                                  {meta.label}
                                </span>
                              </div>
                              <div className="text-xs text-rose-100/75 space-y-1">
                                <div>
                                  Pemesan: <strong className="text-white">{ord.customerName}</strong>
                                </div>
                                <div>
                                  Size: {ord.size} · Qty: {ord.qty} · Total:{" "}
                                  <strong className="text-white">
                                    {formatRupiah(ord.totalPrice)}
                                  </strong>
                                </div>
                                {ord.adminNote && (
                                  <div className="mt-2 rounded bg-white/[0.05] px-3 py-2 text-rose-100">
                                    Catatan Admin: {ord.adminNote}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}

                {activeTab === "scrim" && (
                  <>
                    {foundScrims.length === 0 ? (
                      <p className="text-sm text-rose-100/70">
                        Data scrim tidak ditemukan untuk &ldquo;{query}&rdquo;.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {foundScrims.map((sc) => {
                          const meta =
                            SCRIM_STATUS_META[sc.status] ||
                            SCRIM_STATUS_META.pending;
                          return (
                            <div
                              key={sc.id}
                              className="rounded-lg bg-[#140309]/80 border border-rose-200/[0.12] p-4 space-y-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span className="font-mono text-xs font-bold text-[#f5c451]">
                                    {sc.scrimCode}
                                  </span>
                                  <h3 className="font-display text-base font-bold text-white">
                                    {sc.teamName}
                                  </h3>
                                </div>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${meta.cls}`}
                                >
                                  {meta.label}
                                </span>
                              </div>
                              <div className="text-xs text-rose-100/75">
                                {sc.gameName} · {sc.format} · {sc.preferredDate}{" "}
                                ({sc.preferredTime} WIB)
                              </div>
                              {sc.adminNote && (
                                <div className="rounded bg-white/[0.05] px-3 py-2 text-xs text-rose-100">
                                  Catatan Admin: {sc.adminNote}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}

                {activeTab === "tournament" && (
                  <>
                    {foundTRegs.length === 0 ? (
                      <p className="text-sm text-rose-100/70">
                        Pendaftaran tournament tidak ditemukan untuk &ldquo;
                        {query}&rdquo;.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {foundTRegs.map((reg) => {
                          const meta =
                            TOURNAMENT_STATUS_META[reg.status] ||
                            TOURNAMENT_STATUS_META.pending;
                          return (
                            <div
                              key={reg.id}
                              className="rounded-lg bg-[#140309]/80 border border-rose-200/[0.12] p-4 space-y-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span className="font-mono text-xs font-bold text-[#f5c451]">
                                    {reg.regCode}
                                  </span>
                                  <h3 className="font-display text-base font-bold text-white">
                                    {reg.teamName}
                                  </h3>
                                </div>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${meta.cls}`}
                                >
                                  {meta.label}
                                </span>
                              </div>
                              <div className="text-xs text-rose-100/75">
                                {reg.tournamentTitle} · {reg.game}
                                {reg.captainName
                                  ? ` · PIC: ${reg.captainName}`
                                  : ""}
                              </div>
                              {reg.adminNote && (
                                <div className="rounded bg-white/[0.05] px-3 py-2 text-xs text-rose-100">
                                  Catatan Panitia: {reg.adminNote}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </section>

          {/* Inline Scrim Request Form (when toggled open on Scrim tab) */}
          {activeTab === "scrim" && scrimFormOpen && (
            <motion.section
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl bg-[#22060f]/80 backdrop-blur-sm border border-rose-200/[0.16] p-6 sm:p-8 space-y-6"
            >
              <div className="border-b border-rose-200/[0.10] pb-4">
                <h2 className="font-display text-2xl font-bold uppercase text-white">
                  Form Pengajuan Scrim
                </h2>
                <p className="text-xs sm:text-sm text-rose-100/75 mt-1">
                  Setelah dikirim, tim kamu otomatis masuk ke daftar Riwayat
                  Scrim dan terhubung ke WhatsApp PIC Godlike Novus.
                </p>
              </div>

              {submittedScrimCode ? (
                <div className="rounded-xl bg-[#140309]/85 border border-emerald-400/25 p-6 space-y-4">
                  <div className="text-xs font-semibold text-emerald-300">
                    Scrim Request Berhasil Tercatat
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="text-xs text-rose-100/60 block">
                        Kode Scrim Kamu
                      </span>
                      <span className="font-mono text-2xl font-bold text-white">
                        {submittedScrimCode}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(submittedScrimCode);
                          setCopiedCode(true);
                          setTimeout(() => setCopiedCode(false), 2000);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                      >
                        {copiedCode ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-300" />
                            Disalin
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Salin Kode
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSubmittedScrimCode(null);
                          setTeamName("");
                          setNotes("");
                        }}
                        className="rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 px-4 py-2 text-xs font-semibold cursor-pointer"
                      >
                        Ajukan Lagi
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmitScrim}
                  className="grid grid-cols-1 md:grid-cols-2 gap-4"
                >
                  <div>
                    <label className="block text-xs font-semibold text-rose-100/85 mb-1.5">
                      Nama Tim Lawan *
                    </label>
                    <input
                      type="text"
                      required
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="Contoh: Alter Ego Academy"
                      className="w-full rounded-lg bg-[#140309]/80 border border-rose-200/[0.14] px-3.5 py-2.5 text-sm text-white placeholder-rose-200/40 focus:outline-none focus:border-white/40"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-rose-100/85 mb-1.5">
                      Divisi Game *
                    </label>
                    <select
                      value={gameName}
                      onChange={(e) => setGameName(e.target.value)}
                      className="w-full rounded-lg bg-[#140309]/80 border border-rose-200/[0.14] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-white/40"
                    >
                      {activeGames.map((g) => (
                        <option key={g.id} value={g.name} className="bg-zinc-950">
                          {g.name}
                        </option>
                      ))}
                      {activeGames.length === 0 && (
                        <option value="Honor of Kings" className="bg-zinc-950">
                          Honor of Kings
                        </option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-rose-100/85 mb-1.5">
                      Nama PIC / Kapten *
                    </label>
                    <input
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Nama kapten / manager tim"
                      className="w-full rounded-lg bg-[#140309]/80 border border-rose-200/[0.14] px-3.5 py-2.5 text-sm text-white placeholder-rose-200/40 focus:outline-none focus:border-white/40"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-rose-100/85 mb-1.5">
                      Nomor WhatsApp Aktif *
                    </label>
                    <input
                      type="tel"
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="w-full rounded-lg bg-[#140309]/80 border border-rose-200/[0.14] px-3.5 py-2.5 text-sm text-white placeholder-rose-200/40 focus:outline-none focus:border-white/40"
                    />
                  </div>

                  {activePics.length > 0 && (
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-rose-100/85 mb-1.5">
                        Tujuan PIC Godlike Novus
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {activePics.map((pic) => (
                          <button
                            key={pic.id}
                            type="button"
                            onClick={() => setSelectedPicId(pic.id)}
                            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                              selectedPic?.id === pic.id
                                ? "bg-white text-zinc-950 border-white"
                                : "bg-[#140309]/80 text-rose-100/80 border-rose-200/[0.14] hover:border-white/30"
                            }`}
                          >
                            {pic.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-rose-100/85 mb-1.5">
                      Tanggal Scrim
                    </label>
                    <input
                      type="date"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full rounded-lg bg-[#140309]/80 border border-rose-200/[0.14] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-white/40"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-rose-100/85 mb-1.5">
                        Jam (WIB)
                      </label>
                      <input
                        type="time"
                        value={preferredTime}
                        onChange={(e) => setPreferredTime(e.target.value)}
                        className="w-full rounded-lg bg-[#140309]/80 border border-rose-200/[0.14] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-white/40"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-rose-100/85 mb-1.5">
                        Format
                      </label>
                      <select
                        value={format}
                        onChange={(e) => setFormat(e.target.value)}
                        className="w-full rounded-lg bg-[#140309]/80 border border-rose-200/[0.14] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-white/40"
                      >
                        {["BO1", "BO2", "BO3", "BO5", "2 Game", "3 Game"].map(
                          (f) => (
                            <option key={f} value={f} className="bg-zinc-950">
                              {f}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-rose-100/85 mb-1.5">
                      Catatan (Opsional)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Mis. Rank tim, draft mode, atau permintaan khusus"
                      className="w-full rounded-lg bg-[#140309]/80 border border-rose-200/[0.14] px-3.5 py-2.5 text-sm text-white placeholder-rose-200/40 focus:outline-none focus:border-white/40"
                    />
                  </div>

                  <div className="md:col-span-2 pt-2">
                    <button
                      type="submit"
                      disabled={submittingScrim}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 disabled:opacity-50 px-6 py-3 text-sm font-semibold transition cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {submittingScrim
                        ? "Mengirim..."
                        : "Kirim Scrim Request & Konfirmasi WA"}
                    </button>
                  </div>
                </form>
              )}
            </motion.section>
          )}

          {/* PUBLIC SCRIM HISTORY (Visible on Scrim tab) */}
          {activeTab === "scrim" && (
            <section id="history" className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#f5c451]">
                    <History className="w-3.5 h-3.5" />
                    Riwayat Pertandingan Scrim
                  </span>
                  <h2 className="font-display text-2xl sm:text-4xl font-bold uppercase tracking-tight text-white mt-1">
                    SCRIM <span className="text-[#ff6b81]">HISTORY</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-rose-100/75 mt-1">
                    Daftar tim yang pernah dan terjadwal melakukan scrim bersama
                    Godlike Novus Esports.
                  </p>
                </div>

                {/* Compact Summary Stats */}
                <div className="flex items-center gap-5 text-xs">
                  <div className="rounded-lg bg-[#22060f]/75 border border-rose-200/[0.10] px-4 py-2.5">
                    <span className="block text-rose-100/60">Total Scrim</span>
                    <span className="font-display text-xl font-bold text-white">
                      {scrimHistory.length}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#22060f]/75 border border-rose-200/[0.10] px-4 py-2.5">
                    <span className="block text-rose-100/60">Terjadwal</span>
                    <span className="font-display text-xl font-bold text-emerald-300">
                      {totalApprovedScrims}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#22060f]/75 border border-rose-200/[0.10] px-4 py-2.5">
                    <span className="block text-rose-100/60">Selesai</span>
                    <span className="font-display text-xl font-bold text-sky-300">
                      {totalCompletedScrims}
                    </span>
                  </div>
                </div>
              </div>

              {/* Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: "all", label: "Semua" },
                    { id: "completed", label: "Selesai" },
                    { id: "approved", label: "Disetujui" },
                    { id: "pending", label: "Menunggu" },
                  ].map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setHistoryFilterStatus(st.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        historyFilterStatus === st.id
                          ? "bg-white text-zinc-950"
                          : "bg-[#22060f]/75 text-rose-100/80 border border-rose-200/[0.10] hover:border-rose-200/30 hover:text-white"
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {historyGames.length > 1 && (
                    <select
                      value={historyFilterGame}
                      onChange={(e) => setHistoryFilterGame(e.target.value)}
                      className="rounded-lg bg-[#22060f]/80 border border-rose-200/[0.12] px-3 py-1.5 text-xs text-white focus:outline-none"
                    >
                      <option value="all" className="bg-zinc-950">
                        Semua Game
                      </option>
                      {historyGames.map((g) => (
                        <option key={g} value={g} className="bg-zinc-950">
                          {g}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="text"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Filter nama tim..."
                    className="rounded-lg bg-[#22060f]/80 border border-rose-200/[0.12] px-3 py-1.5 text-xs text-white placeholder-rose-200/45 focus:outline-none focus:border-white/35"
                  />
                </div>
              </div>

              {/* History Cards Grid */}
              {filteredHistory.length === 0 ? (
                <div className="rounded-xl bg-[#22060f]/75 border border-rose-200/[0.10] p-12 text-center space-y-3">
                  <p className="text-sm text-rose-100/75">
                    Belum ada riwayat scrim yang cocok dengan filter ini.
                  </p>
                  <button
                    type="button"
                    onClick={() => setScrimFormOpen(true)}
                    className="inline-flex items-center gap-2 rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    Jadi Tim Pertama yang Scrim
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredHistory.map((item) => {
                    const meta =
                      SCRIM_STATUS_META[item.status] ||
                      SCRIM_STATUS_META.pending;
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl bg-[#22060f]/75 hover:bg-[#2d0814]/90 backdrop-blur-sm border border-rose-200/[0.10] hover:border-rose-200/[0.24] p-5 flex flex-col justify-between gap-4 transition"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#f5c451]">
                              {item.gameName}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${meta.cls}`}
                            >
                              {meta.label}
                            </span>
                          </div>

                          <div>
                            <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                              {item.teamName}
                            </h3>
                            <span className="font-mono text-[11px] text-rose-200/55">
                              vs Godlike Novus · {item.format}
                            </span>
                          </div>

                          {item.adminNote && (
                            <div className="rounded-lg bg-[#140309]/70 border border-rose-200/[0.08] px-3 py-2 text-xs text-rose-100/85">
                              {item.adminNote}
                            </div>
                          )}
                        </div>

                        <div className="pt-3 border-t border-rose-200/[0.08] flex items-center justify-between text-[11px] text-rose-100/65">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-rose-300/70" />
                            {item.preferredDate && item.preferredDate !== "-"
                              ? item.preferredDate
                              : new Date(item.createdAt).toLocaleDateString(
                                  "id-ID",
                                  {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  }
                                )}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-rose-300/70" />
                            {item.preferredTime && item.preferredTime !== "-"
                              ? `${item.preferredTime} WIB`
                              : item.scrimCode}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </main>
      </div>
    </SmoothScrollProvider>
  );
}
