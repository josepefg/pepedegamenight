const KEY='game-time-reviews-v1';
export let reviews={version:1,playReviews:{},gameRules:[],history:[]};
export function fingerprint(p){return JSON.stringify([p.gameRefId,p.scoringSetting,p.manualWinner,p.usesTeams,p.playerScores]);}
export function validate(x){if(x?.version!==1||!x.playReviews||typeof x.playReviews!=='object'||Array.isArray(x.playReviews)||!Array.isArray(x.gameRules)||!Array.isArray(x.history))throw Error('Formato de revisões inválido');return x;}
export async function loadReviews(){try{const r=await fetch(new URL('../data/reviews.json',import.meta.url),{cache:'no-store'});if(r.ok)reviews=validate(await r.json());else if(r.status!==404)throw Error('HTTP '+r.status);}catch(e){console.warn(e);}
try{const local=localStorage.getItem(KEY);if(local)reviews=validate(JSON.parse(local));}catch(e){console.warn(e);}}
export function getReview(p){const r=reviews.playReviews[p.uuid??p.id];return r&&r.fingerprint===fingerprint(p)?r:null;}
export function staleReview(p){return !!reviews.playReviews[p.uuid??p.id]&&!getReview(p);}
function persist(next){validate(next);localStorage.setItem(KEY,JSON.stringify(next));reviews=next;}
export function saveReview(p,decision){const next=structuredClone(reviews),id=p.uuid??p.id;if(!id)throw Error('Partida sem identificador');next.history.push({id,previous:next.playReviews[id]??null,date:new Date().toISOString()});next.playReviews[id]={...decision,fingerprint:fingerprint(p),date:new Date().toISOString()};persist(next);}
export function undoReview(p){const next=structuredClone(reviews),id=p.uuid??p.id;const i=next.history.findLastIndex(h=>h.id===id);if(i>=0){const h=next.history.splice(i,1)[0];if(h.previous)next.playReviews[id]=h.previous;else delete next.playReviews[id];}else delete next.playReviews[id];persist(next);}
export function saveRule(rule){const next=structuredClone(reviews);next.gameRules.push({...rule,date:new Date().toISOString()});persist(next);}
export function removeRule(i){const next=structuredClone(reviews);next.gameRules.splice(i,1);persist(next);}
export function importReviews(x){persist(validate(x));}
