import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadData,store} from '../docs/js/data.js?v=40.6';
import {aggregatePlayers,aggregateAdjustedWinrate,summarize,aggregateGames} from '../docs/js/statistics.js?v=40.6';
import {normalizeResults} from '../docs/js/results.js?v=40.6';
import {awardRanking} from '../docs/js/awards-engine.js?v=40.6';
import {DEFAULT_AWARDS} from '../docs/js/awards-config.js?v=40.6';
import {saveReview} from '../docs/js/reviews.js?v=40.6';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
const storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
const raw=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
globalThis.fetch=async p=>String(p).includes('bgstats.json')?{ok:true,json:async()=>raw}:{ok:false,status:404};await loadData();
const counts=new Map();for(const p of store.plays)for(const x of p.participants){const c=counts.get(x.id)??{win:0,loss:0,neutral:0,unknown:0};c[x.result]++;counts.set(x.id,c);}
for(const [id,s] of aggregatePlayers(store.plays)){const c=counts.get(id),r=summarize(s);assert.equal(r.plays,Object.values(c).reduce((a,b)=>a+b,0));assert.equal(r.wins,c.win);assert.equal(r.losses,c.loss);assert.equal(r.neutral,c.neutral);assert.equal(r.unknown,c.unknown);if(r.known)near(r.winrate+r.loserate,1);else assert.equal(r.winrate,null);}
let seq=0;const make=(w,code=1,coop=false,teams=false,weight=null,rating=null,duration=null)=>{const participants=w.map((winner,i)=>({id:String(i),winner,winnerKnown:true}));const results=normalizeResults({scoringSetting:code,usesTeams:teams},{id:999,cooperative:coop},participants);return {id:String(++seq),date:'2026-01-01',dateTime:String(seq).padStart(3,'0'),gameId:'g',playerIds:participants.map(p=>p.id),playerCount:w.length,participants,results,cooperative:results.cooperative,weight,rating,duration,mechanics:[],categories:[]};};
const plays=[make([true,false],1,false,false,2,8,60),make([false,true,false],1,false,false,4,6,120),make([false,false],9),make([false,false]),make([true,true],4,true),make([false,false],4,true),make([true,true]),make([true,false],1,false,true),make([true])];
const r=summarize(aggregatePlayers(plays).get('0'));assert.equal(r.plays,9);assert.equal(r.wins,5);assert.equal(r.losses,2);assert.equal(r.neutral,1);assert.equal(r.unknown,1);near(r.winrate,5/7);near(r.loserate,2/7);assert.equal(r.averageWeight,3);assert.equal(r.averageRating,7);assert.equal(r.averageMinutes,90);assert.equal(r.totalHours,3);assert.equal(r.weightCoverage,2);
const a=aggregateAdjustedWinrate(plays);assert.equal(a.eligiblePlays,2);assert.equal(a.excludedPlays,7);const x=a.rows.find(r=>r.playerId==='0');near(x.expectedWins,5/6);near(x.performanceIndex,120);near(x.lossIndex,600/7);near(x.zScore,(1-5/6)/Math.sqrt(1/4+2/9));
const comp={isEligible:()=>true,couples:{couples:[]}};const rule={...DEFAULT_AWARDS[0],scope:'all',metric:'averageWeight',minPlays:2,filters:{minWeight:3}};assert.equal(awardRanking(rule,plays,0,comp).length,0);assert.equal(awardRanking({...rule,minPlays:1},plays,0,comp)[0].value,4);
const rawPlay={uuid:'test-review',scoringSetting:1};saveReview(rawPlay,{status:'ignored',result:'all_win'});const ps=[{winner:true,winnerKnown:true},{winner:false,winnerKnown:true}];normalizeResults(rawPlay,{id:999,cooperative:false},ps);assert.equal(ps[1].result,'loss');
console.log('Integridade estatística: OK',store.plays.length,'partidas;',counts.size,'jogadores');
