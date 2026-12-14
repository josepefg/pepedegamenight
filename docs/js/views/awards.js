import {metrics as ruleMetrics,scopes as ruleScopes} from '../award-rules.js';
import { selectedSeason, seasons, selectSeason, seasonContext } from '../seasons.js?v=34.2';
import { reviews, saveReview, undoReview, saveRule, removeRule, importReviews } from "../reviews.js";
import { rebuildPlays } from "../data.js";
import { audit, coverageForAward } from '../quality.js';
import { store, playerName } from '../data.js';
import { registry } from '../award-registry.js?v=34.2';
import { awardRanking } from '../awards-engine.js?v=34.2';
import { notice, simpleTable, renderTable, textColumn, numberColumn } from '../ui.js';
import { el, pct } from '../utils.js';
function renderAwards(ctx,category){
 const selector=document.createElement('select');selector.setAttribute('aria-label','Temporada');for(const [id,name] of [['','Simulação com filtros gerais'],...seasons.seasons.map(s=>[s.id,s.name])]){const o=document.createElement('option');o.value=id;o.textContent=name;selector.append(o);}selector.value=seasons.selectedId??'';selector.onchange=()=>{selectSeason(selector.value||null);ctx.refresh();};el('viewContent').append(selector);
 const season=selectedSeason();if(season){const scoped=seasonContext(season);ctx={...ctx,...scoped};notice(`${season.name}: ${season.start} a ${season.end} | ${ctx.filteredPlays.length} partidas. Filtros gerais ignorados; resultados dinâmicos, inclusive após encerramento.`);}
 notice('Premiações calculadas sobre as partidas filtradas, incluindo todos os participantes dessas partidas nos cálculos. Somente concorrentes ativos são classificados; casais exigem todos os integrantes ativos. Empates compartilham posição.');
 if(season&&season.awardIds.some(id=>!registry.awards.some(a=>a.id===id)))notice('Há prêmios vinculados ausentes do cadastro. Confira a Central de Dados.');
 for(const a of registry.awards.filter(x=>x.category===category&&(season?season.awardIds.includes(x.id):x.active))){
  const rows=awardRanking(a,ctx.filteredPlays,ctx.filters.minPlays,ctx.competition);
  const card=document.createElement('section');card.className='award-card';
  const title=document.createElement('h3');title.textContent=`${a.icon} ${a.name}`;card.append(title);
  const desc=document.createElement('p');desc.className='award-description';desc.textContent=a.description;card.append(desc);
  const metrics={...ruleMetrics,wins:'Número de vitórias',losses:'Número de derrotas',performanceIndex:'Índice de vitórias ajustado',lossIndex:'Índice de derrotas ajustado',winrate:'Taxa de vitórias',loserate:'Taxa de derrotas',winStreak:'Sequência de vitórias',lossStreak:'Sequência de derrotas',averageWeight:'Complexidade média BGG',totalHours:'Horas jogadas',uniqueGames:'Jogos distintos'};
  const scopes={...ruleScopes,competitive:'Partidas competitivas',cooperative:'Partidas cooperativas',all:'Todas as modalidades',adjusted:'Partidas elegíveis ao ajuste',game:'Por jogo competitivo',opponent:'Por adversário vencedor (sem equipes)'};
  const methods={min:'Menor valor dos integrantes',max:'Maior valor dos integrantes',avg:'Média dos integrantes',sum:'Soma dos integrantes',union:'União sem duplicidades',intersection:'Interseção',combined:'Taxa combinada'};
  const criteria=document.createElement('p');criteria.className='award-criteria';
  const minimum=a.metric==='totalHours'?'partidas com duração':a.metric==='averageWeight'?'partidas com complexidade BGG':a.scope==='adjusted'?'partidas elegíveis ao ajuste':'partidas com resultado válido';
  criteria.textContent=`${a.competitor==='couple'?'Casal / solo':'Individual'} · ${metrics[a.metric]??a.metric} · ${scopes[a.scope]??a.scope} · Mínimo: ${a.minPlays} ${a.metric==='uniqueGames'?'partidas':minimum}${a.competitor==='couple'?' por integrante':''}.`;
  card.append(criteria);
  if(a.competitor==='couple'){const rule=document.createElement('p');rule.className='award-criteria';rule.textContent=`Regra do casal: ${methods[a.aggregation]??a.aggregation}. ${a.participation==='together'?'Somente partidas juntos.':'Participação independente.'} Para solo, vale o próprio resultado.`;card.append(rule);}
  const fmt=v=>['winrate','loserate'].includes(a.metric)?pct(v):Number(v.toFixed(2)).toLocaleString('pt-BR');
  const winner=document.createElement('strong');winner.textContent=rows.length?rows.filter(r=>r.rank===1).map(r=>`${r.player}${r.context?' — '+r.context:''} (${fmt(r.value)})`).join(' / '):'Sem concorrentes elegíveis';card.append(winner);
  for(const r of rows.filter(r=>r.rank===1)){for(const id of r.playerIds??[r.playerId]){const c=coverageForAward(a,ctx.filteredPlays,id,r.gameId);const line=document.createElement('p');line.textContent=`${playerName(id)}: cobertura ${c.valid}/${c.total} (${c.total?pct(c.valid/c.total):'—'}); ${c.total-c.valid} fora do cálculo de cobertura.`;card.append(line);}}
  if(rows.length){const details=document.createElement('details');const summary=document.createElement('summary');summary.textContent='Ranking completo';details.append(summary,simpleTable([{title:'Posição',data:'rank'},{title:'Concorrente',data:'player'},{title:'Contexto',data:'context'},{title:'Valor',data:'value',format:fmt}],rows));card.append(details);}
  el('viewContent').append(card);
 }
}
export const renderFame=ctx=>renderAwards(ctx,'fame');
export const renderShame=ctx=>renderAwards(ctx,'shame');
export function renderQuality(ctx){
 notice('A auditoria ignora o filtro global de qualidade para permitir revisar partidas excluídas. Os demais filtros globais continuam ativos, salvo Todo o histórico.');
 const root=el('viewContent'), controls=document.createElement('section');controls.className='panel';root.append(controls);
 const options=[['integrity','Integridade'],['result','Resultados'],['classification','Classificação'],['multiple','Múltiplos vencedores'],['teams','Equipes'],['score','Pontuação e ranking'],['duration','Duração'],['bgg','BGG']];
 const selected=new Set(['integrity','result','classification','multiple','teams','score']);
 const makeCheck=(label,checked,fn)=>{const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=checked;i.onchange=()=>{fn(i.checked);draw();};l.append(i,document.createTextNode(' '+label));controls.append(l);};
 const severities=new Set(['Erro','Alerta']);
 const heading=document.createElement('h3');heading.textContent='Gravidade';controls.append(heading);
 for(const [key,label] of [['Erro','Erros'],['Alerta','Alertas'],['Exceção','Exceções conhecidas']])makeCheck(label,severities.has(key),v=>v?severities.add(key):severities.delete(key));
 const categoryHeading=document.createElement('h3');categoryHeading.textContent='Categorias';controls.append(categoryHeading);
 let all=false;for(const [key,label] of options)makeCheck(label,selected.has(key),v=>v?selected.add(key):selected.delete(key));
 const scopeHeading=document.createElement('h3');scopeHeading.textContent='Escopo';controls.append(scopeHeading);
 makeCheck('Todo o histórico',false,v=>all=v);
 const exportBtn=document.createElement('button');exportBtn.textContent='Exportar inconsistências (CSV)';controls.append(exportBtn);
 const refresh=()=>{rebuildPlays();ctx.refresh();};
 const action=(label,fn,parent=controls)=>{const b=document.createElement("button");b.textContent=label;b.onclick=async()=>{try{await fn();}catch(e){alert(e.message);}};parent.append(b);return b;};
 action("Exportar revisões JSON",()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(reviews,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=u;a.download="reviews.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);});
 const file=document.createElement("input");file.type="file";file.accept=".json";file.onchange=async()=>{try{if(file.files[0]&&confirm("Substituir revisões locais pelo arquivo?")){importReviews(JSON.parse(await file.files[0].text()));refresh();}}catch(e){alert(e.message);}};controls.append(file);
 for(const [i,r] of reviews.gameRules.entries())action(`Remover regra ${r.gameId} / ${r.playerCount||"todos"}`,()=>{if(confirm("Remover regra?")){removeRule(i);refresh();}});
 const statuses=new Set(["pending"]);for(const [k,l] of [["pending","Pendentes"],["validated","Validadas"],["corrected","Corrigidas"],["ignored","Ignoradas"],["invalidated","Invalidadas"]])makeCheck(l,statuses.has(k),v=>v?statuses.add(k):statuses.delete(k));
 const body=document.createElement('div');root.append(body);let visible=[];
 const columns=[['Data','date'],['Local','location'],['ID','id'],['Gravidade','severity'],['Revisão','status'],['Código','code'],['Manual','manual'],['Ocorrência','issue'],['Jogadores / resultado / pontos / posição / equipe','players'],['Sugestão','fix']];
 const flatten=r=>({game:r.play.gameName,date:r.play.dateTime,location:r.play.locationName,id:r.play.id,severity:r.severity,status:r.status,code:r.play.results.code,manual:String(r.play.raw.manualWinner),issue:r.issue,fix:r.fix,players:r.play.participants.map(p=>`${playerName(p.id)}: ${p.result}; ${p.score??'—'}; ${p.rank??'—'}; ${p.team||'—'}`).join(' | ')});
 function draw(){body.replaceChildren();const plays=all?store.plays:ctx.auditPlays;const issues=audit(plays);visible=issues.filter(r=>selected.has(r.type)&&(severities.has(r.severity)||r.status!=="pending")&&statuses.has(r.status)).map(flatten);
 const errors=new Set(issues.filter(r=>r.severity==='Erro'&&!["validated","corrected"].includes(r.status)).map(r=>r.play.id));const warnings=new Set(issues.filter(r=>r.severity==='Alerta').map(r=>r.play.id));
 notice(`${plays.length} partidas analisadas | ${errors.size} com erro | ${warnings.size} com alerta | ${plays.length?pct(plays.filter(p=>p.results.valid).length/plays.length):'—'} com resultado aceito (inclui derrotas presumidas) | ${visible.length} ocorrências exibidas`,body);
 const priority={Erro:0,Alerta:1,'Exceção':2};visible.sort((a,b)=>priority[a.severity]-priority[b.severity]||String(a.date).localeCompare(String(b.date)));
 const groups=new Map();for(const r of visible){if(!groups.has(r.game))groups.set(r.game,[]);groups.get(r.game).push(r);}
 for(const [game,rows] of [...groups].sort((a,b)=>priority[a[1][0].severity]-priority[b[1][0].severity]||b[1].filter(r=>r.severity==='Erro').length-a[1].filter(r=>r.severity==='Erro').length||a[0].localeCompare(b[0]))){const d=document.createElement('details');d.className='panel';const s=document.createElement('summary');s.textContent=`${game} — ${rows.filter(r=>r.severity==='Erro').length} erros | ${rows.filter(r=>r.severity==='Alerta').length} alertas | ${rows.filter(r=>r.severity==='Exceção').length} exceções`;d.append(s,simpleTable(columns.map(([title,data])=>({title,data})),rows));for(const row of rows){const issue=issues.find(x=>x.play.id===row.id&&x.issue===row.issue);if(!issue)continue;const p=issue.play;action(`Revisar ${row.date} — ${row.issue}`,()=>{const panel=document.createElement('div');panel.className='panel';const select=(label,opts)=>{const l=document.createElement('label');l.textContent=label;const s=document.createElement('select');for(const [v,t] of opts){const o=document.createElement('option');o.value=v;o.textContent=t;s.append(o);}l.append(s);panel.append(l);return s;};const status=select('Decisão',[['validated','Validar'],['corrected','Corrigir'],['ignored','Ignorar'],['invalidated','Invalidar']]);const result=select('Resultado',[['original','Original'],['all_loss','Todos perderam'],['all_win','Todos ganharam'],['neutral','Neutro']]);const mode=select('Modalidade',[['original','Original'],['true','Cooperativo'],['false','Competitivo']]);const scope=select('Escopo',[['play','Partida'],['count','Jogo com esta quantidade de jogadores'],['game','Todo o jogo']]);const reason=document.createElement('textarea');reason.placeholder='Justificativa obrigatória';panel.append(reason);action('Salvar revisão',()=>{if(!reason.value.trim())throw Error('Informe a justificativa');if(scope.value!=='play'){if(mode.value==='original'||result.value!=='original'||status.value!=='corrected')throw Error('Regras coletivas corrigem somente modalidade');const count=store.plays.filter(x=>x.bggId===p.bggId&&(scope.value==='game'||x.playerCount===p.playerCount)).length;if(!p.bggId||!confirm(`Aplicar regra a ${count} partidas e futuras partidas equivalentes?`))return;saveRule({gameId:p.bggId,playerCount:scope.value==='count'?p.playerCount:null,cooperative:mode.value==='true',reason:reason.value});}else{if(status.value==='validated'&&!p.results.valid&&result.value==='original')throw Error('Confirme o resultado antes de validar');if(['ignored','invalidated'].includes(status.value)&&(result.value!=='original'||mode.value!=='original'))throw Error('Ignorar ou invalidar não altera resultados');saveReview(p.raw,{status:status.value,result:result.value,cooperative:mode.value==='original'?null:mode.value==='true',issue:issue.issue,reason:reason.value});}refresh();},panel);action('Desfazer revisão',()=>{undoReview(p.raw);refresh();},panel);d.append(panel);},d);}body.append(d);}if(!visible.length)notice('Nenhuma ocorrência para os filtros selecionados.',body);
 }
 exportBtn.onclick=()=>{const cols=[['Jogo','game'],...columns];const quote=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';const csv=[cols.map(c=>quote(c[0])).join(';'),...visible.map(r=>cols.map(c=>quote(r[c[1]])).join(';'))].join('\r\n');const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='game-time-auditoria.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};draw();
}
