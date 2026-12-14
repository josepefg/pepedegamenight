
import { CONFIG } from "./config.js?v=40.1";

import {
  mean,
  median,
  round,
  hours
} from "./utils.js?v=40.1";

import {
  playerName
} from "./data.js?v=40.1";

/* =========================
   ESTRUTURA ESTATÍSTICA
========================= */

export function createStats() {
  return {
    plays: 0,
    wins: 0,
    losses: 0,
    known: 0,
    neutral: 0,

    minutes: 0,
    timedPlays: 0,

    competitive: 0,
    cooperative: 0,

    games: new Set(),
    players: new Set(),

    weights: [],
    ratings: [],

    byPlayer: new Map()
  };
}

function getOrCreate(map, key) {
  if (!map.has(key)) {
    map.set(key, createStats());
  }

  return map.get(key);
}

export function addPlay(
  stats,
  play,
  participant = null
) {
  stats.plays++;

  stats.games.add(play.gameId);

  for (const id of play.playerIds) {
    stats.players.add(id);
  }

  if (play.duration != null) {
    stats.minutes += play.duration;
    stats.timedPlays++;
  }

  if (play.cooperative) {
    stats.cooperative++;
  } else {
    stats.competitive++;
  }

  if (participant?.result === "neutral") stats.neutral++;
  if (participant?.result === "win") stats.wins++;
  if (participant?.result === "loss") stats.losses++;
  if (["win", "loss"].includes(participant?.result)) stats.known++;

  if (play.weight != null) {
    stats.weights.push(play.weight);
  }

  if (play.rating != null) {
    stats.ratings.push(play.rating);
  }

  return stats;
}

export function summarize(stats) {
  return {
    plays: stats.plays,
    wins: stats.wins,

    losses: stats.losses,
    known: stats.known,
    neutral: stats.neutral,
    unknown: stats.plays - stats.known - stats.neutral,
    loserate: stats.known ? stats.losses / stats.known : null,
    winrate: stats.known
      ? stats.wins / stats.known
      : null,

    uniqueGames: stats.games.size,
    uniquePlayers: stats.players.size,

    totalHours: hours(stats.minutes),

    timedPlays: stats.timedPlays,

    averageMinutes: stats.timedPlays
      ? round(
          stats.minutes / stats.timedPlays,
          1
        )
      : null,

    competitive: stats.competitive,
    cooperative: stats.cooperative,

    averageWeight: round(
      mean(stats.weights)
    ),

    medianWeight: round(
      median(stats.weights)
    ),

    minWeight: stats.weights.length
      ? Math.min(...stats.weights)
      : null,

    maxWeight: stats.weights.length
      ? Math.max(...stats.weights)
      : null,

    weightCoverage: stats.weights.length,

    averageRating: round(
      mean(stats.ratings)
    ),

    ratingCoverage: stats.ratings.length
  };
}

/* =========================
   TOTAL ESTÁVEL POR JOGADOR
========================= */

export function playerTotals(plays) {
  const result = new Map();

  for (const play of plays) {
    for (const player of play.participants) {
      const id = player.id;

      result.set(
        id,
        (result.get(id) || 0) + 1
      );
    }
  }

  return result;
}

/* =========================
   AGREGAÇÃO POR JOGADOR
========================= */

export function aggregatePlayers(plays) {
  const result = new Map();

  for (const play of plays) {
    for (const player of play.participants) {
      const stats = getOrCreate(
        result,
        player.id
      );

      addPlay(stats, play, player);
    }
  }

  return result;
}

/* =========================
   AGREGAÇÃO GENÉRICA
========================= */

export function aggregateBy(
  plays,
  keyFunction
) {
  const result = new Map();

  for (const play of plays) {
    const values = keyFunction(play);

    const keys = [
      ...new Set(
        Array.isArray(values)
          ? values
          : [values]
      )
    ].filter(
      key => key != null && key !== ""
    );

    for (const key of keys) {
      const stats = getOrCreate(
        result,
        key
      );

      addPlay(stats, play);

      for (const player of play.participants) {
        const playerStats = getOrCreate(
          stats.byPlayer,
          player.id
        );

        addPlay(
          playerStats,
          play,
          player
        );
      }
    }
  }

  return result;
}

/* =========================
   AGREGAÇÕES ESPECÍFICAS
========================= */

export const aggregateGames = plays =>
  aggregateBy(plays, p => p.gameId);

export const aggregateMechanics = plays =>
  aggregateBy(plays, p => p.mechanics);

export const aggregateCategories = plays =>
  aggregateBy(plays, p => p.categories);

export const aggregateDesigners = plays =>
  aggregateBy(plays, p => p.designers);

export const aggregateYears = plays =>
  aggregateBy(plays, p => p.year);

export const aggregateMonths = plays =>
  aggregateBy(plays, p => p.month);

export const aggregateQuarters = plays =>
  aggregateBy(plays, p => p.quarter);

/* =========================
   RANKINGS
========================= */

export function rankPlayers(
  stats,
  totals = new Map(),
  minPlays = 0
) {
  return [...stats.byPlayer.entries()]

    .filter(([id]) =>
      (totals.get(id) || 0) >= minPlays
    )

    .map(([id, value]) => {
      const summary = summarize(value);

      const total = totals.get(id) || 0;

      return {
        playerId: id,
        player: playerName(id),

        ...summary,

        totalPlays: total,

        participation: total
          ? summary.plays / total
          : null
      };
    })

    .sort((a, b) =>
      b.plays - a.plays ||
      b.wins - a.wins ||
      a.player.localeCompare(b.player)
    );
}

/* =========================
   COMPLEXIDADE
========================= */

export function complexityBand(weight) {
  if (weight == null) return null;

  return CONFIG.complexityBands.find(
    band =>
      weight >= band.min &&
      weight < band.max
  ) || null;
}

export function aggregateComplexity(plays) {
  return aggregateBy(
    plays,
    play => complexityBand(play.weight)?.id
  );
}

/* =========================
   WINRATE AJUSTADO
========================= */

export function aggregateAdjustedWinrate(
  plays
) {
  const result = new Map();

  let eligiblePlays = 0;
  let excludedPlays = 0;

  for (const play of plays) {
    const n = play.playerCount;

    // Modelo restrito a partidas competitivas
    // com dois ou mais jogadores e um vencedor.

    const eligible =
      play.results.probability != null;

    if (!eligible) {
      excludedPlays++;
      continue;
    }

    eligiblePlays++;

    const probability = play.results.probability;

    for (const player of play.participants) {
      if (!result.has(player.id)) {
        result.set(player.id, {
          playerId: player.id,
          player: playerName(player.id),

          plays: 0,
          wins: 0,
          expectedWins: 0,
          variance: 0
        });
      }

      const stats = result.get(player.id);

      stats.plays++;
      stats.wins += Number(player.result === "win");

      stats.expectedWins += probability;

      stats.variance +=
        probability * (1 - probability);
    }
  }

  const rows = [...result.values()].map(s => {
    const actualWinrate =
      s.wins / s.plays;

    const expectedWinrate =
      s.expectedWins / s.plays;

    const performanceIndex =
      s.expectedWins > 0
        ? s.wins / s.expectedWins * 100
        : null;

    const zScore = s.variance > 0
      ? (
          s.wins - s.expectedWins
        ) / Math.sqrt(s.variance)
      : null;

    return {
      ...s,

      losses: s.plays - s.wins,
      expectedLosses: s.plays - s.expectedWins,
      loserate: 1 - actualWinrate,
      expectedLoserate: 1 - expectedWinrate,
      lossIndex: round((s.plays-s.wins)/(s.plays-s.expectedWins)*100, 1),
      actualWinrate,
      expectedWinrate,

      excessWinrate:
        actualWinrate - expectedWinrate,

      performanceIndex: round(
        performanceIndex,
        1
      ),

      zScore: round(zScore, 2)
    };
  });

  return {
    eligiblePlays,
    excludedPlays,

    rows: rows.sort(
      (a, b) =>
        b.performanceIndex -
        a.performanceIndex
    )
  };
}
