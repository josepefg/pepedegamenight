import {awardRanking} from './awards-engine.js?v=40.4';
import {store} from './data.js?v=40.4';
import {reviews} from './reviews.js?v=40.4';
export async function digest(value){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');}
export async function buildFrozen(season,ctx,awards){
 const missing=season.awardIds.filter(id=>!awards.some(a=>a.id===id));if(missing.length)throw Error('Prêmios ausentes: '+missing.join(', '));
 if(!season.awardIds.length||!ctx.filteredPlays.length)throw Error('Temporada sem prêmios ou partidas.');
 const results=season.awardIds.map(id=>{const award=awards.find(a=>a.id===id);const rows=awardRanking(award,ctx.filteredPlays,ctx.filters.minPlays,ctx.competition).map(r=>({rank:r.rank,player:r.player,context:r.context??'',value:r.value,playerIds:r.playerIds??[r.playerId],...(r.gameId?{gameId:r.gameId}:{})}));return {award:structuredClone(award),rows};});
 const sources={bgstats:await digest(store.raw),bgg:await digest(store.bgg),reviews:await digest(reviews),plays:await digest(ctx.filteredPlays.map(p=>p.id))};
 return {version:1,engine:'35.2',createdAt:new Date().toISOString(),playCount:ctx.filteredPlays.length,sources,results};
}
export function validateFrozen(f,awardIds){if(f?.version!==1||typeof f.engine!=='string'||!Number.isFinite(Date.parse(f.createdAt))||!Number.isInteger(f.playCount)||f.playCount<1||!f.sources||!['bgstats','bgg','reviews','plays'].every(k=>/^[a-f0-9]{64}$/.test(f.sources[k]))||!Array.isArray(f.results)||f.results.length!==awardIds.length||f.results.some((r,i)=>r.award?.id!==awardIds[i]||!['fame','shame'].includes(r.award.category)||typeof r.award.name!=='string'||!Array.isArray(r.rows)||r.rows.some(x=>!Number.isInteger(x.rank)||x.rank<1||typeof x.player!=='string'||!Number.isFinite(x.value)||!Array.isArray(x.playerIds))))throw Error('Resultados congelados inválidos.');return f;}
