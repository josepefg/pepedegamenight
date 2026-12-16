
import {
  playerName,
  gameName
} from "../data.js?v=40.4";

import {
  aggregatePlayers,
  aggregateGames,
  playerTotals,
  createStats,
  summarize,
  rankPlayers
} from "../statistics.js?v=40.4";

import { pct } from "../utils.js?v=40.4";

import {
  renderTable,
  simpleTable,
  textColumn,
  numberColumn,
  percentColumn
} from "../ui.js?v=40.4";

/* PARTIDAS */

export function renderPlays(ctx) {
  const rows = ctx.filteredPlays.map(play => ({
    date: play.dateTime,
    year: play.year,
    game: play.gameName,
    location: play.locationName,
    duration: play.duration,
    playerCount: play.playerCount,

    players: play.playerIds
      .map(playerName)
      .join(", "),

    winners: play.winnerIds
      .map(playerName)
      .join(", "),

    type: play.cooperative
      ? "Cooperativo"
      : "Competitivo"
  }));

  renderTable({
    rows,

    columns: [
      textColumn("Data", "date"),
      textColumn("Ano", "year"),
      textColumn("Jogo", "game"),
      textColumn("Local", "location"),
      textColumn("Tipo", "type"),
      numberColumn("Tempo (min)", "duration"),
      numberColumn("Nº jogadores", "playerCount"),
      textColumn("Jogadores", "players"),
      textColumn("Vencedores", "winners")
    ],

    order: [[0, "desc"]]
  });
}

/* JOGADORES */

export function renderPlayers(ctx) {
  const totals = playerTotals(ctx.basePlays);

  const aggregated = aggregatePlayers(
    ctx.filteredPlays
  );

  const rows = [...totals.entries()]
    .filter(([, total]) =>
      total >= ctx.filters.minPlays
    )
    .map(([id, total]) => {
      const stats =
        aggregated.get(id) || createStats();

      return {
        player: playerName(id),
        totalPlays: total,
        ...summarize(stats)
      };
    });

  renderTable({
    rows,

    columns: [
      textColumn("Jogador", "player"),
      numberColumn("Partidas total", "totalPlays"),
      numberColumn("Partidas (filtrado)", "plays"),
      numberColumn("Jogos diferentes", "uniqueGames"),
      numberColumn("Tempo total (h)", "totalHours", 1),
      numberColumn("Vitórias", "wins"),
      numberColumn("Derrotas", "losses"),
      numberColumn("Neutras", "neutral"),
      numberColumn("Desconhecidas", "unknown"),
      percentColumn("Loserate", "loserate"),
      percentColumn("Winrate", "winrate")
    ],

    order: [[1, "desc"]]
  });
}

/* DETALHES DOS JOGOS */

function gameDetails(rows) {
  return simpleTable(
    [
      { title: "Jogador", data: "player" },
      { title: "Partidas", data: "plays" },
      { title: "Vitórias", data: "wins" },
      { title: "Derrotas", data: "losses" },
      { title: "Neutras", data: "neutral" },
      { title: "Loserate", data: "loserate", format: pct },
      {
        title: "Winrate",
        data: "winrate",
        format: pct
      },
      { title: "Tempo (h)", data: "totalHours" },
      { title: "Tempo médio (min)", data: "averageMinutes" }
    ],
    rows
  );
}

/* JOGOS */

export function renderGames(ctx) {
  const totals = playerTotals(ctx.basePlays);

  const groups = aggregateGames(ctx.filteredPlays);

  const rows = [...groups.entries()]
    .filter(([, stats]) =>
      stats.plays >= ctx.filters.minPlays
    )
    .map(([id, stats]) => {
      const ranking = rankPlayers(stats, totals)
        .sort((a, b) =>
          b.wins - a.wins ||
          b.winrate - a.winrate
        );

      const top = ranking[0];
      const leaders = top?.wins > 0
        ? ranking.filter(row => row.wins === top.wins)
        : [];

      return {
        game: gameName(id),

        ...summarize(stats),

        topPlayer: leaders.map(row => row.player).join(", ") || "—",
        topWins: top?.wins ?? 0,
        topWinrate: leaders.map(row => leaders.length > 1
          ? `${row.player}: ${pct(row.winrate)}`
          : pct(row.winrate)).join("; ") || "—",

        details: ranking.filter(
          row => row.plays >= ctx.filters.minPlays
        )
      };
    });

  renderTable({
    rows,

    columns: [
      textColumn("Jogo", "game"),
      numberColumn("Partidas", "plays"),
      numberColumn("Tempo total (h)", "totalHours", 1),
      numberColumn("Jogadores únicos", "uniquePlayers"),
      textColumn("Top vencedor", "topPlayer"),
      numberColumn("Vitórias (top)", "topWins"),
      textColumn("Winrate (top)", "topWinrate")
    ],

    order: [[1, "desc"]],

    details: row => gameDetails(row.details)
  });
}

/* JOGO X JOGADOR */

export function renderGamePlayer(ctx) {
  const totals = playerTotals(ctx.basePlays);

  const groups = aggregateGames(ctx.filteredPlays);

  const rows = [];

  for (const [id, stats] of groups) {
    const ranking = rankPlayers(
      stats,
      totals,
      ctx.filters.minPlays
    );

    for (const row of ranking) {
      rows.push({
        game: gameName(id),
        ...row
      });
    }
  }

  renderTable({
    rows,

    columns: [
      textColumn("Jogo", "game"),
      textColumn("Jogador", "player"),
      numberColumn("Partidas no jogo", "plays"),
      numberColumn("Vitórias no jogo", "wins"),
      numberColumn("Derrotas", "losses"),
      numberColumn("Neutras", "neutral"),
      numberColumn("Desconhecidas", "unknown"),
      percentColumn("Loserate", "loserate"),
      percentColumn("Winrate no jogo", "winrate"),
      numberColumn("Partidas total (jogador)", "totalPlays"),
      numberColumn("Tempo total (h)", "totalHours", 1),
      numberColumn("Tempo médio (min)", "averageMinutes", 1)
    ],

    order: [[9, "desc"]]
  });
}
