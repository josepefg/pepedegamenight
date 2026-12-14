import { asBoolean } from './utils.js';
export function normalizeResults(play, game, participants, cooperative) {
  const n = participants.length;
  const k = participants.filter(p => p.winner).length;
  const teams = asBoolean(play.usesTeams) || asBoolean(game?.usesTeams);
  const known = n > 0 && participants.every(p => p.winnerKnown);
  const valid = known && (cooperative ? k === 0 || k === n : k > 0);
  for (const p of participants) p.result = !valid ? 'unknown' : p.winner ? 'win' : 'loss';
  // Conservative baseline: team games and shared victories excluded until audited.
  const probability = valid && !cooperative && !teams && n >= 2 && k === 1 ? 1/n : null;
  return { teams, valid, probability, presumedLoss: cooperative && valid && k === 0 };
}
