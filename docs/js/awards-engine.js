import {filterAward} from './award-rules.js?v=40.6';
import { isEligible } from './eligibility.js?v=40.6';
import { couples } from './couples.js?v=40.6';
import { aggregatePlayers, aggregateAdjustedWinrate, aggregateGames, summarize } from './statistics.js?v=40.6';
import { playerName, gameName } from './data.js?v=40.6';
const tieOrder=(a,b)=>a.player.localeCompare(b.player,"pt-BR")||String(a.context??"").localeCompare(String(b.context??""),"pt-BR")||JSON.stringify([a.playerIds??[a.playerId],a.gameId,a.opponentId]).localeCompare(JSON.stringify([b.playerIds??[b.playerId],b.gameId,b.opponentId]));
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
export function awardRanking(award,plays,min=0,competition={},diagnostics=null) {
 const reject=(name,reason)=>diagnostics?.push({name,reason});
 const eligiblePlayer=competition.isEligible??isEligible;
 const registry=competition.couples??couples;
 plays=filterAward(award,plays);
 const competitive=plays.filter(p=>!p.cooperative&&p.playerCount>=2);
 const selected=award.scope==='cooperative'?plays.filter(p=>p.cooperative&&p.playerCount>=2):award.scope==='all'?plays:competitive;
 const extra=(subset,id)=>{const p=subset.filter(x=>x.playerIds.includes(id));return {days:new Set(p.map(x=>x.date).filter(Boolean)).size,opponents:new Set(p.flatMap(x=>x.playerIds).filter(x=>x!==id)).size,mechanicsCount:new Set(p.flatMap(x=>x.mechanics)).size,categoriesCount:new Set(p.flatMap(x=>x.categories)).size,mechanicsCoverage:p.filter(x=>x.mechanics.length).length,categoriesCoverage:p.filter(x=>x.categories.length).length};};
 const sample=r=>({totalHours:r.timedPlays,averageMinutes:r.timedPlays,averageWeight:r.weightCoverage,averageRating:r.ratingCoverage,mechanicsCount:r.mechanicsCoverage,categoriesCount:r.categoriesCoverage}[award.metric]??(["wins","losses","winrate","loserate","winStreak","lossStreak","performanceIndex","lossIndex"].includes(award.metric)?r.known:r.plays));
 let rows=[];
 const collect=(subset,context='')=>[...aggregatePlayers(subset)].map(([id,s])=>({playerId:id,player:playerName(id),context,...summarize(s),totalHours:s.minutes/60,averageMinutes:s.timedPlays?s.minutes/s.timedPlays:null,averageWeight:s.weights.length?s.weights.reduce((a,b)=>a+b,0)/s.weights.length:null,averageRating:s.ratings.length?s.ratings.reduce((a,b)=>a+b,0)/s.ratings.length:null,...streaks(subset,id),...extra(subset,id)}));
 if(award.scope==='adjusted') rows=aggregateAdjustedWinrate(selected).rows.map(r=>({...r,known:r.plays,performanceIndex:r.wins/r.expectedWins*100,lossIndex:r.losses/r.expectedLosses*100}));
 else if(award.scope==='game') {for(const [id] of aggregateGames(selected)) rows.push(...collect(selected.filter(p=>p.gameId===id),gameName(id)).map(r=>({...r,gameId:id})));}
 else if(['mechanic','category'].includes(award.scope)){const field=award.scope==='mechanic'?'mechanics':'categories';for(const key of new Set(selected.flatMap(p=>p[field])))rows.push(...collect(selected.filter(p=>p[field].includes(key)),key));}
 else if(award.scope==='opponent') {
  const map=new Map();
  for(const p of selected.filter(p=>!p.results.teams)) for(const loser of p.participants.filter(x=>x.result==='loss')) for(const winner of p.participants.filter(x=>x.result==='win')) {
   const key=JSON.stringify([loser.id,winner.id]); const r=map.get(key)||{playerId:loser.id,player:playerName(loser.id),context:playerName(winner.id),opponentId:winner.id,losses:0,plays:0,known:0};r.losses++;r.plays++;r.known++;map.set(key,r);
  } rows=[...map.values()];
 } else rows=collect(selected);
 if(award.competitor==='couple'){
  if(!['all','competitive','cooperative'].includes(award.scope))throw Error('Escopo não suportado para casal');
  const totals=aggregatePlayers(plays), byId=new Map(rows.map(r=>[r.playerId,r]));
  const metric=award.metric;
  const eligible=r=>r&&sample(r)>=award.minPlays&&Number.isFinite(r[metric]);
  const grouped=[];
  for(const c of registry.couples.filter(c=>c.active&&c.playerIds.every(eligiblePlayer)&&(c.type!=='solo'||award.allowSolo!==false))){
   const subset=award.participation==='together'?selected.filter(p=>c.playerIds.every(id=>p.playerIds.includes(id))):selected;
   const memberMap=award.participation==='together'?new Map(collect(subset).map(r=>[r.playerId,r])):byId;
   const members=c.playerIds.map(id=>memberMap.get(id));
   if(!members.every(eligible)||!c.playerIds.every(id=>(totals.get(id)?.plays||0)>=min)){reject(c.name,'Amostra insuficiente ou indicador indisponível');continue;}
   const values=members.map(r=>metric==='totalHours'?subset.filter(p=>p.playerIds.includes(r.playerId)).reduce((n,p)=>n+(p.duration??0),0)/60:r[metric]);
   let value;switch(award.aggregation){case 'min':value=Math.min(...values);break;case 'max':value=Math.max(...values);break;case 'avg':value=values.reduce((a,b)=>a+b,0)/values.length;break;case 'sum':value=values.reduce((a,b)=>a+b,0);break;case 'combined':value=members.reduce((n,r)=>n+r[award.metric==='winrate'?'wins':'losses'],0)/members.reduce((n,r)=>n+r.known,0);break;case 'union':case 'intersection':{const sets=c.playerIds.map(id=>new Set(subset.filter(p=>p.playerIds.includes(id)).flatMap(p=>({uniqueGames:[p.gameId],mechanicsCount:p.mechanics,categoriesCount:p.categories,days:p.date?[p.date]:[],opponents:p.playerIds.filter(x=>x!==id)})[metric])));value=award.aggregation==='union'?new Set(sets.flatMap(x=>[...x])).size:[...sets[0]].filter(x=>sets.every(t=>t.has(x))).length;break;}default:throw Error('Agregação não suportada');}
   if(value<=0&&award.direction!=='asc')continue;
   grouped.push({player:c.name,playerIds:c.playerIds,context:members.map((r,i)=>`${r.player}: ${Number(values[i].toFixed(2)).toLocaleString('pt-BR')}`).join(' / '),value});
  }
  grouped.sort((a,b)=>(award.direction==='asc'?1:-1)*(a.value-b.value)||tieOrder(a,b));let rank=0,prev;return grouped.map((r,i)=>{if(r.value!==prev)rank=i+1;prev=r.value;return {...r,rank};});
 }
 const totals=aggregatePlayers(plays);
 const metric=award.metric;
 for(const r of rows){if(!eligiblePlayer(r.playerId))reject(r.player,'Inelegível');else if((totals.get(r.playerId)?.plays||0)<min||sample(r)<award.minPlays)reject(r.player,'Amostra insuficiente');else if(!Number.isFinite(r[metric]))reject(r.player,'Indicador indisponível');}
 rows=rows.filter(r=> eligiblePlayer(r.playerId) && (totals.get(r.playerId)?.plays||0)>=min && sample(r)>=award.minPlays && Number.isFinite(r[metric]) && (r[metric]>0||award.direction==='asc'));
 rows.sort((a,b)=>(award.direction==='asc'?1:-1)*(a[metric]-b[metric])||tieOrder(a,b));
 let rank=0,previous;return rows.map((r,i)=>{if(r[metric]!==previous)rank=i+1;previous=r[metric];return {...r,rank,value:r[metric]};});
}
