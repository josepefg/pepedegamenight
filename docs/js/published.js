import {medalTable} from './medals.js?v=40.6';
import {fetchPublication} from './publication.js?v=40.6';
const root=document.getElementById('published');
const node=(tag,t,p=root)=>{const n=document.createElement(tag);n.textContent=t;p.append(n);return n;};
const format=(metric,v)=>['winrate','loserate'].includes(metric)?(v*100).toLocaleString('pt-BR',{maximumFractionDigits:2})+'%':v.toLocaleString('pt-BR',{maximumFractionDigits:2});
try {
 const d=await fetchPublication();root.replaceChildren();
 const seasons=[...d.seasons].sort((a,b)=>b.end.localeCompare(a.end)||b.publishedAt.localeCompare(a.publishedAt));
 if(!seasons.length)node('p','Nenhuma premiação publicada até o momento.');
 else {
 const medalPanel=node('section','');medalPanel.className='panel medal-panel';node('h2','Quadro de medalhas',medalPanel);const medalControls=node('div','',medalPanel);medalControls.className='history-controls';const ml=node('label','Período ',medalControls), ms=node('select','',ml);for(const [v,t] of [['all','Todas as temporadas'],...seasons.map(s=>[s.id,s.name])]){const o=node('option',t,ms);o.value=v;}const mc=node('select','',node('label',' Categoria ',medalControls));for(const [v,t] of [['fame','Hall da Fama'],['shame','Hall da Vergonha']]){const o=node('option',t,mc);o.value=v;}const mt=node('select','',node('label',' Concorrente ',medalControls));for(const [v,t] of [['individual','Individual'],['couple','Casal / solo']]){const o=node('option',t,mt);o.value=v;}const mb=node('div','',medalPanel);function drawMedals(){mb.replaceChildren();const {rows,incomplete,unclassified}=medalTable(ms.value==='all'?seasons:seasons.filter(s=>s.id===ms.value),mc.value,mt.value);if(incomplete||unclassified)node('p','Histórico parcial: republique temporadas antigas para completar pódios e tipos de concorrente.',mb);if(!rows.length){node('p','Nenhuma medalha disponível nesta seleção.',mb);return;}const wrap=node('div','',mb);wrap.className='table-scroll';const table=node('table','',wrap);table.className='detail-table';const head=node('tr','',node('thead','',table));for(const t of ['Pos.','Concorrente','🥇 Ouro','🥈 Prata','🥉 Bronze','Total'])node('th',t,head);const body=node('tbody','',table);for(const r of rows){const tr=node('tr','',body);for(const v of [r.rank,r.name,r.gold,r.silver,r.bronze,r.total])node('td',String(v),tr);}}ms.onchange=mc.onchange=mt.onchange=drawMedals;drawMedals();
 const controls=node('section','');controls.className='panel history-controls';
 const label=node('label','Temporada ',controls);const select=node('select','',label);
 for(const s of seasons){const o=node('option',`${s.name} (${s.start} a ${s.end})`,select);o.value=s.id;}
 const categoryLabel=node('label','Categoria ',controls);const category=node('select','',categoryLabel);
 for(const [v,t] of [['all','Todas'],['fame','Hall da Fama'],['shame','Hall da Vergonha']]){const o=node('option',t,category);o.value=v;}
 const searchLabel=node('label','Buscar prêmio ou participante ',controls);const search=node('input','',searchLabel);search.type='search';
 const content=node('div','');content.className='history-content';const norm=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
 function draw(){content.replaceChildren();const s=seasons.find(x=>x.id===select.value);if(!s)return;
 node('h2',s.name,content);node('p',`${s.start} a ${s.end} · ${s.awards.length} premiações`,content);
 let shown=0;const q=norm(search.value.trim());
 for(const [key,title] of [['fame','Hall da Fama'],['shame','Hall da Vergonha']]){
 if(category.value!=='all'&&category.value!==key)continue;
 const awards=s.awards.filter(a=>a.category===key&&norm([a.name,a.description,...a.rows.flatMap(r=>[r.player,r.context])].join(' ')).includes(q));if(!awards.length)continue;shown+=awards.length;
 node('h3',title,content);const grid=node('div','',content);grid.className='history-grid';
 for(const a of awards){const card=node('article','',grid);card.className='panel podium-card';node('h3',`${a.icon??'🏆'} ${a.name}`,card);node('p',a.description??'',card);
 if(!a.rows.length)node('p','Sem concorrentes elegíveis',card);
 else for(const rank of [1,2,3]){const rows=a.rows.filter(r=>r.rank===rank);if(!rows.length)continue;const group=node('div','',card);group.className=`podium-rank rank-${rank}`;node('h4',`${['🥇','🥈','🥉'][rank-1]} ${rank}º lugar${rows.length>1?' — empate':''}`,group);for(const r of rows){const entry=node('div','',group);entry.className='podium-entry';node('strong',r.player,entry);if(r.context)node('span',r.context,entry);node('span',format(a.metric,r.value),entry);}}
 if(a.podiumComplete!==true)node('p','Publicação anterior: apenas posições originalmente divulgadas. O pódio precisa ser republicado.',card).className='history-note';
 }}if(!shown)node('p','Nenhuma premiação encontrada.',content);}
 select.onchange=category.onchange=search.oninput=draw;draw();
 }
}catch(e){root.textContent='Não foi possível carregar as premiações: '+e.message;}
