import { loadReviews } from "./reviews.js?v=40.3";
import { normalizeResults } from "./results.js?v=40.3";
import { GAME_OVERRIDES } from "./game-overrides.js?v=40.3";

import { CONFIG } from "./config.js?v=40.3";

import {
  sid,
  indexById,
  asNumber,
  asBoolean,
  uniqueStrings,
  getParticipants,
  durationMin,
  dateKey,
  yearOf,
  monthOf,
  quarterOf
} from "./utils.js?v=40.3";

export const store = {
  raw: null,

  players: [],
  games: [],
  locations: [],
  plays: [],

  playersById: new Map(),
  gamesById: new Map(),
  locationsById: new Map(),

  bgg: {},
  metadataState: "missing"
};

async function fetchJSON(path) {
  const response = await fetch(path, {
    cache: "no-store",
    signal: AbortSignal.timeout(30000)
  });

  if (!response.ok) {
    throw new Error(
      `${path}: HTTP ${response.status}`
    );
  }

  return response.json();
}

async function loadMetadata() {
  try {
    const data = await fetchJSON(
      CONFIG.paths.bgg
    );

    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data)
    ) {
      throw new Error("Formato BGG inválido");
    }

    store.bgg = data;

    store.metadataState =
      Object.keys(data).length
        ? "loaded"
        : "missing";

  } catch (error) {
    store.bgg = {};

    store.metadataState =
      error.message.includes("HTTP 404")
        ? "missing"
        : "error";

    console.warn(
      "Metadados BGG indisponíveis:",
      error.message
    );
  }
}

export function playerName(id) {
  return store.playersById.get(sid(id))?.name
    || `Jogador ${id}`;
}

export function gameName(id) {
  return store.gamesById.get(sid(id))?.name
    || `Jogo ${id}`;
}

export function locationName(id) {
  return store.locationsById.get(sid(id))?.name
    || "";
}

export function gameMetadata(gameId) {
  const game = store.gamesById.get(
    sid(gameId)
  );

  const bggId = sid(game?.bggId);

  return store.bgg[bggId] || null;
}

function normalizePlay(play) {
  const gameId = sid(play.gameRefId);

  const game = store.gamesById.get(gameId);

  const metadata = gameMetadata(gameId);

  const participants = getParticipants(play);
  const results = normalizeResults(play, game, participants);
  const cooperative = results.cooperative;

  const weight = asNumber(metadata?.weight);

  const rating = asNumber(metadata?.rating);

  return {
    id: sid(play.uuid ?? play.id),
    results,

    gameId,
    gameName: gameName(gameId),

    bggId: sid(game?.bggId),

    locationId: sid(play.locationRefId),

    locationName: locationName(
      play.locationRefId
    ),

    date: dateKey(play.playDate),
    dateTime: String(play.playDate || ""),
    year: yearOf(play.playDate),
    month: monthOf(play.playDate),
    quarter: quarterOf(play.playDate),

    duration: durationMin(play),

    cooperative,

    participants,

    playerIds: participants.map(p => p.id),

    playerCount: participants.length,

    winnerIds: participants
      .filter(p => p.result === "win")
      .map(p => p.id),

    mechanics: uniqueStrings(
      metadata?.mechanics
    ),

    categories: uniqueStrings(
      metadata?.categories
    ),

    designers: uniqueStrings(
      metadata?.designers ?? String(game?.designers || "").split(/,\s*/)
    ),

    weight:
      weight != null &&
      weight >= 1 &&
      weight <= 5
        ? weight
        : null,

    rating:
      rating != null &&
      rating > 0 &&
      rating <= 10
        ? rating
        : null,

    hasMetadata: metadata !== null,

    metadata,

    raw: play
  };
}

export async function loadData() {
  const data = await fetchJSON(
    CONFIG.paths.bgstats
  );

  if (![data?.plays, data?.players, data?.games, data?.locations].every(Array.isArray)) {
    throw new Error(
      "Exportação BGStats inválida"
    );
  }

  store.raw = data;

  store.players = data.players || [];
  store.games = data.games || [];
  store.locations = data.locations || [];

  store.playersById = indexById(
    store.players
  );

  store.gamesById = indexById(
    store.games
  );

  store.locationsById = indexById(
    store.locations
  );

  await loadMetadata();

  await loadReviews();
  rebuildPlays();
  return store;
}
export function rebuildPlays(){
  store.plays = store.raw.plays.filter(p => !asBoolean(p.ignored)).map(
    normalizePlay
  );

  return store;
}

export function metadataCoverage(
  plays = store.plays
) {
  const total = plays.length;

  const covered = plays.filter(
    p => p.hasMetadata
  ).length;

  return {
    total,
    covered,
    missing: total - covered,

    mechanics: plays.filter(
      p => p.mechanics.length > 0
    ).length,

    categories: plays.filter(
      p => p.categories.length > 0
    ).length,

    designers: plays.filter(
      p => p.designers.length > 0
    ).length,

    weight: plays.filter(
      p => p.weight !== null
    ).length,

    rating: plays.filter(
      p => p.rating !== null
    ).length,

    percentage: total
      ? covered / total
      : null
  };
}
