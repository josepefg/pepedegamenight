import { store } from './data.js';
import { GAME_OVERRIDES } from './game-overrides.js';
import { asBoolean, sid } from './utils.js';
export function audit(plays, source=store){
 const counts=new Map(); for(const p of source.plays) counts.set(p.id,(counts.get(p.id)||0)+1);
 const rows=[];
 for(const p of plays){
 const g=source.gamesById.get(p.gameId), raw=p.raw.playerScores||[], n=p.playerCount,k=p.winnerIds.length;
 const add=(type,severity,issue,fix)=>rows.push({play:p,type,severity,issue,fix});
 if(!g) add('integrity','Erro','Jogo inexistente','Revisar gameRefId.');
 if(!p.id||counts.get(p.id)>1) add('integrity','Erro','ID ausente ou duplicado','Revisar registros duplicados.');
 if(raw.length!==n||p.playerIds.some(id=>!source.playersById.has(id))) add('integrity','Erro','Participante duplicado ou inexistente','Revisar participantes.');
 if(!p.results.valid) add('result','Erro','Resultado indeterminado','Conferir vencedores no BGStats.');
 if(p.results.presumedLoss) add('result','Alerta','Derrota cooperativa presumida','Confirmar derrota coletiva.');
 if(GAME_OVERRIDES[p.gameId] && asBoolean(g?.cooperative)!==p.cooperative) add('classification','Exceção','Classificação corrigida pelo site','Corrigir cadastro no BGStats se aplicável.');
 if(!p.cooperative&&k>1) add('multiple','Alerta','Múltiplos vencedores; fora do ajuste','Confirmar vitória compartilhada ou equipes.');
 if(p.results.teams){const teams=p.participants.map(x=>x.team);add('teams',teams.some(t=>!t)||new Set(teams).size<2?'Alerta':'Exceção','Partida em equipes; fora do ajuste','Conferir composição das equipes.');}
 if(!p.cooperative&&!p.results.teams&&p.participants.some(x=>x.rank>0&&((x.winner&&x.rank!==1)||(!x.winner&&x.rank===1)))) add('score','Alerta','Classificação diverge do vencedor','Conferir classificação e desempate.');
 if(g&&!asBoolean(g.noPoints)&&p.participants.some(x=>x.score==null)) add('score','Alerta','Pontuação ausente ou não numérica','Conferir se o jogo utiliza pontos.');
 if(p.duration==null) add('duration','Alerta','Duração ausente','Conferir duração.');
 else if(p.duration>720||(g?.maxPlayTime>0&&p.duration>3*g.maxPlayTime)) add('duration','Alerta','Duração atípica','Conferir duração; partidas longas podem ser legítimas.');
 if(!p.hasMetadata) add('bgg','Alerta','Metadados BGG ausentes','Atualizar integração BGG.');
 }
 return rows;
}
export function coverageForAward(a,plays,id,gameId){
 const subset=plays.filter(p=>p.playerIds.includes(id)&&(a.scope==='all'||(p.playerCount>=2&&(a.scope==='cooperative'?p.cooperative:!p.cooperative)))&&(!gameId||p.gameId===gameId));
 const valid=subset.filter(p=>a.scope==='adjusted'?p.results.probability!=null:a.scope==='opponent'?p.results.valid&&!p.results.teams:a.metric==='averageWeight'?p.weight!=null:a.metric==='totalHours'?p.duration!=null:a.metric==='uniqueGames'?true:p.results.valid);
 return {total:subset.length,valid:valid.length};
}
