import {
  BracketMatch,
  BracketRound,
  TournamentBracket,
} from "./types";

function getRoundLabel(teamsInRound: number): { name: string; bestOf: string } {
  if (teamsInRound === 2) return { name: "Grand Final", bestOf: "BO5" };
  if (teamsInRound === 4) return { name: "Semi Finals", bestOf: "BO3" };
  if (teamsInRound === 8) return { name: "Quarter Finals", bestOf: "BO3" };
  if (teamsInRound === 16) return { name: "Round of 16", bestOf: "BO1" };
  return { name: `Round of ${teamsInRound}`, bestOf: "BO1" };
}

export function createEmptyBracket(
  size: 4 | 8 | 16 | 32,
  seedTeams: string[] = []
): TournamentBracket {
  const rounds: BracketRound[] = [];
  let teamsCount: number = size;
  let rIdx = 0;

  while (teamsCount >= 2) {
    const matchCount = teamsCount / 2;
    const { name, bestOf } = getRoundLabel(teamsCount);
    const matches: BracketMatch[] = [];

    for (let m = 0; m < matchCount; m++) {
      const teamA =
        rIdx === 0 ? (seedTeams[m * 2]?.trim() || `Tim ${m * 2 + 1}`) : "TBD";
      const teamB =
        rIdx === 0
          ? (seedTeams[m * 2 + 1]?.trim() || `Tim ${m * 2 + 2}`)
          : "TBD";

      matches.push({
        id: `r${rIdx}-m${m}`,
        teamA,
        teamB,
        scoreA: null,
        scoreB: null,
        winner: null,
        bestOf,
        schedule: "",
        status: "upcoming",
      });
    }

    rounds.push({
      id: `round-${rIdx}`,
      name,
      bestOf,
      matches,
    });

    teamsCount = matchCount;
    rIdx++;
  }

  return {
    enabled: true,
    size,
    rounds,
    champion: "",
  };
}

/**
 * Propagates a match winner automatically into the next round slot (or champion if Grand Final).
 */
export function setBracketMatchWinner(
  bracket: TournamentBracket,
  roundIdx: number,
  matchIdx: number,
  winner: "A" | "B" | null
): TournamentBracket {
  const rounds: BracketRound[] = bracket.rounds.map((r) => ({
    ...r,
    matches: r.matches.map((m) => ({ ...m })),
  }));

  const match = rounds[roundIdx]?.matches[matchIdx];
  if (!match) return bracket;

  match.winner = winner;
  if (winner) {
    match.status = "done";
  }

  const winningName =
    winner === "A" ? match.teamA : winner === "B" ? match.teamB : "TBD";

  let champion = bracket.champion || "";
  if (roundIdx === rounds.length - 1) {
    champion = winner ? winningName : "";
  } else {
    const nextRound = rounds[roundIdx + 1];
    const nextMatchIdx = Math.floor(matchIdx / 2);
    const nextMatch = nextRound?.matches[nextMatchIdx];
    if (nextMatch) {
      if (matchIdx % 2 === 0) {
        nextMatch.teamA = winningName;
      } else {
        nextMatch.teamB = winningName;
      }
    }
  }

  return {
    ...bracket,
    rounds,
    champion,
  };
}
