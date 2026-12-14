

import { CONFIG } from "./config.js?v=40.1";

import {
  store,
  loadData
} from "./data.js?v=40.1";

import {
  filters,
  resetFilters,
  updateFilters,
  applyFilters,
  getFilterOptions
} from "./filters.js?v=40.1";

import {
  el,
  sid,
  asNumber
} from "./utils.js?v=40.1";

import {
  clearView,
  notice
} from "./ui.js?v=40.1";

import { clearCharts } from "./charts.js?v=40.1";

import {
  renderPlays,
  renderPlayers,
  renderGames,
  renderGamePlayer
} from "./views/general.js?v=40.1";

import {
  renderMechanics,
  renderMechanicPlayer,
  renderCategories,
  renderCategoryPlayer,
  renderDesigners
} from "./views/characteristics.js?v=40.1";

import {
  renderComplexity,
  renderRatings,
  renderAdjustedWinrate
} from "./views/advanced.js?v=40.1";

import {
  renderPlayerProfile,
  renderTimeline
} from "./views/dashboards.js?v=40.1";

const VIEWS = {
  partidas: renderPlays,
  jogadores: renderPlayers,
  jogos: renderGames,
  jogo_jogador: renderGamePlayer,

  mecanicas: renderMechanics,
  mecanica_jogador: renderMechanicPlayer,
  categorias: renderCategories,
  categoria_jogador: renderCategoryPlayer,
  designers: renderDesigners,

  complexidade: renderComplexity,
  rating: renderRatings,
  winrate_ajustado: renderAdjustedWinrate,

  perfil: renderPlayerProfile,
  evolucao: renderTimeline
};

const MULTI_FIELDS = [
  ["fYear", "years"],
  ["fLocation", "locations"],
  ["fPlayers", "players"],
  ["fMechanics", "mechanics"],
  ["fCategories", "categories"],
  ["fDesigners", "designers"],
  ["fGames", "games"]
];

const NUMBER_FIELDS = [
  ["fMinPlays", "minPlays"],
  ["fMinWeight", "minWeight"],
  ["fMaxWeight", "maxWeight"],
  ["fMinRating", "minRating"],
  ["fMinPlayers", "minPlayers"],
  ["fMaxPlayers", "maxPlayers"]
];

const CHECK_FIELDS = [
  ["fIncludeCompetitive", "includeCompetitive"],
  ["fIncludeCoop", "includeCoop"]
];

const RADIO_FIELDS = [
  ["plMode", "playerMode"],
  ["mechMode", "mechanicMode"],
  ["catMode", "categoryMode"]
];

let navigation = CONFIG.navigation.filter(g => g.id !== "awards");
let activeGroup = navigation.find(
  group => group.views.some(
    ([id]) => id === filters.view
  )
)?.id || "general";

/* NAVEGAÇÃO */

function makeButton(label, active, callback) {
  const button = document.createElement("button");

  button.type = "button";
  button.className = active ? "nav-btn active" : "nav-btn";
  button.textContent = label;

  button.setAttribute("aria-pressed", String(active));

  button.addEventListener("click", callback);

  return button;
}

function buildNavigation() {
  const main = el("mainNavigation");
  const sub = el("subNavigation");

  main.replaceChildren();
  sub.replaceChildren();

  for (const group of navigation) {
    main.append(
      makeButton(
        group.label,
        group.id === activeGroup,
        () => {
          activeGroup = group.id;

          filters.view = group.views[0][0];

          buildNavigation();
          render();
        }
      )
    );
  }

  const group = navigation.find(
    item => item.id === activeGroup
  );

  for (const [id, label] of group.views) {
    sub.append(
      makeButton(
        label,
        id === filters.view,
        () => {
          filters.view = id;

          buildNavigation();
          render();
        }
      )
    );
  }

  el("viewTitle").textContent =
    group.views.find(
      ([id]) => id === filters.view
    )?.[1] || "";
}

/* OPÇÕES DOS FILTROS */

function fillSelect(id, options) {
  const select = el(id);

  select.replaceChildren();

  for (const [value, label] of options) {
    select.add(new Option(label, value));
  }

  select.disabled = options.length === 0;
}

function nameOptions(items) {
  return items
    .filter(item => item.id != null)
    .map(item => [
      sid(item.id),
      item.name || sid(item.id)
    ])
    .sort((a, b) => a[1].localeCompare(b[1]));
}

function buildFilterOptions() {
  const options = getFilterOptions(store.plays);

  const usedLocations = new Set(
    store.plays.map(play => play.locationId)
  );

  fillSelect(
    "fYear",
    options.years.map(year => [year, year])
  );

  fillSelect(
    "fLocation",
    nameOptions(
      store.locations.filter(
        location => usedLocations.has(sid(location.id))
      )
    )
  );

  fillSelect(
    "fPlayers",
    nameOptions(store.players)
  );

  fillSelect(
    "fGames",
    nameOptions(store.games)
  );

  fillSelect(
    "fMechanics",
    options.mechanics.map(name => [name, name])
  );

  fillSelect(
    "fCategories",
    options.categories.map(name => [name, name])
  );

  fillSelect(
    "fDesigners",
    options.designers.map(name => [name, name])
  );

  el("fMinWeight").disabled =
    !store.plays.some(play => play.weight != null);

  el("fMaxWeight").disabled =
    el("fMinWeight").disabled;

  el("fMinRating").disabled =
    !store.plays.some(play => play.rating != null);

  for (const [name, id] of [
    ["mechMode", "fMechanics"],
    ["catMode", "fCategories"]
  ]) {
    document
      .querySelectorAll(`input[name="${name}"]`)
      .forEach(input => {
        input.disabled = el(id).disabled;
      });
  }
}

/* SINCRONIZAÇÃO DOS FILTROS */

function syncUI() {
  el("fQuality").value = filters.qualityMode;
  for (const [id, key] of MULTI_FIELDS) {
    for (const option of el(id).options) {
      option.selected = filters[key].includes(
        option.value
      );
    }
  }

  for (const [id, key] of NUMBER_FIELDS) {
    el(id).value = filters[key] ?? "";
  }

  for (const [id, key] of CHECK_FIELDS) {
    el(id).checked = filters[key];
  }

  for (const [name, key] of RADIO_FIELDS) {
    document
      .querySelectorAll(`input[name="${name}"]`)
      .forEach(input => {
        input.checked = input.value === filters[key];
      });
  }
}

function readUI() {
  const values = { qualityMode: el("fQuality").value };

  for (const [id, key] of MULTI_FIELDS) {
    values[key] = [...el(id).selectedOptions]
      .map(option => option.value);
  }

  for (const [id, key] of NUMBER_FIELDS) {
    values[key] = el(id).disabled
      ? null
      : asNumber(el(id).value);
  }

  values.minPlays = Math.max(
    0,
    Math.floor(values.minPlays || 0)
  );

  for (const [id, key] of CHECK_FIELDS) {
    values[key] = el(id).checked;
  }

  for (const [name, key] of RADIO_FIELDS) {
    values[key] = document.querySelector(
      `input[name="${name}"]:checked`
    )?.value || "OR";
  }

  updateFilters(values);
}

/* RENDERIZAÇÃO */

function render() {
  clearCharts();
  clearView();

  if (
    !["dados","temporadas","fama","vergonha","premios"].includes(filters.view) &&
    filters.minWeight != null &&
    filters.maxWeight != null &&
    filters.minWeight > filters.maxWeight
  ) {
    notice("A complexidade mínima não pode superar a máxima.");
    return;
  }

  if (
    !["dados","temporadas","fama","vergonha","premios"].includes(filters.view) &&
    filters.minPlayers != null &&
    filters.maxPlayers != null &&
    filters.minPlayers > filters.maxPlayers
  ) {
    notice("O número mínimo de jogadores não pode superar o máximo.");
    return;
  }

  const result = applyFilters(store.plays);

  const ctx = {
    ...result,
    filters, refresh: render
  };

  el("status").textContent =
    `${result.filteredTotal} de ${result.total} partidas | ` +
    `Base: ${result.baseTotal} | Excluídas por qualidade: ${result.qualityExcluded}`;

  try {
    const view = VIEWS[filters.view];

    if (!view) {
      throw new Error("Aba desconhecida");
    }

    view(ctx);

  } catch (error) {
    console.error(error);

    clearCharts();
    clearView();

    notice(
      `Erro ao renderizar a aba: ${error.message}`
    );
  }
}

/* EVENTOS */

function wireUI() {
  el("filtersPanel").addEventListener(
    "change",
    event => {
      if (
        !event.target.matches(
          "input, select"
        )
      ) {
        return;
      }

      if (!event.target.checkValidity()) {
        event.target.reportValidity();
        return;
      }

      readUI();
      render();
    }
  );

  el("btnClear").addEventListener("click", () => {
    resetFilters(false);

    syncUI();
    render();
  });

  el("btnDefaults").addEventListener("click", () => {
    resetFilters(true);

    syncUI();
    readUI();
    render();
  });
}

/* INICIALIZAÇÃO */

async function init() {
  try {
    el("status").textContent = "Carregando dados...";

    await loadData();

    buildFilterOptions();

    syncUI();
    readUI();

    buildNavigation();
    wireUI();

    const metadataStatus = el("metadataStatus");

    if (store.metadataState === "loaded") {
      metadataStatus.textContent =
        `${Object.keys(store.bgg).length} jogos na base BGG`;

      metadataStatus.className = "metadata-status available";

    } else {
      metadataStatus.textContent =
        "Metadados BGG indisponíveis";

      metadataStatus.className = "metadata-status pending";
    }

    render();

  } catch (error) {
    console.error(error);

    el("status").textContent =
      `Erro ao carregar dados: ${error.message}`;

    notice(
      "Não foi possível inicializar o Game Time."
    );
  }
}

export async function startApp({adminViews = null} = {}) {
  if (adminViews) {
    Object.assign(VIEWS, adminViews);
    navigation = [
      {id:"awards", label:"Premiações", views:[["fama","Hall da Fama"],["vergonha","Hall da Vergonha"]]},
      {id:"seasons", label:"Temporadas", views:[["temporadas","Gestão de temporadas"]]},
      {id:"registry", label:"Cadastros", views:[["elegibilidade","Jogadores"],["casais","Casais e Solo"],["premios","Premiações"]]},
      {id:"data", label:"Gestão de Dados", views:[["dados","Central de dados"]]},
      {id:"quality", label:"Qualidade dos dados", views:[["qualidade","Auditoria e revisões"]]}
    ];
    activeGroup = "awards";
    filters.view = "fama";
  }
  await init();
}
