import { audit } from "./quality.js?v=40.4";

import { CONFIG } from "./config.js?v=40.4";

import {
  matchesSelection
} from "./utils.js?v=40.4";

export const filters = structuredClone(
  CONFIG.defaults
);

export function resetFilters(
  useDefaults = false
) {
  const values = useDefaults
    ? structuredClone(CONFIG.defaults)
    : {
        ...structuredClone(CONFIG.defaults),

        years: [],
        locations: [],
        players: [],
        games: [],

        mechanics: [],
        categories: [],
        designers: [],

        minPlays: 0
      };

  // Limpar filtros não muda a aba atual.
  delete values.view;

  Object.assign(filters, values);
}

export function updateFilters(values) {
  Object.assign(filters, values);
}

export function passesBaseFilters(
  play,
  f = filters
) {
  if (
    f.years.length &&
    !f.years.includes(play.year)
  ) {
    return false;
  }

  // Local sempre utiliza OU.
  if (
    f.locations.length &&
    !f.locations.includes(play.locationId)
  ) {
    return false;
  }

  if (
    !matchesSelection(
      play.playerIds,
      f.players,
      f.playerMode
    )
  ) {
    return false;
  }

  return true;
}

export function passesAdvancedFilters(
  play,
  f = filters
) {
  if (
    play.cooperative &&
    !f.includeCoop
  ) {
    return false;
  }

  if (
    !play.cooperative &&
    !f.includeCompetitive
  ) {
    return false;
  }

  if (
    !matchesSelection(
      play.mechanics,
      f.mechanics,
      f.mechanicMode
    )
  ) {
    return false;
  }

  if (
    !matchesSelection(
      play.categories,
      f.categories,
      f.categoryMode
    )
  ) {
    return false;
  }

  if (
    !matchesSelection(
      play.designers,
      f.designers,
      "OR"
    )
  ) {
    return false;
  }

  if (
    f.games.length &&
    !f.games.includes(play.gameId)
  ) {
    return false;
  }

  if (
    f.minWeight != null &&
    (
      play.weight == null ||
      play.weight < f.minWeight
    )
  ) {
    return false;
  }

  if (
    f.maxWeight != null &&
    (
      play.weight == null ||
      play.weight > f.maxWeight
    )
  ) {
    return false;
  }

  if (
    f.minRating != null &&
    (
      play.rating == null ||
      play.rating < f.minRating
    )
  ) {
    return false;
  }

  if (
    f.minPlayers != null &&
    play.playerCount < f.minPlayers
  ) {
    return false;
  }

  if (
    f.maxPlayers != null &&
    play.playerCount > f.maxPlayers
  ) {
    return false;
  }

  return true;
}

export function applyFilters(
  plays,
  f = filters
) {
  const baseBeforeQuality = plays.filter(
    play => passesBaseFilters(play, f)
  );

  const auditPlays = baseBeforeQuality.filter(play => passesAdvancedFilters(play, f));
  const excluded = new Set(baseBeforeQuality.filter(p=>p.results.review?.status=== "invalidated"));
  if (f.qualityMode === "noErrors" || f.qualityMode === "clean") {
    for (const issue of audit(baseBeforeQuality)) {
      if (["validated","corrected"].includes(issue.status)) continue;
      if (issue.severity === "Erro" || (f.qualityMode === "clean" && issue.severity === "Alerta")) excluded.add(issue.play);
    }
  }
  const basePlays = baseBeforeQuality.filter(play => !excluded.has(play));
  const filteredPlays = basePlays.filter(
    play => passesAdvancedFilters(play, f)
  );

  return {
    basePlays,
    filteredPlays,
    auditPlays,
    qualityExcluded: auditPlays.length - filteredPlays.length,

    total: plays.length,
    baseTotal: basePlays.length,
    filteredTotal: filteredPlays.length
  };
}

export function getFilterOptions(plays) {
  const sorted = values =>
    [...new Set(values)]
      .filter(Boolean)
      .sort((a, b) =>
        String(a).localeCompare(String(b))
      );

  return {
    years: sorted(
      plays.map(p => p.year)
    ).reverse(),

    mechanics: sorted(
      plays.flatMap(p => p.mechanics)
    ),

    categories: sorted(
      plays.flatMap(p => p.categories)
    ),

    designers: sorted(
      plays.flatMap(p => p.designers)
    ),

    playerCounts: [
      ...new Set(
        plays.map(p => p.playerCount)
      )
    ].sort((a, b) => a - b)
  };
}
