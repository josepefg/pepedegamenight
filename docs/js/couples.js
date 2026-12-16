import {readShared} from './admin-integrity.js?v=40.6';
import { store } from './data.js?v=40.6';
const KEY='game-time-couples-v1';
export let couples={version:1,couples:[]};
export let coupleWarning='';
export function validateCouples(data){
 if(data?.version!==1||!Array.isArray(data.couples))throw Error('Formato de cadastro inválido.');
 const ids=new Set(),members=new Set();
 for(const c of data.couples){
  if(typeof c.id!=='string'||!c.id||ids.has(c.id)||typeof c.name!=='string'||!c.name.trim()||!['solo','couple'].includes(c.type)||typeof c.active!=='boolean'||!Array.isArray(c.playerIds)||c.playerIds.length!==(c.type==='solo'?1:2)||new Set(c.playerIds).size!==c.playerIds.length)throw Error('Cadastro inválido ou duplicado.');
  ids.add(c.id);
  for(const id of c.playerIds){if(typeof id!=='string'||!id)throw Error('ID de jogador inválido.');if(c.active&&members.has(id))throw Error('Jogador em mais de um cadastro ativo: '+id);if(c.active)members.add(id);}
 }
 return data;
}
export async function loadCouples(){
 coupleWarning='';
 try{const r=await fetch(new URL('../data/couples.json',import.meta.url),{cache:'no-store'});if(r.ok)couples=validateCouples(await r.json());else if(r.status!==404)throw Error('HTTP '+r.status);}catch(e){coupleWarning='Cadastro compartilhado: '+e.message;}
 try{const raw=localStorage.getItem(KEY);if(raw)couples=validateCouples(JSON.parse(raw));}catch(e){coupleWarning+=' Cadastro local: '+e.message;}
}
export function saveCouples(next){validateCouples(next);localStorage.setItem(KEY,JSON.stringify(next));couples=next;}
export function saveCouple(c){const next=structuredClone(couples);const i=next.couples.findIndex(x=>x.id===c.id);if(c.active&&c.playerIds.some(id=>!store.playersById.has(id)))throw Error('Jogador não encontrado no BGStats.');if(i<0)next.couples.push(c);else next.couples[i]=c;saveCouples(next);}
export async function resetLocalCouples(){const next=await readShared('couples.json',validateCouples,()=>({version:1,couples:[]}));localStorage.removeItem(KEY);couples=next;coupleWarning='';}
