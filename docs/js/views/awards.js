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
  if(rows.length){const details=document.createElement('details');const summary=document.createElement('summary');summary.textContent='Ranking completo';details.append(summary,simpleTable([{title:'Posição',data:'rank'},{title:'Jogador',data:'player'},{title:'Contexto',data:'context'},{title:'Valor',data:'value',format:fmt}],rows));card.append(details);}
  el('viewContent').append(card);
 }
}
export const renderFame=ctx=>renderAwards(ctx,'fame');
export const renderShame=ctx=>renderAwards(ctx,'shame');
export function renderQuality(ctx){
 const rows=ctx.filteredPlays.flatMap(p=>{const issues=[];if(!p.results.valid)issues.push('Resultado indeterminado');if(p.results.presumedLoss)issues.push('Derrota cooperativa presumida');if(!p.hasMetadata)issues.push('Sem BGG');if(p.duration==null)issues.push('Sem duração');if(p.results.teams)issues.push('Equipe: fora do ajuste');if(!p.cooperative&&p.winnerIds.length>1)issues.push('Vitória compartilhada: fora do ajuste');return issues.map(issue=>({date:p.dateTime,game:p.gameName,issue}));});
 renderTable({rows,columns:[textColumn('Data','date'),textColumn('Jogo','game'),textColumn('Ocorrência','issue')],order:[[0,'desc']]});
}
