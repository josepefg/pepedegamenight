import { eligibility, eligibilityWarning, isEligible, setEligible, saveEligibility, resetEligibility } from '../eligibility.js?v=40.2';
import { store, playerName } from '../data.js?v=40.2';
import { couples } from '../couples.js?v=40.2';
import { notice } from '../ui.js?v=40.2';
import { el } from '../utils.js?v=40.2';
export function renderPlayerRegistry(){
 const root=el('viewContent');let query='',mode='all';
 const node=(tag,text,parent)=>{const n=document.createElement(tag);n.textContent=text;parent?.append(n);return n;};
 const button=(text,fn,parent)=>{const b=node('button',text,parent);b.type='button';b.onclick=async()=>{try{await fn();}catch(e){alert(e.message);}};return b;};
 notice('Todos os jogadores são elegíveis por padrão. A inativação afeta somente as premiações, nunca as estatísticas ou os adversários.',root);
 const warning=node('p','',root),toolbar=node('div','',root);toolbar.className='panel';
 button('Exportar player_eligibility.json',()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(eligibility,null,2)],{type:'application/json'}));const a=node('a','');a.href=u;a.download='player_eligibility.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);},toolbar);
 const file=node('input','',toolbar);file.type='file';file.accept='.json,application/json';file.hidden=true;
 button('Importar JSON',()=>file.click(),toolbar);file.onchange=async()=>{try{if(file.files[0]&&confirm('Substituir a elegibilidade local?')){saveEligibility(JSON.parse(await file.files[0].text()));draw();}}catch(e){alert(e.message);}finally{file.value='';}};
 button('Recarregar cadastro do GitHub',async()=>{if(confirm('Descartar alterações locais?')){await resetEligibility();draw();}},toolbar);
 const search=node('input','',toolbar);search.placeholder='Buscar jogador';search.setAttribute('aria-label','Buscar jogador');search.oninput=()=>{query=search.value;draw();};
 const select=node('select','',toolbar);select.setAttribute('aria-label','Filtrar elegibilidade');for(const [v,t] of [['all','Todos'],['active','Ativos'],['inactive','Inativos']]){const o=node('option',t,select);o.value=v;}select.onchange=()=>{mode=select.value;draw();};
 const body=node('div','',root);
 function draw(){warning.textContent=eligibilityWarning;body.replaceChildren();const ids=[...store.playersById.keys()].sort((a,b)=>playerName(a).localeCompare(playerName(b),'pt-BR'));const active=ids.filter(isEligible).length;notice(`${ids.length} jogadores | ${active} ativos | ${ids.length-active} inativos`,body);
 const table=node('table','',body);table.className='detail-table';const head=node('tr','',node('thead','',table));for(const t of ['Jogador','Elegibilidade','Casal / solo','Ação'])node('th',t,head);const tbody=node('tbody','',table);
 for(const id of ids){const name=playerName(id),ok=isEligible(id);if(!name.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'))||(mode==='active'&&!ok)||(mode==='inactive'&&ok))continue;const c=couples.couples.find(c=>c.active&&c.playerIds.includes(id));const row=node('tr','',tbody);node('td',name,row);node('td',ok?'Ativo':'Inativo',row);node('td',c?`${c.name}${c.playerIds.every(isEligible)?'':' (inelegível)'}`:'—',row);button(ok?'Inativar':'Ativar',()=>{setEligible(id,!ok);draw();},node('td','',row));}
 if(!tbody.children.length)notice('Nenhum jogador encontrado.',body);
 }
 draw();
}
