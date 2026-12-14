// Count one medal per award and competitor, even when several contexts share a podium.
export function medalTable(seasons,category,competitor){
 const totals=new Map();let incomplete=0,unclassified=0;
 for(const s of seasons)for(const a of s.awards){
 if(a.category!==category)continue;
 if(a.podiumComplete!==true)incomplete++;
 if(!['individual','couple'].includes(a.competitor)){unclassified++;continue;}
 if(a.competitor!==competitor)continue;
 const best=new Map();
 for(const r of a.rows){const key=r.competitorKey||`name:${r.player}`;const old=best.get(key);if(!old||r.rank<old.rank)best.set(key,r);}
 for(const [key,r] of best){const t=totals.get(key)||{name:r.player,gold:0,silver:0,bronze:0,total:0};t[['gold','silver','bronze'][r.rank-1]]++;t.total++;totals.set(key,t);}
 }
 const rows=[...totals.values()].sort((a,b)=>b.gold-a.gold||b.silver-a.silver||b.bronze-a.bronze||a.name.localeCompare(b.name,'pt-BR'));
 rows.forEach((r,i)=>{const p=rows[i-1];r.rank=p&&p.gold===r.gold&&p.silver===r.silver&&p.bronze===r.bronze?p.rank:i+1;});return {rows,incomplete,unclassified};
}
