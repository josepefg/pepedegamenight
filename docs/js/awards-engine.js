import {filterAward} from './award-rules.js';
import { isEligible } from './eligibility.js?v=34';
import { couples } from './couples.js';
import { aggregatePlayers, aggregateAdjustedWinrate, aggregateGames, summarize } from './statistics.js';
import { playerName, gameName } from './data.js';
export function streaks(plays,id) {
 let winStreak=0,lossStreak=0,w=0,l=0;
 for(const p of [...plays].sort((a,b)=>a.dateTime.localeCompare(b.dateTime)||a.id.localeCompare(b.id))) {
  const r=p.participants.find(x=>x.id===id)?.result;
  if(!r) continue;
  w=r==='win'?w+1:0; l=r==='loss'?l+1:0;
  winStreak=Math.max(w,winStreak); lossStreak=Math.max(l,lossStreak);
 }
 return {winStreak,lossStreak};
}
export function awardRanking(award,plays,min=0,competition={}) {
 const eligiblePlayer=competition.isEligible??isEligible;
 const registry=competition.couples??couples;
 plays=filterAward(award,plays);
 const competitive=plays.filter(p=>!p.cooperative&&p.playerCount>=2);
 const selected=award.scope==='cooperative'?plays.filter(p=>p.cooperative&&p.playerCount>=2):award.scope==='all'?plays:competitive;
 const extra=(subset,id)=>{const p=subset.filter(x=>x.playerIds.includes(id));return {days:new Set(p.map(x=>x.date).filter(Boolean)).size,opponents:new Set(p.flatMap(x=>x.playerIds).filter(x=>x!==id)).size,mechanicsCount:new Set(p.flatMap(x=>x.mechanics)).size,categoriesCount:new Set(p.flatMap(x=>x.categories)).size,mechanicsCoverage:p.filter(x=>x.mechanics.length).length,categoriesCoverage:p.filter(x=>x.categories.length).length};};
 const sample=r=>({totalHours:r.timedPlays,averageMinutes:r.timedPlays,averageWeight:r.weightCoverage,averageRating:r.ratingCoverage,mechanicsCount:r.mechanicsCoverage,categoriesCount:r.categoriesCoverage}[award.metric]??(["wins","losses","winrate","loserate","winStreak","lossStreak","performanceIndex","lossIndex"].includes(award.metric)?r.known:r.plays));
 let rows=[];
 const collect=(subset,context='')=>[...aggregatePlayers(subset)].map(([id,s])=>({playerId:id,player:playerName(id),context,...summarize(s),...streaks(subset,id),...extra(subset,id)}));
 if(award.scope==='adjusted') rows=aggregateAdjustedWinrate(selected).rows.map(r=>({...r,known:r.plays}));
 else if(award.scope==='game') {for(const [id] of aggregateGames(selected)) rows.push(...collect(selected.filter(p=>p.gameId===id),gameName(id)).map(r=>({...r,gameId:id})));}
 else if(award.scope==='opponent') {
  const map=new Map();
  for(const p of selected.filter(p=>!p.results.teams)) for(const loser of p.participants.filter(x=>x.result==='loss')) for(const winner of p.participants.filter(x=>x.result==='win')) {
   const key=JSON.stringify([loser.id,winner.id]); const r=map.get(key)||{playerId:loser.id,player:playerName(loser.id),context:playerName(winner.id),losses:0,plays:0,known:0};r.losses++;r.plays++;r.known++;map.set(key,r);
  } rows=[...map.values()];
 } else rows=collect(selected);
 if(award.competitor==='couple'){
  if(!['all','competitive','cooperative'].includes(award.scope))throw Error('Escopo não suportado para casal');
  const totals=aggregatePlayers(plays), byId=new Map(rows.map(r=>[r.playerId,r]));
  const metric=award.metric;
  const eligible=r=>r&&sample(r)>=award.minPlays&&Number.isFinite(r[metric]);
  const grouped=[];
  for(const c of registry.couples.filter(c=>c.active&&c.playerIds.every(eligiblePlayer)&&(c.type!=='solo'||award.allowSolo!==false))){
   const members=c.playerIds.map(id=>byId.get(id));
   if(!members.every(eligible)||!c.playerIds.every(id=>(totals.get(id)?.plays||0)>=min))continue;
   const values=members.map(r=>metric==='totalHours'?selected.filter(p=>p.playerIds.includes(r.playerId)).reduce((n,p)=>n+(p.duration??0),0)/60:r[metric]);
   let value;switch(award.aggregation){case 'min':value=Math.min(...values);break;case 'max':value=Math.max(...values);break;case 'avg':value=values.reduce((a,b)=>a+b,0)/values.length;break;case 'sum':value=values.reduce((a,b)=>a+b,0);break;default:throw Error('Agregação não suportada');}
   if(value<=0&&award.direction!=='asc')continue;
   grouped.push({player:c.name,playerIds:c.playerIds,context:members.map((r,i)=>`${r.player}: ${Number(values[i].toFixed(2)).toLocaleString('pt-BR')}`).join(' / '),value});
  }
  grouped.sort((a,b)=>(award.direction==='asc'?1:-1)*(a.value-b.value)||a.player.localeCompare(b.player));let rank=0,prev;return grouped.map((r,i)=>{if(r.value!==prev)rank=i+1;prev=r.value;return {...r,rank};});
 }
 const totals=aggregatePlayers(plays);
 const metric=award.metric;
 rows=rows.filter(r=> eligiblePlayer(r.playerId) && (totals.get(r.playerId)?.plays||0)>=min && sample(r)>=award.minPlays && Number.isFinite(r[metric]) && (r[metric]>0||award.direction==='asc'));
 rows.sort((a,b)=>(award.direction==='asc'?1:-1)*(a[metric]-b[metric])||a.player.localeCompare(b.player));
 let rank=0,previous;return rows.map((r,i)=>{if(r[metric]!==previous)rank=i+1;previous=r[metric];return {...r,rank,value:r[metric]};});
}
