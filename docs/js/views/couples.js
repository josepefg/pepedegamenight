import { couples, coupleWarning, saveCouple, saveCouples, resetLocalCouples } from '../couples.js?v=40.6';
import { store, playerName } from '../data.js?v=40.6';
import { notice } from '../ui.js?v=40.6';
import { el } from '../utils.js?v=40.6';
export function renderCouples(){
 const root=el('viewContent');let editing=null;
 const node=(tag,text,parent)=>{const n=document.createElement(tag);if(text)n.textContent=text;parent?.append(n);return n;};
 const button=(text,fn,parent)=>{const b=node('button',text,parent);b.type='button';b.onclick=async()=>{try{await fn();}catch(e){alert(e.message);}};return b;};
 function draw(){root.replaceChildren();notice('Cadastro explícito, independente dos filtros de partidas. Alterações locais têm prioridade sobre o JSON compartilhado.',root);if(coupleWarning)notice(coupleWarning,root);
 const toolbar=node('div','',root);toolbar.className='panel';button('Novo cadastro',()=>{editing={id:crypto.randomUUID(),name:'',type:'couple',playerIds:[],active:true};draw();},toolbar);
 button('Exportar couples.json',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(couples,null,2)],{type:'application/json'}));const a=node('a','');a.href=url;a.download='couples.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},toolbar);
 const file=node('input','',toolbar);file.type='file';file.accept='.json,application/json';file.hidden=true;button('Importar JSON',()=>file.click(),toolbar);file.onchange=async()=>{try{if(file.files[0]&&confirm('Substituir todos os cadastros locais?')){saveCouples(JSON.parse(await file.files[0].text()));editing=null;draw();}}catch(e){alert(e.message);}};
 button('Recarregar cadastro do GitHub',async()=>{if(confirm('Descartar alterações locais e recarregar cadastro compartilhado?')){await resetLocalCouples();editing=null;draw();}},toolbar);
 if(editing){const panel=node('section','',root);panel.className='panel';node('h3','Editar cadastro',panel);const field=(label,tag)=>{const l=node('label',label,panel);return node(tag,'',l);};const name=field('Nome de exibição','input');name.value=editing.name;const type=field('Tipo','select');for(const [v,t] of [['couple','Casal'],['solo','Solo']]){const o=node('option',t,type);o.value=v;}type.value=editing.type;
 const occupied=new Set(couples.couples.filter(c=>c.active&&c.id!==editing.id).flatMap(c=>c.playerIds));
 const selectPlayer=(label,id)=>{const s=field(label,'select');const empty=node('option','Selecione',s);empty.value='';for(const [pid,p] of [...store.playersById].sort((a,b)=>playerName(a[0]).localeCompare(playerName(b[0])))){const o=node('option',playerName(pid)+(occupied.has(pid)?' (já cadastrado)':''),s);o.value=pid;o.disabled=occupied.has(pid)&&pid!==id;}if(id&&!store.playersById.has(id)){const o=node('option','ID ausente: '+id,s);o.value=id;}s.value=id||'';return s;};
 const p1=selectPlayer('Jogador 1',editing.playerIds[0]),p2=selectPlayer('Jogador 2',editing.playerIds[1]);const sync=()=>{p2.parentElement.hidden=type.value==='solo';};type.onchange=sync;sync();const active=field('Ativo','input');active.type='checkbox';active.checked=editing.active;
 button('Salvar',()=>{saveCouple({id:editing.id,name:name.value.trim(),type:type.value,playerIds:type.value==='solo'?[p1.value]:[p1.value,p2.value],active:active.checked});editing=null;draw();},panel);button('Cancelar',()=>{editing=null;draw();},panel);}
 const active=couples.couples.filter(c=>c.active);notice(`${active.filter(c=>c.type==='couple').length} casais ativos | ${active.filter(c=>c.type==='solo').length} solos ativos | ${couples.couples.length-active.length} inativos`,root);
 for(const c of couples.couples){const panel=node('section','',root);panel.className='panel';node('strong',c.name,panel);node('p',`${c.type==='solo'?'Solo':'Casal'} | ${c.active?'Ativo':'Inativo'} | ${c.playerIds.map(id=>store.playersById.has(id)?playerName(id):'ID ausente: '+id).join(' / ')}`,panel);button('Editar',()=>{editing=structuredClone(c);draw();},panel);button(c.active?'Inativar':'Reativar',()=>{saveCouple({...c,active:!c.active});draw();},panel);}
 }draw();
}
