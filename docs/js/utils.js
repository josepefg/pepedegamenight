
export const el = id =>
  document.getElementById(id);

export const sid = value =>
  value == null ? "" : String(value);

export function indexById(items = []) {
  return new Map(
    items
      .filter(item => item?.id != null)
      .map(item => [sid(item.id), item])
  );
}

export function asNumber(value) {
  if (
    value == null ||
    value === "" ||
    typeof value === "boolean"
  ) {
    return null;
  }

  const n = Number(value);

  return Number.isFinite(n) ? n : null;
}

export function asBoolean(value) {
  return (
    value === true ||
    value === 1 ||
    ["true", "1", "yes", "sim"].includes(
      String(value).trim().toLowerCase()
    )
  );
}

export function dateKey(value) {
  const match = String(value || "").match(
    /^\d{4}-\d{2}-\d{2}/
  );

  return match ? match[0] : "";
}

export function yearOf(value) {
  return dateKey(value).slice(0, 4);
}

export function monthOf(value) {
  return dateKey(value).slice(0, 7);
}

export function quarterOf(value) {
  const date = dateKey(value);

  if (!date) return "";

  const month = Number(date.slice(5, 7));
  const quarter = Math.ceil(month / 3);

  return `${date.slice(0, 4)}-T${quarter}`;
}

export function durationMin(play) {
  const value = asNumber(play?.durationMin);

  return value != null && value > 0
    ? value
    : null;
}

export function round(value, decimals = 2) {
  return Number.isFinite(value)
    ? Number(value.toFixed(decimals))
    : null;
}

export function pct(value, decimals = 1) {
  return Number.isFinite(value)
    ? `${(value * 100).toFixed(decimals)}%`
    : "—";
}

export function hours(minutes) {
  return round(minutes / 60, 1);
}

export function mean(values) {
  const valid = values.filter(Number.isFinite);

  if (!valid.length) return null;

  return valid.reduce((a, b) => a + b, 0)
    / valid.length;
}

export function median(values) {
  const sorted = values
    .filter(Number.isFinite)
    .sort((a, b) => a - b);

  if (!sorted.length) return null;

  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function uniqueStrings(values) {
  if (!Array.isArray(values)) return [];

  return [
    ...new Set(
      values
        .filter(v => typeof v === "string")
        .map(v => v.trim())
        .filter(Boolean)
    )
  ];
}

export function matchesSelection(
  values,
  selected,
  mode = "OR"
) {
  if (!selected.length) return true;

  const available = new Set(values);

  return mode === "AND"
    ? selected.every(v => available.has(v))
    : selected.some(v => available.has(v));
}

export function getParticipants(play) {
  const participants = new Map();

  for (const score of play.playerScores || []) {
    const id = sid(score.playerRefId);

    if (!id) continue;

    const existing = participants.get(id);

    participants.set(id, {
      id,

      winner:
        asBoolean(score.winner) ||
        Boolean(existing?.winner),

      winnerKnown: [true, false, 0, 1, "true", "false", "0", "1"].includes(score.winner),
      rank: asNumber(score.rank),
      team: sid(score.team),
      score: asNumber(score.score)
    });
  }

  return [...participants.values()];
}

export function escapeHTML(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
