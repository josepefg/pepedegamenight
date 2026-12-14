export function podium(rows){return [1,2,3].map(rank=>({rank,rows:rows.filter(r=>r.rank===rank)})).filter(p=>p.rows.length);}
export function move(items,index,delta){const next=[...items],to=index+delta;if(index>=0&&index<next.length&&to>=0&&to<next.length)[next[index],next[to]]=[next[to],next[index]];return next;}
export function formatValue(metric,value){return ['winrate','loserate'].includes(metric)?(value*100).toLocaleString('pt-BR',{maximumFractionDigits:2})+'%':value.toLocaleString('pt-BR',{maximumFractionDigits:2});}
