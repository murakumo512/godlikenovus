"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GitBranch,
  Plus,
  RefreshCw,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { assetUrl, BASE_PATH } from "@/lib/base-path";
import {
  SiteData,
  TournamentItem,
  TournamentRegistration,
  TournamentRegistrationStatus,
  TournamentStatus,
} from "@/lib/types";
import { ImageField } from "./ImageField";
import { AdminBracketEditor } from "./AdminBracketEditor";
import { AdminFormFieldsEditor } from "./AdminFormFieldsEditor";
import { AdminSpreadsheetToolbar } from "./AdminSpreadsheetTools";
import { TargetFieldDef } from "@/lib/spreadsheet";
import {
  DEFAULT_SOLO_FORM_FIELDS,
  DEFAULT_TEAM_FORM_FIELDS,
  resolveTournamentFormFields,
} from "@/lib/form-presets";

const TOURNAMENT_SOLO_FIELDS: TargetFieldDef[] = [
  { key: "teamName", label: "Nama Player", required: true, aliases: ["nama player", "nama lengkap", "nama", "player"], example: "Budi Santoso" },
  { key: "nickname", label: "Nickname Player (IGN)", required: true, aliases: ["nickname", "ign", "nickname player", "in game name"], example: "GL.Budi" },
  { key: "uid", label: "No. UID Player", required: true, aliases: ["uid", "no uid", "no uid player", "id game"], example: "1234567890" },
  { key: "captainPhone", label: "Nomor WA Aktif", required: true, aliases: ["wa", "whatsapp", "no wa", "nomor wa", "nomor wa aktif", "hp", "phone"], example: "081234567890" },
  { key: "role1", label: "Role 1", required: true, aliases: ["role 1", "role1", "role utama", "role"], example: "Midlane" },
  { key: "role2", label: "Role 2", aliases: ["role 2", "role2", "role cadangan"], example: "Jungle" },
  { key: "notes", label: "Catatan Tambahan", aliases: ["catatan", "notes", "guild"], example: "Internal Guild 184913" },
  { key: "status", label: "Status", aliases: ["status"], example: "approved" },
  { key: "adminNote", label: "Catatan Panitia", aliases: ["catatan panitia", "admin note"], example: "Terverifikasi" },
];

const TOURNAMENT_TEAM_FIELDS: TargetFieldDef[] = [
  { key: "teamName", label: "Nama Tim", required: true, aliases: ["nama tim", "tim", "team", "skuad"], example: "Godlike Academy" },
  { key: "captainName", label: "Nama Kapten / PIC", required: true, aliases: ["kapten", "pic", "nama kapten", "captain", "nama pic"], example: "Riel" },
  { key: "captainPhone", label: "Nomor WA Aktif Kapten", required: true, aliases: ["wa", "whatsapp", "no wa", "nomor wa", "nomor wa aktif", "hp", "phone"], example: "081234567890" },
  { key: "members", label: "Daftar Pemain & UID", required: true, aliases: ["pemain", "anggota", "roster", "daftar pemain", "members", "list pemain"], example: "1. IGN1 (111) | 2. IGN2 (222) | 3. IGN3 (333) | 4. IGN4 (444) | 5. IGN5 (555)" },
  { key: "notes", label: "Catatan Tambahan", aliases: ["catatan", "notes", "komunitas"], example: "Asal komunitas Jakarta" },
  { key: "status", label: "Status", aliases: ["status"], example: "approved" },
  { key: "adminNote", label: "Catatan Panitia", aliases: ["catatan panitia", "admin note"], example: "Slot terkonfirmasi" },
];

export function AdminTournamentsPanel({
  data,
  setData,
}: {
  data: SiteData;
  setData: React.Dispatch<React.SetStateAction<SiteData>>;
}) {
  const [subTab, setSubTab] = useState<
    "tournaments" | "registrations" | "bracket"
  >("tournaments");
  const [registrations, setRegistrations] = useState<TournamentRegistration[]>(
    []
  );
  const [loadingRegs, setLoadingRegs] = useState(false);
  const [filterTournamentId, setFilterTournamentId] = useState("ALL");
  const [sheetMode, setSheetMode] = useState<"solo" | "team">("solo");
  const [searchReg, setSearchReg] = useState("");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const tournaments = data.tournaments || [];

  const updateTournaments = (next: TournamentItem[]) => {
    setData((prev) => ({ ...prev, tournaments: next }));
  };

  const addTournament = () => {
    const newItem: TournamentItem = {
      id: `trn-${Date.now()}`,
      title: "GODLIKE NOVUS CHAMPIONSHIP",
      game: "Honor of Kings",
      registrationType: "team",
      status: "open",
      format: "5v5 · Single Elimination",
      date: "Segera Diumumkan",
      prizePool: "Rp 1.000.000",
      entryFee: "GRATIS",
      maxSlots: 32,
      location: "Online",
      posterImage: "",
      logoImage: "",
      description: "",
      rules: "",
      whatsappContact: "",
      enabled: true,
    };
    updateTournaments([newItem, ...tournaments]);
  };

  const addGclSoloPreset = () => {
    const newItem: TournamentItem = {
      id: `trn-gcl-${Date.now()}`,
      title: "GODLIKE COMMUNITY LEAGUE SEASON 10 BY JMA (SOLO PLAYER)",
      game: "Honor of Kings",
      registrationType: "solo",
      status: "open",
      format: "Solo Player · Internal Event",
      date: "26–27 Desember 2026 · 19.00 WIB",
      prizePool: "Rp 3.000.000",
      entryFee: "GRATIS",
      maxSlots: 64,
      location: "Online (Internal Guild 184913)",
      posterImage: "",
      logoImage: "",
      description:
        "GODLIKE COMMUNITY LEAGUE SEASON 10 BY JMA (INTERNAL EVENT)\n\n26 DESEMBER 2026 = KUALIFIKASI\n27 DESEMBER 2026 = SEMI FINAL & FINAL\nWAKTU MULAI: 19.00 GMT+7 (WIB) *Tentatif\n\nPrize Pool: Rp 3.000.000\n🥇 Juara 1: Rp 1.500.000\n🥈 Juara 2: Rp 900.000\n🥉 Juara 3: Rp 600.000\n\nSUPPORT BY:\nJUST ME AGENCY (JMA) · HANSPRO DESIGN · GODLIKE COMMUNITY",
      rules:
        "1. Wajib sudah join Guild In-Game Godlike (Kode Guild: 184913).\n2. Wajib follow TikTok JMA & TikTok Godlikenovus.\n3. Dilarang ninja atau membuat drama di grup Godlike.",
      whatsappContact: "",
      roles: ["MIDLANE", "JUNGLE", "CLASHLANE", "ROAM", "FARMLANE"],
      agreements: [
        "SAYA SIAP DI KICK DARI GRUP GODLIKE JIKA SAYA NINJA",
        "SAYA SIAP DI KICK JIKA SAYA DRAMA",
      ],
      proofUploads: [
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
          helper:
            "Upload 1 screenshot bukti follow TikTok Godlikenovus (maks. 10 MB)",
          required: true,
        },
      ],
      enabled: true,
    };
    updateTournaments([newItem, ...tournaments]);
  };

  const updateItem = (idx: number, patch: Partial<TournamentItem>) => {
    const next = [...tournaments];
    next[idx] = { ...next[idx], ...patch };
    updateTournaments(next);
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= tournaments.length) return;
    const next = [...tournaments];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    updateTournaments(next);
  };

  const removeItem = (idx: number) => {
    if (!confirm("Hapus tournament ini?")) return;
    updateTournaments(tournaments.filter((_, i) => i !== idx));
  };

  const loadRegistrations = useCallback(async () => {
    setLoadingRegs(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/tournaments?admin=1`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as {
          registrations?: TournamentRegistration[];
        };
        const list = json.registrations || [];
        setRegistrations(list);
        const drafts: Record<string, string> = {};
        list.forEach((r) => {
          drafts[r.id] = r.adminNote || "";
        });
        setNoteDrafts(drafts);
      }
    } finally {
      setLoadingRegs(false);
    }
  }, []);

  useEffect(() => {
    if (subTab === "registrations" || subTab === "bracket") {
      loadRegistrations();
    }
  }, [subTab, loadRegistrations]);

  const updateRegStatus = async (
    id: string,
    status: TournamentRegistrationStatus,
    adminNote?: string
  ) => {
    const res = await fetch(`${BASE_PATH}/api/tournaments`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, adminNote }),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        registration?: TournamentRegistration;
      };
      if (json.registration) {
        setRegistrations((prev) =>
          prev.map((r) => (r.id === id ? json.registration! : r))
        );
      }
    }
  };

  const deleteReg = async (id: string) => {
    if (!confirm("Hapus data pendaftaran tim ini?")) return;
    const res = await fetch(`${BASE_PATH}/api/tournaments?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setRegistrations((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const filteredRegs = registrations.filter((r) => {
    if (
      filterTournamentId !== "ALL" &&
      r.tournamentId !== filterTournamentId
    ) {
      return false;
    }
    if (searchReg.trim()) {
      const q = searchReg.toLowerCase();
      return (
        r.regCode.toLowerCase().includes(q) ||
        r.teamName.toLowerCase().includes(q) ||
        r.captainName.toLowerCase().includes(q) ||
        r.captainPhone.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const selectedTournament =
    filterTournamentId !== "ALL"
      ? tournaments.find((t) => t.id === filterTournamentId) || null
      : null;

  const activeSheetMode: "solo" | "team" = selectedTournament
    ? selectedTournament.registrationType === "solo"
      ? "solo"
      : "team"
    : sheetMode;

  const mapRegToSpreadsheetRow = (
    r: TournamentRegistration,
    mode: "solo" | "team"
  ): Record<string, string | number> => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const row: Record<string, string | number> =
      mode === "solo"
        ? {
            "Kode Reg": r.regCode,
            "Waktu Daftar": new Date(r.createdAt).toLocaleString("id-ID"),
            "Turnamen": r.tournamentTitle,
            "Game": r.game,
            "Nama Player": r.teamName,
            "Nickname Player (IGN)": r.nickname || "",
            "No. UID Player": r.uid || "",
            "Nomor WA Aktif": r.captainPhone,
            "Role 1": r.role1 || "",
            "Role 2": r.role2 || "",
            "Catatan": r.notes || "",
            "Status": r.status,
            "Catatan Panitia": r.adminNote || "",
          }
        : {
            "Kode Reg": r.regCode,
            "Waktu Daftar": new Date(r.createdAt).toLocaleString("id-ID"),
            "Turnamen": r.tournamentTitle,
            "Game": r.game,
            "Nama Tim": r.teamName,
            "Nama Kapten / PIC": r.captainName,
            "Nomor WA Aktif Kapten": r.captainPhone,
            "Daftar Pemain & UID": r.members || "",
            "Catatan": r.notes || "",
            "Status": r.status,
            "Catatan Panitia": r.adminNote || "",
          };
    (r.customAnswers || []).forEach((ca) => {
      const val =
        ca.type === "file" && ca.value.startsWith("/")
          ? `${origin}${ca.value}`
          : ca.value;
      row[ca.label] = val;
    });
    (r.proofs || []).forEach((p) => {
      if (!row[p.label]) {
        row[p.label] = p.url.startsWith("/") ? `${origin}${p.url}` : p.url;
      }
    });
    return row;
  };

  const activeTargetFields: TargetFieldDef[] = (() => {
    const base =
      activeSheetMode === "solo"
        ? TOURNAMENT_SOLO_FIELDS
        : TOURNAMENT_TEAM_FIELDS;
    if (!selectedTournament?.customFields?.length) return base;
    const baseLabels = new Set(base.map((b) => b.label.toLowerCase()));
    const extra: TargetFieldDef[] = selectedTournament.customFields
      .filter(
        (cf) =>
          cf.enabled !== false &&
          !baseLabels.has(cf.label.toLowerCase()) &&
          !["player_name", "nickname", "uid", "whatsapp", "role1", "role2", "team_name", "captain_name", "members", "notes"].includes(cf.id)
      )
      .map((cf) => ({
        key: `custom:${cf.label}`,
        label: cf.label,
        required: Boolean(cf.required),
        aliases: [cf.label.toLowerCase()],
        example: cf.placeholder || (cf.type === "file" ? "Link screenshot" : "Isi sesuai form"),
      }));
    return [...base, ...extra];
  })();

  return (
    <div className="space-y-6">
      {/* Header + Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-red-600" />
            Manajemen Tournament &amp; Pendaftaran
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Tambah banyak tournament, aktif/nonaktifkan masing-masing event, dan
            kelola pendaftar masuk langsung dari web.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab("tournaments")}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              subTab === "tournaments"
                ? "bg-red-600 text-white"
                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
            }`}
          >
            Daftar Tournament ({tournaments.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("registrations")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              subTab === "registrations"
                ? "bg-red-600 text-white"
                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Pendaftar Masuk
          </button>
          <button
            type="button"
            onClick={() => setSubTab("bracket")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              subTab === "bracket"
                ? "bg-red-600 text-white"
                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            Bracket Tree
          </button>
        </div>
      </div>

      {subTab === "bracket" ? (
        <AdminBracketEditor
          tournaments={tournaments}
          registrations={registrations}
          onUpdateTournament={updateItem}
          onReloadRegistrations={loadRegistrations}
        />
      ) : subTab === "tournaments" ? (
        <div className="space-y-6">
          {/* Section Headings Editor */}
          <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-4 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-zinc-700">
              Judul Seksi Tournament di Halaman Utama
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                  Badge Atas
                </label>
                <input
                  type="text"
                  value={data.homeSections.tournamentsBadge || ""}
                  onChange={(e) =>
                    setData((prev) =>
                      prev
                        ? {
                            ...prev,
                            homeSections: {
                              ...prev.homeSections,
                              tournamentsBadge: e.target.value,
                            },
                          }
                        : prev
                    )
                  }
                  placeholder="Official Arena"
                  className="w-full rounded border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                  Judul Putih
                </label>
                <input
                  type="text"
                  value={data.homeSections.tournamentsTitleWhite || ""}
                  onChange={(e) =>
                    setData((prev) =>
                      prev
                        ? {
                            ...prev,
                            homeSections: {
                              ...prev.homeSections,
                              tournamentsTitleWhite: e.target.value,
                            },
                          }
                        : prev
                    )
                  }
                  placeholder="GODLIKE"
                  className="w-full rounded border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                  Judul Aksen Merah
                </label>
                <input
                  type="text"
                  value={data.homeSections.tournamentsTitleAccent || ""}
                  onChange={(e) =>
                    setData((prev) =>
                      prev
                        ? {
                            ...prev,
                            homeSections: {
                              ...prev.homeSections,
                              tournamentsTitleAccent: e.target.value,
                            },
                          }
                        : prev
                    )
                  }
                  placeholder="TOURNAMENTS"
                  className="w-full rounded border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                Subjudul
              </label>
              <input
                type="text"
                value={data.homeSections.tournamentsSubtitle || ""}
                onChange={(e) =>
                  setData((prev) =>
                    prev
                      ? {
                          ...prev,
                          homeSections: {
                            ...prev.homeSections,
                            tournamentsSubtitle: e.target.value,
                          },
                        }
                      : prev
                  )
                }
                placeholder="Daftarkan tim kamu langsung lewat website dan pantau status pendaftaran secara real-time."
                className="w-full rounded border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
              />
            </div>
          </div>

          {/* Add Tournament CTA */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-zinc-600">
              {tournaments.length} Tournament (jangan lupa klik Simpan Perubahan
              di atas)
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={addGclSoloPreset}
                className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 hover:bg-amber-600 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Template GCL Solo Player
              </button>
              <button
                type="button"
                onClick={addTournament}
                className="inline-flex items-center gap-1.5 rounded-md bg-red-600 hover:bg-red-700 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Tambah Tournament Tim
              </button>
            </div>
          </div>

          {tournaments.length === 0 ? (
            <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-8 text-center text-xs text-zinc-500">
              Belum ada tournament. Klik <strong>Tambah Tournament</strong> di
              atas untuk membuat event pertama.
            </div>
          ) : (
            <div className="space-y-4">
              {tournaments.map((t, idx) => {
                const isEnabled = t.enabled !== false;
                return (
                  <div
                    key={t.id}
                    className={`rounded-lg border p-4 space-y-4 transition ${
                      isEnabled
                        ? "border-zinc-200 bg-white"
                        : "border-zinc-200 bg-zinc-50 opacity-75"
                    }`}
                  >
                    {/* Card Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-zinc-900">
                          #{idx + 1} · {t.title || "Tournament Baru"}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateItem(idx, { enabled: !isEnabled })
                          }
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer transition ${
                            isEnabled
                              ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                              : "border-zinc-300 bg-zinc-200 text-zinc-600"
                          }`}
                        >
                          {isEnabled ? (
                            <>
                              <Eye className="w-3 h-3" /> Aktif (ON)
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3 h-3" /> Nonaktif (OFF)
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveItem(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 cursor-pointer"
                          title="Geser ke atas"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveItem(idx, 1)}
                          disabled={idx === tournaments.length - 1}
                          className="p-1.5 rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 cursor-pointer"
                          title="Geser ke bawah"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(idx)}
                          className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer ml-1"
                          title="Hapus tournament"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Main Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                          Nama Tournament
                        </label>
                        <input
                          type="text"
                          value={t.title}
                          onChange={(e) =>
                            updateItem(idx, { title: e.target.value })
                          }
                          className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                          Mode Form Pendaftaran
                        </label>
                        <select
                          value={t.registrationType || "team"}
                          onChange={(e) =>
                            updateItem(idx, {
                              registrationType: e.target.value as
                                | "team"
                                | "solo",
                            })
                          }
                          className="w-full rounded border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
                        >
                          <option value="solo">
                            Solo Player (Role + Komitmen + SS)
                          </option>
                          <option value="team">Tim 5v5 (Nama Tim + Roster)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                          Status Pendaftaran
                        </label>
                        <select
                          value={t.status}
                          onChange={(e) =>
                            updateItem(idx, {
                              status: e.target.value as TournamentStatus,
                            })
                          }
                          className="w-full rounded border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
                        >
                          <option value="open">Open Registration</option>
                          <option value="coming-soon">Coming Soon</option>
                          <option value="ongoing">Ongoing</option>
                          <option value="closed">Closed</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                          Game
                        </label>
                        <input
                          type="text"
                          value={t.game}
                          onChange={(e) =>
                            updateItem(idx, { game: e.target.value })
                          }
                          placeholder="Honor of Kings"
                          className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                          Format
                        </label>
                        <input
                          type="text"
                          value={t.format}
                          onChange={(e) =>
                            updateItem(idx, { format: e.target.value })
                          }
                          placeholder="5v5 · BO3"
                          className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                          Prize Pool
                        </label>
                        <input
                          type="text"
                          value={t.prizePool}
                          onChange={(e) =>
                            updateItem(idx, { prizePool: e.target.value })
                          }
                          placeholder="Rp 5.000.000"
                          className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                          Biaya Daftar
                        </label>
                        <input
                          type="text"
                          value={t.entryFee}
                          onChange={(e) =>
                            updateItem(idx, { entryFee: e.target.value })
                          }
                          placeholder="GRATIS / Rp 50.000"
                          className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-900"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                          Tanggal / Jadwal
                        </label>
                        <input
                          type="text"
                          value={t.date}
                          onChange={(e) =>
                            updateItem(idx, { date: e.target.value })
                          }
                          placeholder="20 Desember 2026"
                          className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                          Lokasi
                        </label>
                        <input
                          type="text"
                          value={t.location || ""}
                          onChange={(e) =>
                            updateItem(idx, { location: e.target.value })
                          }
                          placeholder="Online / Bekasi"
                          className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                          Maks. Slot Tim (0 = Unlimited)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={t.maxSlots ?? 32}
                          onChange={(e) =>
                            updateItem(idx, {
                              maxSlots: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                          WA Panitia (Opsional)
                        </label>
                        <input
                          type="text"
                          value={t.whatsappContact || ""}
                          onChange={(e) =>
                            updateItem(idx, { whatsappContact: e.target.value })
                          }
                          placeholder="62812xxxx (kosong = default)"
                          className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-900"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <ImageField
                        label="Poster Tournament (Opsional — kosong = emblem gradasi merah Godlike)"
                        value={t.posterImage || ""}
                        onChange={(val) =>
                          updateItem(idx, { posterImage: val })
                        }
                      />
                      <ImageField
                        label="Logo Game / Event (Opsional)"
                        value={t.logoImage || ""}
                        onChange={(val) => updateItem(idx, { logoImage: val })}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                          Deskripsi Singkat
                        </label>
                        <textarea
                          rows={3}
                          value={t.description || ""}
                          onChange={(e) =>
                            updateItem(idx, { description: e.target.value })
                          }
                          placeholder="Detail event, babak penyisihan, live stream, dll."
                          className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                          Peraturan / Rules
                        </label>
                        <textarea
                          rows={3}
                          value={t.rules || ""}
                          onChange={(e) =>
                            updateItem(idx, { rules: e.target.value })
                          }
                          placeholder="1. Wajib hadir 15 menit sebelum match..."
                          className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-900"
                        />
                      </div>
                    </div>

                    {/* Dynamic CRUD Form Builder per Tournament */}
                    <AdminFormFieldsEditor
                      title="CRUD Isi Form Pendaftaran (Label, Hint, Tipe, Upload SS)"
                      subtitle="Bebas tambah, ubah teks hint/placeholder, urutkan, sembunyikan, atau hapus pertanyaan form untuk tournament ini."
                      fields={
                        t.customFields && t.customFields.length > 0
                          ? t.customFields
                          : resolveTournamentFormFields(t)
                      }
                      onChange={(nextFields) =>
                        updateItem(idx, { customFields: nextFields })
                      }
                      presets={[
                        {
                          label: "Preset Solo (GCL)",
                          fields: DEFAULT_SOLO_FORM_FIELDS,
                        },
                        {
                          label: "Preset Tim + SS TikTok",
                          fields: DEFAULT_TEAM_FORM_FIELDS,
                        },
                      ]}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Registrations Manager Sub-Tab */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={filterTournamentId}
              onChange={(e) => {
                const nextId = e.target.value;
                setFilterTournamentId(nextId);
                const picked = tournaments.find((t) => t.id === nextId);
                if (picked) {
                  setSheetMode(
                    picked.registrationType === "solo" ? "solo" : "team"
                  );
                }
              }}
              className="rounded border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900"
            >
              <option value="ALL">Semua Tournament</option>
              {tournaments.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={searchReg}
              onChange={(e) => setSearchReg(e.target.value)}
              placeholder="Cari kode TRN, nama tim, kapten, atau WA..."
              className="flex-1 min-w-[200px] rounded border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900"
            />
            <button
              type="button"
              onClick={loadRegistrations}
              className="inline-flex items-center gap-1.5 rounded border border-zinc-300 bg-white hover:bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingRegs ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50/80 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {selectedTournament ? (
                <span className="text-xs font-semibold text-zinc-800">
                  Export / Template Khusus:{" "}
                  <span className="text-red-700">{selectedTournament.title}</span>{" "}
                  ({activeSheetMode === "solo" ? "Solo Player" : "Tim 5v5"} ·{" "}
                  {filteredRegs.length} pendaftar)
                </span>
              ) : (
                <>
                  <span className="text-xs font-semibold text-zinc-700">
                    Semua Tournament (1 Sheet per Tournament) · Template:
                  </span>
                  <div className="inline-flex rounded-md border border-zinc-300 bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => setSheetMode("solo")}
                      className={`rounded px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        sheetMode === "solo"
                          ? "bg-red-600 text-white"
                          : "text-zinc-600 hover:text-zinc-900"
                      }`}
                    >
                      Solo Player
                    </button>
                    <button
                      type="button"
                      onClick={() => setSheetMode("team")}
                      className={`rounded px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        sheetMode === "team"
                          ? "bg-red-600 text-white"
                          : "text-zinc-600 hover:text-zinc-900"
                      }`}
                    >
                      Tim 5v5
                    </button>
                  </div>
                </>
              )}
            </div>

            <AdminSpreadsheetToolbar
              key={`trn-sheet-${selectedTournament?.id || "ALL"}-${activeSheetMode}`}
              title={
                selectedTournament
                  ? `${selectedTournament.title} (${
                      activeSheetMode === "solo" ? "Solo Player" : "Tim 5v5"
                    })`
                  : `Pendaftar Tournament (${
                      activeSheetMode === "solo" ? "Solo Player" : "Tim 5v5"
                    })`
              }
              sheetName={
                selectedTournament
                  ? selectedTournament.title
                  : activeSheetMode === "solo"
                    ? "Pendaftar Solo"
                    : "Pendaftar Tim"
              }
              filePrefix={
                selectedTournament
                  ? `pendaftar-${selectedTournament.title
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/^-|-$/g, "")}`
                  : "pendaftar-semua-tournament"
              }
              targetFields={activeTargetFields}
              extraImportControls={
                <div className="flex flex-wrap items-center gap-3">
                  <label className="text-xs font-semibold text-zinc-700">
                    Masukkan data import (
                    {activeSheetMode === "solo" ? "Solo Player" : "Tim 5v5"}) ke
                    Tournament:
                  </label>
                  <select
                    value={
                      filterTournamentId !== "ALL"
                        ? filterTournamentId
                        : tournaments.find(
                            (t) =>
                              (t.registrationType || "team") === activeSheetMode
                          )?.id ||
                          tournaments[0]?.id ||
                          ""
                    }
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setFilterTournamentId(nextId);
                      const picked = tournaments.find((t) => t.id === nextId);
                      if (picked) {
                        setSheetMode(
                          picked.registrationType === "solo" ? "solo" : "team"
                        );
                      }
                    }}
                    className="rounded border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
                  >
                    {tournaments.map((t) => (
                      <option key={t.id} value={t.id}>
                        [{t.registrationType === "solo" ? "SOLO" : "TIM"}]{" "}
                        {t.title} ({t.game})
                      </option>
                    ))}
                  </select>
                </div>
              }
              getExportRows={() => {
                if (selectedTournament) {
                  return filteredRegs.map((r) =>
                    mapRegToSpreadsheetRow(r, activeSheetMode)
                  );
                }
                const modeRegs = filteredRegs.filter((r) =>
                  activeSheetMode === "solo"
                    ? r.registrationType === "solo"
                    : r.registrationType !== "solo"
                );
                return modeRegs.map((r) =>
                  mapRegToSpreadsheetRow(r, activeSheetMode)
                );
              }}
              getExportSheets={
                selectedTournament
                  ? undefined
                  : () => {
                      // Export 1 separate sheet tab per tournament so data never mixes
                      const byTrn = new Map<
                        string,
                        {
                          title: string;
                          mode: "solo" | "team";
                          regs: TournamentRegistration[];
                        }
                      >();
                      tournaments.forEach((t) => {
                        byTrn.set(t.id, {
                          title: t.title,
                          mode:
                            t.registrationType === "solo" ? "solo" : "team",
                          regs: [],
                        });
                      });
                      filteredRegs.forEach((r) => {
                        const existing = byTrn.get(r.tournamentId);
                        if (existing) {
                          existing.regs.push(r);
                        } else {
                          byTrn.set(r.tournamentId, {
                            title: r.tournamentTitle || r.tournamentId,
                            mode:
                              r.registrationType === "solo" ? "solo" : "team",
                            regs: [r],
                          });
                        }
                      });
                      return Array.from(byTrn.values()).map((grp) => ({
                        sheetName: grp.title,
                        rows: grp.regs.map((r) =>
                          mapRegToSpreadsheetRow(r, grp.mode)
                        ),
                      }));
                    }
              }
              onImportRows={async (rows) => {
                const normalizedRows = rows.map((row) => {
                  const cleanFields: Record<string, string> = {};
                  const extraCustom = [...row.customAnswers];
                  Object.entries(row.fields).forEach(([k, v]) => {
                    if (k.startsWith("custom:")) {
                      extraCustom.push({
                        label: k.slice("custom:".length),
                        value: v,
                      });
                    } else {
                      cleanFields[k] = v;
                    }
                  });
                  return { fields: cleanFields, customAnswers: extraCustom };
                });

                const targetTrn =
                  selectedTournament ||
                  tournaments.find(
                    (t) => (t.registrationType || "team") === activeSheetMode
                  ) ||
                  tournaments[0];
                const res = await fetch(`${BASE_PATH}/api/admin/import`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    entity: "tournaments",
                    rows: normalizedRows,
                    meta: targetTrn
                      ? {
                          tournamentId: targetTrn.id,
                          tournamentTitle: targetTrn.title,
                          game: targetTrn.game,
                          registrationType:
                            targetTrn.registrationType === "solo"
                              ? "solo"
                              : "team",
                        }
                      : { registrationType: activeSheetMode },
                  }),
                });
                const json = (await res.json()) as {
                  imported?: number;
                  error?: string;
                };
                if (!res.ok)
                  throw new Error(json.error || "Gagal import pendaftar.");
                await loadRegistrations();
                return { imported: json.imported || 0 };
              }}
            />
          </div>

          {filteredRegs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-8 text-center text-xs text-zinc-500">
              {loadingRegs
                ? "Memuat data pendaftaran..."
                : "Belum ada tim yang mendaftar."}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRegs.map((reg) => (
                <div
                  key={reg.id}
                  className="rounded-lg border border-zinc-200 bg-white p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded">
                          {reg.regCode}
                        </span>
                        <span className="text-sm font-bold text-zinc-900">
                          {reg.teamName}
                        </span>
                        <span className="text-xs text-zinc-500">
                          · {reg.tournamentTitle} ({reg.game})
                        </span>
                      </div>
                      <div className="text-xs text-zinc-600 mt-1">
                        Kapten: <strong>{reg.captainName}</strong> · WA:{" "}
                        <strong>{reg.captainPhone}</strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={reg.status}
                        onChange={(e) =>
                          updateRegStatus(
                            reg.id,
                            e.target.value as TournamentRegistrationStatus,
                            noteDrafts[reg.id] ?? reg.adminNote
                          )
                        }
                        className="rounded border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-900"
                      >
                        <option value="pending">Pending</option>
                        <option value="approved">Disetujui (Approved)</option>
                        <option value="checked-in">Checked-In</option>
                        <option value="rejected">Ditolak</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteReg(reg.id)}
                        className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Hapus pendaftaran"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {reg.registrationType === "solo" && (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {reg.nickname && (
                        <span className="rounded bg-zinc-100 border border-zinc-200 px-2 py-0.5 font-semibold text-zinc-800">
                          IGN: {reg.nickname}
                        </span>
                      )}
                      {reg.uid && (
                        <span className="rounded bg-zinc-100 border border-zinc-200 px-2 py-0.5 font-mono text-zinc-700">
                          UID: {reg.uid}
                        </span>
                      )}
                      {reg.role1 && (
                        <span className="rounded bg-red-50 border border-red-200 px-2 py-0.5 font-semibold text-red-700">
                          Role 1: {reg.role1}
                        </span>
                      )}
                      {reg.role2 && (
                        <span className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 font-semibold text-amber-800">
                          Role 2: {reg.role2}
                        </span>
                      )}
                    </div>
                  )}

                  {reg.customAnswers && reg.customAnswers.length > 0 && (
                    <div className="rounded bg-zinc-50 border border-zinc-200 p-2.5 space-y-1 text-xs">
                      <span className="block text-[10px] font-semibold uppercase text-zinc-500">
                        Detail Jawaban Form:
                      </span>
                      {reg.customAnswers
                        .filter((a) => a.type !== "file")
                        .map((ans, aIdx) => (
                          <div key={aIdx} className="text-zinc-700">
                            <span className="font-semibold text-zinc-900">
                              {ans.label}:
                            </span>{" "}
                            <span className="whitespace-pre-line">
                              {ans.value}
                            </span>
                          </div>
                        ))}
                    </div>
                  )}

                  {reg.proofs && reg.proofs.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="block text-[10px] font-semibold uppercase text-zinc-500">
                        Bukti Screenshot ({reg.proofs.length}):
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {reg.proofs.map((pf, pIdx) => (
                          <a
                            key={pIdx}
                            href={assetUrl(pf.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 hover:border-red-400 p-1.5 pr-2.5 transition"
                          >
                            <img
                              src={assetUrl(pf.url)}
                              alt={pf.label}
                              className="w-10 h-10 rounded object-contain bg-black shrink-0"
                            />
                            <span className="text-[11px] font-medium text-zinc-700 group-hover:text-red-700 max-w-[160px] truncate">
                              {pf.label}
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {reg.members && reg.members !== "-" && reg.registrationType !== "solo" && (
                    <div className="rounded bg-zinc-50 border border-zinc-200 p-2.5 text-xs text-zinc-700 whitespace-pre-line">
                      <span className="block text-[10px] font-semibold uppercase text-zinc-500 mb-1">
                        Daftar Player / IGN:
                      </span>
                      {reg.members}
                    </div>
                  )}

                  {reg.notes && reg.notes !== "-" && (
                    <div className="text-xs text-zinc-600">
                      Catatan Tim: {reg.notes}
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={noteDrafts[reg.id] ?? ""}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({
                          ...prev,
                          [reg.id]: e.target.value,
                        }))
                      }
                      placeholder="Catatan Panitia (mis. link grup WA / jadwal match)..."
                      className="flex-1 rounded border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-900"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateRegStatus(reg.id, reg.status, noteDrafts[reg.id])
                      }
                      className="rounded bg-zinc-900 hover:bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      Simpan Catatan
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
