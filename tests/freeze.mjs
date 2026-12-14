import assert from 'node:assert/strict';
import fs from 'node:fs';
import {webcrypto} from 'node:crypto';
import {loadData,store} from '../docs/js/data.js';
import {saveSeasons,freezeSeason,seasons,reopenSeason,saveSeason,validateSeasons} from '../docs/js/seasons.js';
import {DEFAULT_AWARDS} from '../docs/js/awards-config.js';
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const raw=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));const storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};globalThis.fetch=async p=>String(p).includes('bgstats.json')?{ok:true,json:async()=>raw}:{ok:false,status:404};await loadData();
const s={id:'test',name:'Test',start:'2020-01-01',end:'2026-12-31',ceremony:'',status:'closed',locations:[],qualityMode:'all',awardIds:DEFAULT_AWARDS.map(a=>a.id),notes:'',playerIds:[...store.playersById.keys()],eligibility:{version:1,inactivePlayerIds:[]},couples:{version:1,couples:[]}};saveSeasons({version:1,selectedId:s.id,seasons:[s]});const f=await freezeSeason(s.id,DEFAULT_AWARDS);assert.equal(f.results.length,16);assert.equal(seasons.seasons[0].status,'frozen');assert.throws(()=>reopenSeason(s.id));assert.throws(()=>saveSeason(s));const before=JSON.stringify(f);store.plays=[];assert.equal(JSON.stringify(seasons.seasons[0].frozen),before);assert.deepEqual(validateSeasons(JSON.parse(JSON.stringify(seasons))),seasons);console.log('Congelamento, bloqueio, persistência JSON e independência da base: OK');
