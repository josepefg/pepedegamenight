import {readShared} from './admin-integrity.js?v=40.6';
const KEY='game-time-player-eligibility-v1';
const empty=()=>({version:1,inactivePlayerIds:[]});
export let eligibility=empty();
export let eligibilityWarning='';
export const isEligible=id=>!eligibility.inactivePlayerIds.includes(String(id));
export function validateEligibility(data){
 if(data?.version!==1||!Array.isArray(data.inactivePlayerIds)||data.inactivePlayerIds.some(id=>typeof id!=='string'||!id.trim())||new Set(data.inactivePlayerIds).size!==data.inactivePlayerIds.length)throw Error('Formato de elegibilidade inválido.');
 return {version:1,inactivePlayerIds:[...data.inactivePlayerIds]};
}
export async function loadEligibility({local=true}={}){
 eligibilityWarning='';let next=empty();
 try{const r=await fetch(new URL('../data/player_eligibility.json',import.meta.url),{cache:'no-store'});if(r.ok)next=validateEligibility(await r.json());else if(r.status!==404)throw Error('HTTP '+r.status);}catch(e){eligibilityWarning='Cadastro compartilhado: '+e.message;}
 if(local)try{const raw=localStorage.getItem(KEY);if(raw)next=validateEligibility(JSON.parse(raw));}catch(e){eligibilityWarning+=' Cadastro local: '+e.message;}
 eligibility=next;
}
export function saveEligibility(data){const next=validateEligibility(data);localStorage.setItem(KEY,JSON.stringify(next));eligibility=next;}
export function setEligible(id,active){const ids=new Set(eligibility.inactivePlayerIds);if(active)ids.delete(String(id));else ids.add(String(id));saveEligibility({version:1,inactivePlayerIds:[...ids]});}
export async function resetEligibility(){const next=await readShared('player_eligibility.json',validateEligibility,empty);localStorage.removeItem(KEY);eligibility=next;eligibilityWarning='';}
