
import { CONFIG } from "../config.js?v=40.2";

import {
  playerName,
  gameName,
  gameMetadata
} from "../data.js?v=40.2";

import {
  aggregatePlayers,
  aggregateGames,
  aggregateComplexity,
  aggregateAdjustedWinrate,
  playerTotals,
  summarize
} from "../statistics.js?v=40.2";

import {
  asNumber,
  pct
} from "../utils.js?v=40.2";

import {
  renderTable,
  simpleTable,
  coverageNotice,
  notice,
  metricCards,
  textColumn,
  numberColumn,
  percentColumn
} from "../ui.js?v=40.2";

import { rankingChart } from "../charts.js?v=40.2";

/* COMPLEXIDADE X JOGADOR */

export function renderComplexity(ctx) {
  coverageNotice(ctx.filteredPlays, "weight");

  const totals = playerTotals(ctx.basePlays);

  const valid = ctx.filteredPlays.filter(
    play => play.weight != null
  );

  const aggregated = aggregatePlayers(valid);

  const rows = [...aggregated.entries()]
    .filter(([id]) =>
      (totals.get(id) || 0) >= ctx.filters.minPlays
    )
    .map(([id, stats]) => {
      const plays = valid.filter(
        play => play.playerIds.includes(id)
      );

      const bands = aggregateComplexity(plays);

      const row = {
        player: playerName(id),
        totalPlays: totals.get(id) || 0,
        ...summarize(stats)
      };

      for (const band of CONFIG.complexityBands) {
        const group = bands.get(band.id);

        row[band.id] = group?.plays ?? 0;
      }

      row.details = CONFIG.complexityBands.map(band => {
        const group = bands.get(band.id);
        const playerStats = group?.byPlayer.get(id);

        return {
          band: band.label,
          plays: playerStats?.plays ?? 0,
          wins: playerStats?.wins ?? 0,

          losses: playerStats?.losses ?? 0,
          loserate: playerStats?.known ? playerStats.losses / playerStats.known : null,
          winrate: playerStats?.known ? playerStats.wins / playerStats.known : null
        };
      });

      return row;
    });

  renderTable({
    rows,

    columns: [
      textColumn("Jogador", "player"),
      numberColumn("Partidas com weight", "plays"),
      numberColumn("Partidas total", "totalPlays"),
      numberColumn("Complexidade média", "averageWeight", 2),
      numberColumn("Derrotas", "losses"),
      percentColumn("Loserate", "loserate"),
      numberColumn("Mediana", "medianWeight", 2),
      numberColumn("Mínima", "minWeight", 2),
      numberColumn("Máxima", "maxWeight", 2),

      ...CONFIG.complexityBands.map(band =>
        numberColumn(band.label, band.id)
      )
    ],

    order: [[3, "desc"]],

    details: row => simpleTable(
      [
        { title: "Complexidade", data: "band" },
        { title: "Partidas", data: "plays" },
        { title: "Vitórias", data: "wins" },
      { title: "Derrotas", data: "losses" },
      { title: "Loserate", data: "loserate", format: pct },
        {
          title: "Winrate",
          data: "winrate",
          format: pct
        }
      ],
      row.details
    )
  });

  if (rows.length) {
    rankingChart(
      "Complexidade média por jogador",
      rows,
      "player",
      "averageWeight"
    );
  }
}

/* RATING BGG */

function positiveNumber(value) {
  const n = asNumber(value);

  return n != null && n > 0 ? n : null;
}

export function renderRatings(ctx) {
  coverageNotice(ctx.filteredPlays, "rating");

  const groups = aggregateGames(ctx.filteredPlays);

  const rows = [...groups.entries()]
    .filter(([, stats]) =>
      stats.plays >= ctx.filters.minPlays
    )
    .map(([id, stats]) => {
      const metadata = gameMetadata(id) || {};

      const summary = summarize(stats);

      const bggTime = positiveNumber(
        metadata.playing_time ??
        metadata.playingtime ??
        metadata.playingTime
      );

      return {
        game: gameName(id),

        ...summary,

        rating: positiveNumber(metadata.rating),

        bayesianRating: positiveNumber(
          metadata.bayesian_rating ??
          metadata.bayes_average ??
          metadata.bayesaverage
        ),

        rank: positiveNumber(
          metadata.rank ??
          metadata.bgg_rank
        ),

        ratingsCount: asNumber(
          metadata.users_rated ??
          metadata.usersrated ??
          metadata.ratings_count
        ),

        weight: positiveNumber(metadata.weight),

        bggTime,

        timeRatio:
          bggTime && summary.averageMinutes != null
            ? summary.averageMinutes / bggTime
            : null
      };
    });

  renderTable({
    rows,

    columns: [
      textColumn("Jogo", "game"),
      numberColumn("Rating BGG", "rating", 2),
      numberColumn("Bayesian Rating", "bayesianRating", 2),
      numberColumn("Ranking mundial", "rank"),
      numberColumn("Nº avaliações", "ratingsCount"),
      numberColumn("Complexidade", "weight", 2),
      numberColumn("Partidas", "plays"),
      numberColumn("Tempo total (h)", "totalHours", 1),
      numberColumn("Tempo médio real (min)", "averageMinutes", 1),
      numberColumn("Tempo BGG (min)", "bggTime"),
      percentColumn("Tempo real / BGG", "timeRatio")
    ],

    order: [[1, "desc"]]
  });

  const rated = rows.filter(row => row.rating != null);

  if (rated.length) {
    rankingChart(
      "Jogos mais bem avaliados no BGG",
      rated,
      "game",
      "rating"
    );
  }
}

/* WINRATE AJUSTADO */

function classifyPerformance(row) {
  if (row.plays < 30 || row.expectedWins < 5) {
    return "Amostra pequena";
  }

  if (row.zScore == null) {
    return "Indeterminado";
  }

  if (row.zScore >= 1.96) {
    return "Acima do esperado";
  }

  if (row.zScore <= -1.96) {
    return "Abaixo do esperado";
  }

  return "Compatível com o esperado";
}

export function renderAdjustedWinrate(ctx) {
  const result = aggregateAdjustedWinrate(
    ctx.filteredPlays
  );

  const totals = playerTotals(ctx.basePlays);

  const rows = result.rows
    .filter(row =>
      (totals.get(row.playerId) || 0) >= ctx.filters.minPlays
    )
    .map(row => ({
      ...row,

      totalPlays: totals.get(row.playerId) || 0,

      excessPoints: row.excessWinrate * 100,

      classification: classifyPerformance(row)
    }));

  metricCards([
    ["Partidas elegíveis", result.eligiblePlays],
    ["Partidas excluídas", result.excludedPlays],
    ["Jogadores analisados", rows.length]
  ]);

  notice(
    "A análise considera partidas competitivas com dois ou mais " +
    "participantes e exatamente um vencedor registrado. " +
    "Cooperativos, partidas solo e resultados compartilhados são excluídos."
  );

  notice(
    "Índice 100 representa o desempenho esperado sob chances iguais. " +
    "O Z-score é exploratório e não controla a habilidade dos adversários " +
    "e exclui jogos em equipe identificados."
  );

  renderTable({
    rows,

    columns: [
      textColumn("Jogador", "player"),
      numberColumn("Partidas elegíveis", "plays"),
      numberColumn("Partidas total", "totalPlays"),
      numberColumn("Vitórias", "wins"),
      numberColumn("Derrotas", "losses"),
      percentColumn("Loserate", "loserate"),
      numberColumn("Derrotas esperadas", "expectedLosses", 2),
      percentColumn("Loserate esperado", "expectedLoserate"),
      numberColumn("Índice de derrotas", "lossIndex", 1),
      numberColumn("Vitórias esperadas", "expectedWins", 2),
      percentColumn("Winrate real", "actualWinrate"),
      percentColumn("Winrate esperado", "expectedWinrate"),
      numberColumn("Diferença (p.p.)", "excessPoints", 1),
      numberColumn("Índice de desempenho", "performanceIndex", 1),
      numberColumn("Z-score", "zScore", 2),
      textColumn("Classificação", "classification")
    ],

    order: [[13, "desc"]]
  });

  const reliable = rows.filter(
    row => row.plays >= 30 && row.expectedWins >= 5
  );

  if (reliable.length) {
    rankingChart(
      "Índice de desempenho — amostra mínima de 30 partidas",
      reliable,
      "player",
      "performanceIndex"
    );
  }
}
