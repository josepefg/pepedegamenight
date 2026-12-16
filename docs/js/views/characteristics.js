
import {
  aggregateBy,
  aggregateGames,
  playerTotals,
  rankPlayers,
  summarize
} from "../statistics.js?v=40.3";

import { gameName } from "../data.js?v=40.3";

import { pct } from "../utils.js?v=40.3";

import {
  renderTable,
  simpleTable,
  coverageNotice,
  notice,
  textColumn,
  numberColumn,
  percentColumn
} from "../ui.js?v=40.3";

const DEFINITIONS = {
  mechanics: {
    label: "Mecânica",
    plural: "mecânicas"
  },

  categories: {
    label: "Categoria",
    plural: "categorias"
  },

  designers: {
    label: "Designer",
    plural: "designers"
  }
};

function playerDetails(rows) {
  return simpleTable(
    [
      { title: "Jogador", data: "player" },
      { title: "Partidas", data: "plays" },
      { title: "Jogos diferentes", data: "uniqueGames" },
      { title: "Vitórias", data: "wins" },
      { title: "Derrotas", data: "losses" },
      { title: "Loserate", data: "loserate", format: pct },
      {
        title: "Winrate",
        data: "winrate",
        format: pct
      },
      { title: "Tempo (h)", data: "totalHours" },
      {
        title: "Representatividade",
        data: "participation",
        format: pct
      }
    ],
    rows
  );
}

function designerDetails(ctx, designer) {
  const plays = ctx.filteredPlays.filter(
    play => play.designers.includes(designer)
  );

  const rows = [...aggregateGames(plays)]
    .map(([id, stats]) => ({
      game: gameName(id),
      ...summarize(stats)
    }))
    .sort((a, b) => b.plays - a.plays);

  return simpleTable(
    [
      { title: "Jogo", data: "game" },
      { title: "Partidas", data: "plays" },
      { title: "Tempo (h)", data: "totalHours" },
      { title: "Jogadores", data: "uniquePlayers" },
      { title: "Complexidade média", data: "averageWeight" },
      { title: "Rating BGG", data: "averageRating" }
    ],
    rows
  );
}

export function renderCharacteristics(
  ctx,
  field,
  byPlayer = false
) {
  const definition = DEFINITIONS[field];

  coverageNotice(ctx.filteredPlays, field);

  notice(
    `Uma partida pode pertencer a várias ${definition.plural}. ` +
    "Por isso, a soma das linhas pode superar o total de partidas."
  );

  const totals = playerTotals(ctx.basePlays);

  const groups = aggregateBy(
    ctx.filteredPlays,
    play => play[field]
  );

  if (byPlayer) {
    const rows = [];

    for (const [name, stats] of groups) {
      const ranking = rankPlayers(
        stats,
        totals,
        ctx.filters.minPlays
      );

      for (const row of ranking) {
        rows.push({
          characteristic: name,
          ...row
        });
      }
    }

    renderTable({
      rows,

      columns: [
        textColumn(definition.label, "characteristic"),
        textColumn("Jogador", "player"),
        numberColumn("Partidas", "plays"),
        numberColumn("Jogos diferentes", "uniqueGames"),
        numberColumn("Vitórias", "wins"),
      numberColumn("Derrotas", "losses"),
      percentColumn("Loserate", "loserate"),
        percentColumn("Winrate", "winrate"),
        numberColumn("Tempo (h)", "totalHours", 1),
        numberColumn("Partidas total", "totalPlays"),
        percentColumn("Representatividade", "participation")
      ],

      order: [[2, "desc"]]
    });

    return;
  }

  const rows = [...groups.entries()]
    .filter(([, stats]) =>
      stats.plays >= ctx.filters.minPlays
    )
    .map(([name, stats]) => {
      const ranking = rankPlayers(
        stats,
        totals,
        ctx.filters.minPlays
      );

      const top = ranking[0]?.plays ?? 0;

      return {
        characteristic: name,

        ...summarize(stats),

        leader: ranking
          .filter(row => row.plays === top)
          .map(row => row.player)
          .join(", ") || "—",

        topPlays: top,

        details: ranking
      };
    });

  renderTable({
    rows,

    columns: [
      textColumn(definition.label, "characteristic"),
      numberColumn("Partidas", "plays"),
      numberColumn("Jogos diferentes", "uniqueGames"),
      numberColumn("Jogadores únicos", "uniquePlayers"),
      numberColumn("Tempo (h)", "totalHours", 1),
      textColumn("Mais jogou", "leader"),
      numberColumn("Partidas (líder)", "topPlays")
    ],

    order: [[1, "desc"]],

    details: row =>
      field === "designers"
        ? designerDetails(ctx, row.characteristic)
        : playerDetails(row.details)
  });
}

export const renderMechanics = ctx =>
  renderCharacteristics(ctx, "mechanics");

export const renderMechanicPlayer = ctx =>
  renderCharacteristics(ctx, "mechanics", true);

export const renderCategories = ctx =>
  renderCharacteristics(ctx, "categories");

export const renderCategoryPlayer = ctx =>
  renderCharacteristics(ctx, "categories", true);

export const renderDesigners = ctx =>
  renderCharacteristics(ctx, "designers");
