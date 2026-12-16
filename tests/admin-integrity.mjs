import assert from 'node:assert/strict';
import {protectFrozen,restoreStorage,readShared} from '../docs/js/admin-integrity.js?v=40.6';
const old={seasons:[{id:'a',name:'2026',status:'frozen',frozen:{rows:[1]}}]};
assert.throws(()=>protectFrozen(old,{seasons:[]}));assert.throws(()=>protectFrozen(old,{seasons:[{...old.seasons[0],frozen:{rows:[2]}}]}));protectFrozen(old,structuredClone(old));
const m=new Map([['a','old']]);const storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>{if(k==='b')throw Error('quota');m.set(k,v)},removeItem:k=>m.delete(k)};assert.throws(()=>restoreStorage(storage,[['a',1],['b',2]]));assert.equal(m.get('a'),'old');
globalThis.fetch=async()=>({ok:false,status:503});await assert.rejects(()=>readShared('seasons.json',x=>x,()=>old));console.log('Proteção de congelamento, rollback e falha HTTP: OK');
