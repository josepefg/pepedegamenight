import fs from 'node:fs';
import assert from 'node:assert/strict';
import {loadData,store,metadataCoverage} from '../docs/js/data.js?v=40.6';
import {loadSeasons,seasons,seasonContext,futureEnd} from '../docs/js/seasons.js?v=40.6';
import {awardRanking} from '../docs/js/awards-engine.js?v=40.6';
import {projectSeason} from '../docs/js/publication.js?v=40.6';
const dir=process.argv[2];
globalThis.localStorage={getItem:()=>null};
globalThis.fetch=async url=>{const p=dir+'/'+new URL(url).pathname.split('/').pop();return fs.existsSync(p)?{ok:true,json:async()=>JSON.parse(fs.readFileSync(p))}:{ok:false,status:404};};
await loadData();await loadSeasons();
assert.ok(metadataCoverage().covered>0);let count=0;
const canonical=rows=>rows.map(r=>JSON.stringify([r.rank,r.player,r.context??'',r.value,r.playerIds??[r.playerId],r.gameId??null])).sort();
for(const s of seasons.seasons.filter(s=>s.status==='frozen')){const ctx=seasonContext(s);for(const {award,rows} of s.frozen.results){const actual=awardRanking(award,ctx.filteredPlays,ctx.filters.minPlays,ctx.competition);assert.deepEqual(canonical(actual),canonical(rows),s.name+' / '+award.name);count++;}assert.throws(()=>projectSeason({...s,kind:'test'}),/teste/);}
assert.equal(futureEnd({end:'2099-01-01'},new Date(2026,11,16)),true);assert.equal(futureEnd({end:'2026-12-16'},new Date(2026,11,16)),false);
console.log('BGG:',metadataCoverage(),'prêmios congelados conferidos:',count);
