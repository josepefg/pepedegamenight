import {readShared} from './admin-integrity.js?v=40.4';
import {validateRule} from './award-rules.js?v=40.4';
import {DEFAULT_AWARDS} from './awards-config.js?v=40.4';
export const KEY='game-time-awards-v1';
export const defaults=()=>({version:1,awards:structuredClone(DEFAULT_AWARDS)});
export let registry=defaults();
export let warning='';
export const templates=DEFAULT_AWARDS;
export function validateAwards(d){
 if(d?.version!==1||!Array.isArray(d.awards))throw Error('Cadastro de prêmios inválido.');
 const ids=new Set();for(const a of d.awards){
 const template=templates.some(t=>['metric','scope','minPlays','direction','competitor','aggregation','allowSolo'].every(k=>a[k]===t[k]));
 if(!a||typeof a.id!=='string'||!a.id.trim()||ids.has(a.id)||!['fame','shame'].includes(a.category)||typeof a.name!=='string'||!a.name.trim()||typeof a.description!=='string'||!a.description.trim()||typeof a.icon!=='string'||typeof a.active!=='boolean')throw Error('Prêmio inválido: '+a?.name);validateRule(a);ids.add(a.id);
 }return structuredClone(d);
}
export async function loadAwards({local=true}={}){let next=defaults();warning='';try{const r=await fetch(new URL('../data/awards.json',import.meta.url),{cache:'no-store'});if(r.ok)next=validateAwards(await r.json());else if(r.status!==404)throw Error('HTTP '+r.status);}catch(e){warning='GitHub: '+e.message;}if(local)try{const raw=localStorage.getItem(KEY);if(raw)next=validateAwards(JSON.parse(raw));}catch(e){warning+=' Local: '+e.message;}registry=next;}
export function saveAwards(d){const next=validateAwards(d);localStorage.setItem(KEY,JSON.stringify(next));registry=next;}
export async function resetAwards(){const next=await readShared('awards.json',validateAwards,defaults);localStorage.removeItem(KEY);registry=next;warning='';}
