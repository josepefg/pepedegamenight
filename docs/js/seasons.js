import {protectFrozen,readShared} from './admin-integrity.js?v=40.6';
import {buildFrozen,validateFrozen} from './frozen-results.js?v=40.6';
import { store } from './data.js?v=40.6';
import { eligibility, validateEligibility } from './eligibility.js?v=40.6';
import { couples, validateCouples } from './couples.js?v=40.6';

import { applyFilters } from './filters.js?v=40.6';
import { CONFIG } from './config.js?v=40.6';
const KEY='game-time-seasons-v1';
export let seasons={version:1,selectedId:null,seasons:[]};
export let seasonWarning='';
const dateOK=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const idsOK=a=>Array.isArray(a)&&a.every(x=>typeof x==='string'&&x.length)&&new Set(a).size===a.length;
export function validateSeasons(d){
 if(d?.version!==1||!Array.isArray(d.seasons))throw Error('Arquivo de temporadas inválido.');
 const ids=new Set();for(const s of d.seasons){
 if(typeof s.id!=='string'||!s.id||ids.has(s.id)||typeof s.name!=='string'||!s.name.trim()||!dateOK(s.start)||!dateOK(s.end)||s.start>s.end||(s.ceremony&&(!dateOK(s.ceremony)||s.ceremony<s.end))||!['draft','active','closed','frozen'].includes(s.status)||!idsOK(s.locations)||!idsOK(s.playerIds)||!idsOK(s.awardIds)||!['all','noErrors','clean'].includes(s.qualityMode)||typeof s.notes!=='string')throw Error('Temporada inválida: '+s.name);
 if(s.kind!==undefined&&!['official','test'].includes(s.kind))throw Error('Tipo de temporada inválido.');
 if(s.status==='frozen')validateFrozen(s.frozen,s.awardIds);else if(s.frozen)throw Error('Snapshot fora de temporada congelada.');validateEligibility(s.eligibility);validateCouples(s.couples);ids.add(s.id);
 }if(d.selectedId!==null&&!ids.has(d.selectedId))throw Error('Temporada selecionada inválida.');return structuredClone(d);
}
export async function loadSeasons({local=true}={}){let next={version:1,selectedId:null,seasons:[]};seasonWarning='';try{const r=await fetch(new URL('../data/seasons.json',import.meta.url),{cache:'no-store'});if(r.ok)next=validateSeasons(await r.json());else if(r.status!==404)throw Error('HTTP '+r.status);}catch(e){seasonWarning='GitHub: '+e.message;}if(local)try{const raw=localStorage.getItem(KEY);if(raw)next=validateSeasons(JSON.parse(raw));}catch(e){seasonWarning+=' Local: '+e.message;}seasons=next;}
export function saveSeasons(d){const next=validateSeasons(d);protectFrozen(seasons,next);localStorage.setItem(KEY,JSON.stringify(next));seasons=next;}
export function selectSeason(id){saveSeasons({...seasons,selectedId:id});}
export function selectedSeason(){return seasons.seasons.find(s=>s.id===seasons.selectedId)||null;}
export function snapshot(){return {playerIds:[...store.playersById.keys()],eligibility:structuredClone(eligibility),couples:structuredClone(couples)};}
export function saveSeason(s){const next=structuredClone(seasons);const i=next.seasons.findIndex(x=>x.id===s.id);if(i>=0&&['closed','frozen'].includes(next.seasons[i].status))throw Error('Reabra a temporada antes de editar.');if(s.status==='frozen')throw Error('Use a ação de congelamento.');if(i<0)next.seasons.push(s);else next.seasons[i]=s;saveSeasons(next);}
export function reopenSeason(id){const next=structuredClone(seasons);const s=next.seasons.find(x=>x.id===id);if(s?.status!=='closed')throw Error('Temporada não encerrada.');s.status='active';saveSeasons(next);}
export async function resetSeasons(){const next=await readShared('seasons.json',validateSeasons,()=>({version:1,selectedId:null,seasons:[]}));protectFrozen(seasons,next);localStorage.removeItem(KEY);seasons=next;seasonWarning='';}
export function seasonContext(s,plays=store.plays){const scoped=plays.filter(p=>p.date&&p.date>=s.start&&p.date<=s.end);const f={...structuredClone(CONFIG.defaults),years:[],locations:s.locations,players:[],qualityMode:s.qualityMode};return {...applyFilters(scoped,f),filters:f,competition:{isEligible:id=>s.playerIds.includes(String(id))&&!s.eligibility.inactivePlayerIds.includes(String(id)),couples:s.couples}};}

export function futureEnd(s,now=new Date()){const today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');return s.end>today;}
export async function freezeSeason(id,awards,{allowFuture=false}={}){const original=seasons.seasons.find(s=>s.id===id);if(original?.status!=='closed')throw Error('Encerre a temporada antes de congelar.');const ctx=seasonContext(original);const pending=ctx.filteredPlays.filter(p=>p.results.unresolvedModality);if(pending.length)throw Error(`${pending.length} partidas com conflito de modalidade não resolvido. Revise em Qualidade dos Dados antes de congelar.`);if(futureEnd(original)&&!allowFuture)throw Error('Encerramento futuro: confirme explicitamente antes de congelar.');const frozen=await buildFrozen(original,ctx,awards);if(seasons.seasons.find(s=>s.id===id)!==original)throw Error('Temporada alterada durante o cálculo.');const next=structuredClone(seasons);const s=next.seasons.find(s=>s.id===id);s.status='frozen';s.frozen=frozen;saveSeasons(next);return frozen;}
