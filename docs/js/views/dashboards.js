
import {
  store,
  playerName,
  gameName
} from "../data.js?v=40.1";

import {
  aggregatePlayers,
  aggregateGames,
  aggregateMechanics,
  aggregateCategories,
  aggregateDesigners,
  aggregateComplexity,
  aggregateAdjustedWinrate,
  playerTotals,
  summarize,
  createStats,
  addPlay
} from "../statistics.js?v=40.1";

import { CONFIG } from "../config.js?v=40.1";

import {
  el,
  pct,
  mean
} from "../utils.js?v=40.1";

import {
  metricCards,
  notice,
  section,
  formatNumber
} from "../ui.js?v=40.1";

import {
  createChart,
  rankingChart,
  clearCharts
} from "../charts.js?v=40.1";

let selectedPlayer = "";
let selectedPeriod = "year";

function selector(label, options, value, callback) {
  const wrapper = document.createElement("label");

  wrapper.className = "dashboard-selector";

  const caption = document.createElement("span");
  caption.textContent = label;

  const select = document.createElement("select");

  for (const [id, name] of options) {
    select.add(new Option(name, id));
  }

  select.value = value;

  select.addEventListener("change", () => {
    callback(select.value);
  });

  wrapper.append(caption, select);

  return wrapper;
}

function groupRows(groups, nameFunction = x => x) {
  return [...groups.entries()].map(([key, stats]) => ({
    name: nameFunction(key),
    ...summarize(stats)
  }));
}

/* PERFIL INDIVIDUAL */

export function renderPlayerProfile(ctx) {
  const totals = playerTotals(ctx.basePlays);

  const eligible = [...totals.entries()]
    .filter(([, total]) =>
      total >= ctx.filters.minPlays
    )
    .map(([id]) => [
      id,
      playerName(id)
    ])
    .sort((a, b) => a[1].localeCompare(b[1]));

  if (!eligible.length) {
    notice("Nenhum jogador disponível para os filtros atuais.");
    return;
  }

  if (!eligible.some(([id]) => id === selectedPlayer)) {
    selectedPlayer =
      eligible.find(([id]) =>
        ctx.filters.players.includes(id)
      )?.[0] ?? eligible[0][0];
  }

  const root = el("viewContent");

  const controls = document.createElement("div");
  controls.className = "dashboard-controls";

  const content = document.createElement("div");

  controls.append(
    selector(
      "Jogador",
      eligible,
      selectedPlayer,
      value => {
        selectedPlayer = value;
        draw();
      }
    )
  );

  root.append(controls, content);

  function draw() {
    clearCharts();
    content.replaceChildren();

    const plays = ctx.filteredPlays.filter(
      play => play.playerIds.includes(selectedPlayer)
    );

    const stats =
      aggregatePlayers(plays).get(selectedPlayer) ||
      createStats();

    const summary = summarize(stats);

    const competitive = plays.filter(
      play => !play.cooperative
    );

    const cooperative = plays.filter(
      play => play.cooperative
    );

    const competitiveStats = summarize(
      aggregatePlayers(competitive).get(selectedPlayer) ||
      createStats()
    );

    const cooperativeStats = summarize(
      aggregatePlayers(cooperative).get(selectedPlayer) ||
      createStats()
    );

    const adjusted = aggregateAdjustedWinrate(plays)
      .rows.find(row => row.playerId === selectedPlayer);

    const opponents = new Set(
      competitive.flatMap(play =>
        play.playerIds.filter(id => id !== selectedPlayer)
      )
    );

    metricCards(
      [
        ["Partidas total", totals.get(selectedPlayer) || 0],
        ["Partidas filtradas", summary.plays],
        ["Jogos diferentes", summary.uniqueGames],
        ["Horas jogadas", formatNumber(summary.totalHours, 1)],
        ["Vitórias", summary.wins],
        ["Derrotas", summary.losses],
        ["Neutras", summary.neutral],
        ["Desconhecidas", summary.unknown],
        ["Loserate", pct(summary.loserate)],
        ["Índice de derrotas", formatNumber(adjusted?.lossIndex, 1)],
        ["Winrate geral", pct(summary.winrate)],
        ["Winrate competitivo", pct(competitiveStats.winrate)],
        ["Sucesso cooperativo", pct(cooperativeStats.winrate)],
        ["Complexidade média", formatNumber(summary.averageWeight, 2)],
        ["Rating médio BGG", formatNumber(summary.averageRating, 2)],
        ["Índice de desempenho", formatNumber(adjusted?.performanceIndex, 1)],
        ["Adversários diferentes", opponents.size]
      ],
      content
    );

    notice(
      `Cobertura individual: complexidade em ${summary.weightCoverage} ` +
      `e rating em ${summary.ratingCoverage} de ${summary.plays} partidas.`,
      content
    );

    const grid = document.createElement("div");
    grid.className = "dashboard-grid";

    content.append(grid);

    rankingChart(
      "Jogos mais jogados",
      groupRows(aggregateGames(plays), gameName),
      "name",
      "plays",
      grid
    );

    rankingChart(
      "Mecânicas mais jogadas",
      groupRows(aggregateMechanics(plays)),
      "name",
      "plays",
      grid
    );

    rankingChart(
      "Categorias mais jogadas",
      groupRows(aggregateCategories(plays)),
      "name",
      "plays",
      grid
    );

    rankingChart(
      "Designers mais jogados",
      groupRows(aggregateDesigners(plays)),
      "name",
      "plays",
      grid
    );

    const complexity = aggregateComplexity(plays);

    createChart({
      title: "Distribuição de complexidade",
      parent: grid,

      labels: CONFIG.complexityBands.map(b => b.label),

      datasets: [
        {
          label: "Partidas",

          data: CONFIG.complexityBands.map(
            b => complexity.get(b.id)?.plays ?? 0
          ),

          backgroundColor: [
            "#34d399",
            "#84cc16",
            "#facc15",
            "#fb923c",
            "#f87171"
          ]
        }
      ]
    });

    createChart({
      title: "Competitivos x Cooperativos",
      parent: grid,
      type: "doughnut",

      labels: [
        "Competitivos",
        "Cooperativos"
      ],

      datasets: [
        {
          data: [
            summary.competitive,
            summary.cooperative
          ],

          backgroundColor: [
            "#60a5fa",
            "#facc15"
          ]
        }
      ]
    });

    const mechanicsPerformance = [
      ...aggregateMechanics(competitive)
    ]
      .map(([name, group]) => {
        const stats = group.byPlayer.get(selectedPlayer);

        return {
          name,
          plays: stats?.plays ?? 0,
          winrate: stats?.known
            ? stats.wins / stats.known * 100
            : null
        };
      })
      .filter(row => row.plays >= 5);

    rankingChart(
      "Melhor winrate competitivo por mecânica (mín. 5 partidas)",
      mechanicsPerformance,
      "name",
      "winrate",
      grid
    );

    const yearly = new Map();

    for (const play of plays) {
      if (!play.year) continue;

      if (!yearly.has(play.year)) {
        yearly.set(play.year, 0);
      }

      yearly.set(
        play.year,
        yearly.get(play.year) + 1
      );
    }

    const years = [...yearly.keys()].sort();

    createChart({
      title: "Histórico de partidas",
      parent: grid,
      type: "line",

      labels: years,

      datasets: [
        {
          label: "Partidas",
          data: years.map(year => yearly.get(year))
        }
      ]
    });
  }

  draw();
}

/* EVOLUÇÃO TEMPORAL */

export function renderTimeline(ctx) {
  const root = el("viewContent");

  const controls = document.createElement("div");
  controls.className = "dashboard-controls";

  const content = document.createElement("div");

  controls.append(
    selector(
      "Agrupar por",
      [
        ["year", "Ano"],
        ["quarter", "Trimestre"],
        ["month", "Mês"]
      ],
      selectedPeriod,
      value => {
        selectedPeriod = value;
        draw();
      }
    )
  );

  root.append(controls, content);

  function draw() {
    clearCharts();
    content.replaceChildren();

    const plays = ctx.filteredPlays;

    const groups = new Map();

    for (const play of plays) {
      const period = play[selectedPeriod];

      if (!period) continue;

      if (!groups.has(period)) {
        groups.set(period, []);
      }

      groups.get(period).push(play);
    }

    const periods = [...groups.keys()].sort();

    if (!periods.length) {
      notice("Nenhuma partida no período selecionado.", content);
      return;
    }

    if (periods.length === 1) {
      notice(
        "Existe apenas um período selecionado. " +
        "Selecione mais anos nos filtros globais para analisar a evolução.",
        content
      );
    }

    const totals = playerTotals(ctx.basePlays);

    const eligiblePlayers = [...totals.entries()]
      .filter(([id, total]) =>
        total >= ctx.filters.minPlays &&
        (
          !ctx.filters.players.length ||
          ctx.filters.players.includes(id)
        )
      )
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => id);

    const compared = eligiblePlayers.slice(0, 10);

    if (eligiblePlayers.length > 10) {
      notice(
        "Os gráficos individuais exibem os dez jogadores com mais partidas. " +
        "Utilize o filtro de jogadores para escolher outros participantes.",
        content
      );
    }

    const periodStats = periods.map(period => {
      const stats = createStats();

      for (const play of groups.get(period)) {
        addPlay(stats, play);
      }

      return summarize(stats);
    });

    const grid = document.createElement("div");
    grid.className = "dashboard-grid";

    content.append(grid);

    createChart({
      title: "Partidas por período",
      parent: grid,
      stacked: true,

      labels: periods,

      datasets: [
        {
          label: "Competitivos",
          data: periodStats.map(s => s.competitive)
        },
        {
          label: "Cooperativos",
          data: periodStats.map(s => s.cooperative)
        }
      ]
    });

    createChart({
      title: "Horas jogadas",
      parent: grid,
      type: "line",

      labels: periods,

      datasets: [
        {
          label: "Horas",
          data: periodStats.map(s => s.totalHours)
        }
      ]
    });

    createChart({
      title: "Complexidade média do grupo",
      parent: grid,
      type: "line",

      labels: periods,
      min: 1,
      max: 5,

      datasets: [
        {
          label: "Weight",
          data: periodStats.map(s => s.averageWeight)
        }
      ]
    });

    createChart({
      title: "Rating médio BGG",
      parent: grid,
      type: "line",

      labels: periods,
      min: 0,
      max: 10,

      datasets: [
        {
          label: "Rating",
          data: periodStats.map(s => s.averageRating)
        }
      ]
    });

    const playerStats = periods.map(period =>
      aggregatePlayers(groups.get(period))
    );

    const competitiveStats = periods.map(period =>
      aggregatePlayers(
        groups.get(period).filter(p => !p.cooperative)
      )
    );

    const adjustedStats = periods.map(period =>
      new Map(
        aggregateAdjustedWinrate(groups.get(period))
          .rows.map(row => [row.playerId, row])
      )
    );

    createChart({
      title: "Partidas por jogador",
      parent: grid,
      type: "line",

      labels: periods,

      datasets: compared.map(id => ({
        label: playerName(id),

        data: playerStats.map(
          stats => stats.get(id)?.plays ?? 0
        )
      }))
    });

    createChart({
      title: "Complexidade por jogador",
      parent: grid,
      type: "line",

      labels: periods,
      min: 1,
      max: 5,

      datasets: compared.map(id => ({
        label: playerName(id),

        data: playerStats.map(stats =>
          mean(stats.get(id)?.weights || [])
        )
      }))
    });

    createChart({
      title: "Winrate competitivo por jogador (%)",
      parent: grid,
      type: "line",

      labels: periods,
      min: 0,
      max: 100,

      datasets: compared.map(id => ({
        label: playerName(id),

        data: competitiveStats.map(stats => {
          const player = stats.get(id);

          return player?.known
            ? player.wins / player.known * 100
            : null;
        })
      }))
    });

    createChart({
      title: "Índice de desempenho por jogador",
      parent: grid,
      type: "line",

      labels: periods,

      datasets: [
        ...compared.map(id => ({
          label: playerName(id),

          data: adjustedStats.map(stats =>
            stats.get(id)?.performanceIndex ?? null
          )
        })),

        {
          label: "Esperado",
          data: periods.map(() => 100),
          borderColor: "#94a3b8",
          borderDash: [5, 5],
          pointRadius: 0
        }
      ]
    });

    const topMechanics = groupRows(
      aggregateMechanics(plays)
    )
      .sort((a, b) => b.plays - a.plays)
      .slice(0, 5);

    createChart({
      title: "Evolução das principais mecânicas (%)",
      parent: grid,
      type: "line",

      labels: periods,
      min: 0,
      max: 100,

      datasets: topMechanics.map(row => ({
        label: row.name,

        data: periods.map(period => {
          const periodPlays = groups.get(period);

          const count = periodPlays.filter(
            play => play.mechanics.includes(row.name)
          ).length;

          const covered = periodPlays.filter(
            play => play.mechanics.length
          ).length;

          return covered
            ? count / covered * 100
            : null;
        })
      }))
    });
  }

  draw();
}
