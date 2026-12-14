import { audit, coverageForAward } from '../quality.js';
import { store, playerName } from '../data.js';
import { AWARDS } from '../awards-config.js';
import { awardRanking } from '../awards-engine.js';
import { notice, simpleTable, renderTable, textColumn, numberColumn } from '../ui.js';
import { el, pct } from '../utils.js';
function renderAwards(ctx,category){
 notice('Premiações calculadas sobre as partidas filtradas, incluindo todos os participantes dessas partidas. Empates compartilham posição.');
 for(const a of AWARDS.filter(x=>x.category===category)){
  const rows=awardRanking(a,ctx.filteredPlays,ctx.filters.minPlays);
  const card=document.createElement('section');card.className='award-card';
  const title=document.createElement('h3');title.textContent=`${a.icon} ${a.name}`;card.append(title);
  const desc=document.createElement('p');desc.textContent=`Indicador: ${a.metric} | Escopo: ${a.scope} | Mínimo: ${a.minPlays}`;card.append(desc);
  const fmt=v=>['winrate','loserate'].includes(a.metric)?pct(v):Number(v.toFixed(2)).toLocaleString('pt-BR');
  const winner=document.createElement('strong');winner.textContent=rows.length?rows.filter(r=>r.rank===1).map(r=>`${r.player}${r.context?' — '+r.context:''} (${fmt(r.value)})`).join(' / '):'Sem concorrentes elegíveis';card.append(winner);
  for(const r of rows.filter(r=>r.rank===1)){const c=coverageForAward(a,ctx.filteredPlays,r.playerId,r.gameId);const line=document.createElement('p');line.textContent=`${r.player}: cobertura ${c.valid}/${c.total} (${c.total?pct(c.valid/c.total):'—'}); ${c.total-c.valid} fora do cálculo de cobertura.`;card.append(line);}
  if(rows.length){const details=document.createElement('details');const summary=document.createElement('summary');summary.textContent='Ranking completo';details.append(summary,simpleTable([{title:'Posição',data:'rank'},{title:'Jogador',data:'player'},{title:'Contexto',data:'context'},{title:'Valor',data:'value',format:fmt}],rows));card.append(details);}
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
 const body=document.createElement('div');root.append(body);let visible=[];
 const columns=[['Data','date'],['Local','location'],['ID','id'],['Status','severity'],['Ocorrência','issue'],['Jogadores / resultado / pontos / posição / equipe','players'],['Sugestão','fix']];
 const flatten=r=>({game:r.play.gameName,date:r.play.dateTime,location:r.play.locationName,id:r.play.id,severity:r.severity,issue:r.issue,fix:r.fix,players:r.play.participants.map(p=>`${playerName(p.id)}: ${p.result}; ${p.score??'—'}; ${p.rank??'—'}; ${p.team||'—'}`).join(' | ')});
 function draw(){body.replaceChildren();const plays=all?store.plays:ctx.auditPlays;const issues=audit(plays);visible=issues.filter(r=>selected.has(r.type)&&severities.has(r.severity)).map(flatten);
 const errors=new Set(issues.filter(r=>r.severity==='Erro').map(r=>r.play.id));const warnings=new Set(issues.filter(r=>r.severity==='Alerta').map(r=>r.play.id));
 notice(`${plays.length} partidas analisadas | ${errors.size} com erro | ${warnings.size} com alerta | ${plays.length?pct(plays.filter(p=>p.results.valid).length/plays.length):'—'} com resultado aceito (inclui derrotas presumidas) | ${visible.length} ocorrências exibidas`,body);
 const priority={Erro:0,Alerta:1,'Exceção':2};visible.sort((a,b)=>priority[a.severity]-priority[b.severity]||String(a.date).localeCompare(String(b.date)));
 const groups=new Map();for(const r of visible){if(!groups.has(r.game))groups.set(r.game,[]);groups.get(r.game).push(r);}
 for(const [game,rows] of [...groups].sort((a,b)=>priority[a[1][0].severity]-priority[b[1][0].severity]||b[1].filter(r=>r.severity==='Erro').length-a[1].filter(r=>r.severity==='Erro').length||a[0].localeCompare(b[0]))){const d=document.createElement('details');d.className='panel';const s=document.createElement('summary');s.textContent=`${game} — ${rows.filter(r=>r.severity==='Erro').length} erros | ${rows.filter(r=>r.severity==='Alerta').length} alertas | ${rows.filter(r=>r.severity==='Exceção').length} exceções`;d.append(s,simpleTable(columns.map(([title,data])=>({title,data})),rows));body.append(d);}if(!visible.length)notice('Nenhuma ocorrência para os filtros selecionados.',body);
 }
 exportBtn.onclick=()=>{const cols=[['Jogo','game'],...columns];const quote=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';const csv=[cols.map(c=>quote(c[0])).join(';'),...visible.map(r=>cols.map(c=>quote(r[c[1]])).join(';'))].join('\r\n');const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='game-time-auditoria.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};draw();
}
