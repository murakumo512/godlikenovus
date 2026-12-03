"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Crown,
  ExternalLink,
  Eye,
  EyeOff,
  GitBranch,
  RefreshCw,
  Shuffle,
  Trophy,
  Users,
} from "lucide-react";
import {
  TournamentBracket,
  TournamentItem,
  TournamentRegistration,
} from "@/lib/types";
import {
  createEmptyBracket,
  setBracketMatchWinner,
} from "@/lib/bracket-utils";

export function AdminBracketEditor({
  tournaments,
  registrations,
  onUpdateTournament,
  onReloadRegistrations,
}: {
  tournaments: TournamentItem[];
  registrations: TournamentRegistration[];
  onUpdateTournament: (idx: number, patch: Partial<TournamentItem>) => void;
  onReloadRegistrations: () => Promise<void>;
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [newSize, setNewSize] = useState<4 | 8 | 16 | 32>(8);

  if (tournaments.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-8 text-center text-xs text-zinc-500">
        Tambahkan minimal 1 tournament terlebih dahulu di tab{" "}
        <strong>Daftar Tournament</strong> sebelum membuat Bracket Tree.
      </div>
    );
  }

  const safeIdx = Math.min(selectedIdx, tournaments.length - 1);
  const active = tournaments[safeIdx];
  const bracket = active.bracket;

  const setBracket = (next: TournamentBracket) => {
    onUpdateTournament(safeIdx, { bracket: next });
  };

  const getEligibleTeams = () => {
    const regs = registrations.filter(
      (r) => r.tournamentId === active.id && r.status !== "rejected"
    );
    return regs.map((r) => r.teamName);
  };

  const handleGenerate = (size: 4 | 8 | 16 | 32, seedTeams: string[] = []) => {
    if (
      bracket &&
      bracket.rounds.length > 0 &&
      !confirm(
        `Reset & buat ulang bracket ${size} tim untuk "${active.title}"?`
      )
    ) {
      return;
    }
    setBracket(createEmptyBracket(size, seedTeams));
  };

  const handleAutoSeed = async (shuffle: boolean) => {
    await onReloadRegistrations();
    const teams = getEligibleTeams();
    if (teams.length === 0) {
      alert(
        "Belum ada tim pendaftar aktif untuk tournament ini. Anda tetap bisa isi nama tim manual di Round 1."
      );
      return;
    }
    const ordered = shuffle
      ? [...teams].sort(() => Math.random() - 0.5)
      : teams;
    const size: 4 | 8 | 16 | 32 =
      ordered.length <= 4
        ? 4
        : ordered.length <= 8
          ? 8
          : ordered.length <= 16
            ? 16
            : 32;
    setNewSize(size);
    setBracket(createEmptyBracket(size, ordered));
  };

  const updateRoundMeta = (
    rIdx: number,
    patch: { name?: string; bestOf?: string }
  ) => {
    if (!bracket) return;
    const rounds = bracket.rounds.map((r, i) =>
      i === rIdx ? { ...r, ...patch } : r
    );
    setBracket({ ...bracket, rounds });
  };

  const updateMatch = (
    rIdx: number,
    mIdx: number,
    patch: Partial<TournamentBracket["rounds"][number]["matches"][number]>
  ) => {
    if (!bracket) return;
    const rounds = bracket.rounds.map((r, ri) =>
      ri !== rIdx
        ? r
        : {
            ...r,
            matches: r.matches.map((m, mi) =>
              mi === mIdx ? { ...m, ...patch } : m
            ),
          }
    );
    setBracket({ ...bracket, rounds });
  };

  return (
    <div className="space-y-5">
      {/* Top Bar: Select Tournament + Actions */}
      <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs font-semibold text-zinc-700">
              Pilih Tournament:
            </label>
            <select
              value={safeIdx}
              onChange={(e) => setSelectedIdx(Number(e.target.value))}
              className="rounded border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-900"
            >
              {tournaments.map((t, i) => (
                <option key={t.id} value={i}>
                  {t.title} ({t.game})
                </option>
              ))}
            </select>

            {bracket && (
              <button
                type="button"
                onClick={() =>
                  setBracket({ ...bracket, enabled: bracket.enabled === false })
                }
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  bracket.enabled !== false
                    ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                    : "border-zinc-300 bg-zinc-200 text-zinc-600"
                }`}
              >
                {bracket.enabled !== false ? (
                  <>
                    <Eye className="w-3 h-3" /> Bracket Tampil (ON)
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3 h-3" /> Bracket Sembunyi (OFF)
                  </>
                )}
              </button>
            )}
          </div>

          <Link
            href={`/bracket?id=${encodeURIComponent(active.id)}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded bg-zinc-900 hover:bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Lihat Halaman /bracket
          </Link>
        </div>

        {/* Size + Generate + Auto-Seed Controls */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-200">
          <span className="text-[11px] font-semibold text-zinc-600">
            Jumlah Tim:
          </span>
          {([4, 8, 16, 32] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setNewSize(sz)}
              className={`rounded px-2.5 py-1 text-xs font-bold cursor-pointer border ${
                newSize === sz
                  ? "bg-red-600 border-red-600 text-white"
                  : "bg-white border-zinc-300 text-zinc-700 hover:bg-zinc-100"
              }`}
            >
              {sz} Tim
            </button>
          ))}

          <button
            type="button"
            onClick={() => handleGenerate(newSize)}
            className="inline-flex items-center gap-1.5 rounded bg-red-600 hover:bg-red-700 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer ml-1"
          >
            <GitBranch className="w-3.5 h-3.5" />
            {bracket ? "Reset Bracket" : "Buat Bracket"}
          </button>

          <button
            type="button"
            onClick={() => handleAutoSeed(false)}
            className="inline-flex items-center gap-1.5 rounded border border-zinc-300 bg-white hover:bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-800 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-red-600" />
            Isi dari Pendaftar
          </button>

          <button
            type="button"
            onClick={() => handleAutoSeed(true)}
            className="inline-flex items-center gap-1.5 rounded border border-zinc-300 bg-white hover:bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-800 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5 text-amber-600" />
            Isi &amp; Acak Seed
          </button>
        </div>
      </div>

      {/* Bracket Round-by-Round Editor */}
      {!bracket || bracket.rounds.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-8 text-center text-xs text-zinc-500">
          Pilih jumlah tim (4 / 8 / 16 / 32) lalu klik{" "}
          <strong>Buat Bracket</strong> atau <strong>Isi dari Pendaftar</strong>
          . Jangan lupa klik <strong>Simpan Perubahan</strong> di kanan atas!
        </div>
      ) : (
        <div className="space-y-4">
          {bracket.champion && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-900 text-xs font-bold">
                <Crown className="w-4 h-4 text-amber-600" />
                Grand Champion: {bracket.champion}
              </div>
              <span className="text-[11px] text-amber-700">
                Klik Simpan Perubahan agar tampil di /bracket
              </span>
            </div>
          )}

          <div className="overflow-x-auto pb-3">
            <div className="flex items-start gap-4 min-w-max">
              {bracket.rounds.map((round, rIdx) => {
                const isFinal = rIdx === bracket.rounds.length - 1;
                return (
                  <div
                    key={round.id}
                    className="w-[290px] shrink-0 rounded-lg border border-zinc-200 bg-white p-3 space-y-3"
                  >
                    {/* Round Header */}
                    <div className="flex items-center gap-2 border-b border-zinc-100 pb-2">
                      <input
                        type="text"
                        value={round.name}
                        onChange={(e) =>
                          updateRoundMeta(rIdx, { name: e.target.value })
                        }
                        className="flex-1 rounded border border-zinc-200 px-2 py-1 text-xs font-bold text-zinc-900"
                      />
                      <select
                        value={round.bestOf || "BO3"}
                        onChange={(e) =>
                          updateRoundMeta(rIdx, { bestOf: e.target.value })
                        }
                        className="rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-bold text-red-700"
                      >
                        <option value="BO1">BO1</option>
                        <option value="BO3">BO3</option>
                        <option value="BO5">BO5</option>
                        <option value="BO7">BO7</option>
                      </select>
                    </div>

                    {/* Matches */}
                    <div className="space-y-2.5">
                      {round.matches.map((m, mIdx) => (
                        <div
                          key={m.id}
                          className={`rounded-md border p-2.5 space-y-2 ${
                            isFinal
                              ? "border-amber-300 bg-amber-50/40"
                              : "border-zinc-200 bg-zinc-50/60"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5 text-[10px]">
                            <span className="font-bold text-zinc-500 uppercase">
                              {isFinal ? (
                                <span className="inline-flex items-center gap-1 text-amber-700">
                                  <Trophy className="w-3 h-3" /> Grand Final
                                </span>
                              ) : (
                                `Match ${mIdx + 1}`
                              )}
                            </span>
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                value={m.schedule || ""}
                                onChange={(e) =>
                                  updateMatch(rIdx, mIdx, {
                                    schedule: e.target.value,
                                  })
                                }
                                placeholder="Jam (mis. 19:00)"
                                className="w-24 rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] text-zinc-700"
                              />
                              <select
                                value={m.status || "upcoming"}
                                onChange={(e) =>
                                  updateMatch(rIdx, mIdx, {
                                    status: e.target.value as
                                      | "upcoming"
                                      | "live"
                                      | "done",
                                  })
                                }
                                className="rounded border border-zinc-200 bg-white px-1 py-0.5 text-[10px] font-semibold text-zinc-700"
                              >
                                <option value="upcoming">Next</option>
                                <option value="live">LIVE</option>
                                <option value="done">Done</option>
                              </select>
                            </div>
                          </div>

                          {/* Team A */}
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={m.teamA}
                              onChange={(e) =>
                                updateMatch(rIdx, mIdx, {
                                  teamA: e.target.value,
                                })
                              }
                              className="flex-1 min-w-0 rounded border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-900"
                            />
                            <input
                              type="number"
                              min={0}
                              value={m.scoreA ?? ""}
                              onChange={(e) =>
                                updateMatch(rIdx, mIdx, {
                                  scoreA:
                                    e.target.value === ""
                                      ? null
                                      : Number(e.target.value),
                                })
                              }
                              placeholder="-"
                              className="w-11 rounded border border-zinc-200 bg-white px-1.5 py-1 text-center text-xs font-bold text-zinc-900"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setBracket(
                                  setBracketMatchWinner(
                                    bracket,
                                    rIdx,
                                    mIdx,
                                    m.winner === "A" ? null : "A"
                                  )
                                )
                              }
                              title="Tandai Tim A Menang (lanjut ke babak berikutnya)"
                              className={`rounded px-2 py-1 text-[10px] font-bold cursor-pointer ${
                                m.winner === "A"
                                  ? "bg-emerald-600 text-white"
                                  : "bg-zinc-200 text-zinc-600 hover:bg-emerald-100"
                              }`}
                            >
                              WIN
                            </button>
                          </div>

                          {/* Team B */}
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={m.teamB}
                              onChange={(e) =>
                                updateMatch(rIdx, mIdx, {
                                  teamB: e.target.value,
                                })
                              }
                              className="flex-1 min-w-0 rounded border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-900"
                            />
                            <input
                              type="number"
                              min={0}
                              value={m.scoreB ?? ""}
                              onChange={(e) =>
                                updateMatch(rIdx, mIdx, {
                                  scoreB:
                                    e.target.value === ""
                                      ? null
                                      : Number(e.target.value),
                                })
                              }
                              placeholder="-"
                              className="w-11 rounded border border-zinc-200 bg-white px-1.5 py-1 text-center text-xs font-bold text-zinc-900"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setBracket(
                                  setBracketMatchWinner(
                                    bracket,
                                    rIdx,
                                    mIdx,
                                    m.winner === "B" ? null : "B"
                                  )
                                )
                              }
                              title="Tandai Tim B Menang (lanjut ke babak berikutnya)"
                              className={`rounded px-2 py-1 text-[10px] font-bold cursor-pointer ${
                                m.winner === "B"
                                  ? "bg-emerald-600 text-white"
                                  : "bg-zinc-200 text-zinc-600 hover:bg-emerald-100"
                              }`}
                            >
                              WIN
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-[11px] text-zinc-500 flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5 text-red-600" />
            Klik tombol <strong>WIN</strong> pada pemenang di tiap match — nama
            tim otomatis melaju ke babak kanan sampai <strong>Grand Final</strong>{" "}
            &amp; <strong>Champion</strong>!
          </div>
        </div>
      )}
    </div>
  );
}
