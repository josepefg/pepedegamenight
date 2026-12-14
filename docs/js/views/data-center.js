import {registry,validateAwards,saveAwards,defaults} from '../award-registry.js?v=40.1';
import {makeZip} from '../zip-export.js?v=40.1';
import {store,metadataCoverage} from '../data.js?v=40.1';
import {reviews,validate as validateReviews,importReviews} from '../reviews.js?v=40.1';
import {couples,validateCouples,saveCouples} from '../couples.js?v=40.1';
import {eligibility,validateEligibility,saveEligibility} from '../eligibility.js?v=40.1';
import {seasons,validateSeasons,saveSeasons} from '../seasons.js?v=40.1';
import {simpleTable,notice} from '../ui.js?v=40.1';
const sources=()=>[
 ['reviews.json','Revisões',reviews,validateReviews,importReviews,'game-time-reviews-v1'],
 ['couples.json','Casais e solo',couples,validateCouples,saveCouples,'game-time-couples-v1'],
 ['player_eligibility.json','Elegibilidade',eligibility,validateEligibility,saveEligibility,'game-time-player-eligibility-v1'],
 ['awards.json','Premiações',registry,validateAwards,saveAwards,'game-time-awards-v1'],
 ['seasons.json','Temporadas',seasons,validateSeasons,saveSeasons,'game-time-seasons-v1']];
const canonical=x=>JSON.stringify(x, null, 0); // comparison below sorts object keys
function stable(x){return Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;}
const equal=(a,b)=>canonical(stable(a))===canonical(stable(b));
function downloadBlob(name,blob){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function download(name,data){downloadBlob(name,new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));}
export function gameCoverage(games,bgg,now=Date.now()){
 return games.map(g=>{const id=String(g.bggId??'').trim();const valid=/^[1-9]\d*$/.test(id);const m=valid?bgg[id]:null;const present=!!m&&typeof m==='object'&&!Array.isArray(m)&&Object.keys(m).length>0;const raw=present?(m.updated_at??m.fetched_at??m.last_updated??m.updatedAt??m.fetchedAt??m.lastUpdated??m.updated):null;const t=typeof raw==='string'?Date.parse(raw):NaN;return {game:g.name,id:valid?id:'—',date:Number.isFinite(t)?new Date(t).toISOString().slice(0,10):'—',status:!valid?'Sem BGG ID':!present?'Sem metadados':!Number.isFinite(t)?'Data desconhecida':t>now?'Data futura':now-t>30*86400000?'Desatualizado':'Atualizado',covered:present};});
}
export function renderDataCenter(){
 const root=document.getElementById('viewContent');document.getElementById('status').textContent='Central de dados • base completa, sem filtros gerais';
 const node=(tag,text,parent=root)=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n;};
 const button=(text,fn,parent=root)=>{const b=node('button',text,parent);b.type='button';b.onclick=async()=>{try{await fn();}catch(e){alert(e.message);}};return b;};
 const table=(parent,cols,rows)=>parent.append(simpleTable(cols.map(([title,key])=>({title,data:key})),rows));
 notice('Os cadastros locais têm prioridade sobre o GitHub. Exportar não publica automaticamente. O BGG é atualizado pelo workflow, não por esta tela.',root);
 const bg=node('section','');bg.className='panel';node('h3','BGStats e BoardGameGeek',bg);
 const games=gameCoverage(store.games,store.bgg);const covered=games.filter(g=>g.covered).length;const dates=games.map(g=>g.date).filter(d=>d!=='—').sort();const pc=metadataCoverage();
 node('p',`${store.raw.plays.length} registros BGStats • ${store.plays.length} partidas consideradas • ${store.games.length} jogos • ${store.players.length} jogadores`,bg);
 node('p',`BGG: ${store.metadataState==='loaded'?'Base carregada':store.metadataState==='error'?'Erro de leitura':'Base ausente ou vazia'} | ${covered}/${games.length} jogos com metadados (${games.length?(100*covered/games.length).toFixed(1):'0'}%) | ${pc.covered}/${pc.total} partidas cobertas`,bg);
 node('p','Última data identificada nos registros: '+(dates.at(-1)??'Não disponível')+' (não equivale à última execução do workflow).',bg);
 for(const status of ['Sem BGG ID','Sem metadados','Desatualizado','Data desconhecida','Data futura','Atualizado'])node('p',`${status}: ${games.filter(g=>g.status===status).length}`,bg);
 const link=node('a','Abrir GitHub Actions',bg);link.href='https://github.com/josepefg/pepedegamenight/actions';link.target='_blank';link.rel='noopener noreferrer';
 button('Recarregar dados do site',()=>location.reload(),bg);
 const filter=node('select','',bg);for(const v of ['Pendências','Todos','Sem BGG ID','Sem metadados','Desatualizado','Data desconhecida','Data futura','Atualizado']){const o=node('option',v,filter);o.value=v;}
 const list=node('div','',bg);const draw=()=>{list.replaceChildren();const rows=games.filter(g=>filter.value==='Todos'||(filter.value==='Pendências'?g.status!=='Atualizado':g.status===filter.value)).sort((a,b)=>String(a.game).localeCompare(String(b.game),'pt-BR'));table(list,[['Jogo','game'],['BGG ID','id'],['Última data','date'],['Situação','status']],rows);};filter.onchange=draw;draw();
 const panel=node('section','');panel.className='panel';node('h3','Cadastros administrativos',panel);const statusBox=node('div','',panel);
 async function compare(){statusBox.replaceChildren();node('p','Consultando arquivos publicados…',statusBox);const rows=await Promise.all(sources().map(async ([file,label,data,validate,,key])=>{let status;try{const local=localStorage.getItem(key);const r=await fetch(new URL('../../data/'+file,import.meta.url),{cache:'no-store'});if(r.status===404)status=local?'Local não publicado':'Arquivo não publicado';else if(!r.ok)status='HTTP '+r.status+' — comparação indisponível';else{const remote=validate(await r.json());status=equal(data,remote)?'Igual ao publicado':local?'Divergência local — verificar antes de publicar':'Versão carregada diverge — recarregar';}}catch(e){status='Comparação indisponível: '+e.message;}return {file,label,status};}));statusBox.replaceChildren();table(statusBox,[['Cadastro','label'],['Arquivo','file'],['Situação','status']],rows);}
 button('Verificar publicação',compare,panel);for(const [file,label] of sources())button('Exportar '+label,()=>download(file,sources().find(s=>s[0]===file)[2]),panel);
 button('Exportar tudo para o GitHub (ZIP)',()=>downloadBlob('game-time-cadastros.zip',makeZip(Object.fromEntries(sources().map(([file,,data])=>['docs/data/'+file,JSON.stringify(data,null,2)+'\n'])))),panel);
 button('Backup completo dos cadastros',()=>download('game-time-backup.json',{version:1,createdAt:new Date().toISOString(),files:Object.fromEntries(sources().map(s=>[s[0],s[2]]))}),panel);
 const input=node('input','',panel);input.type='file';input.accept='.json,application/json';input.hidden=true;
 button('Restaurar backup',()=>input.click(),panel);input.onchange=async()=>{try{if(!input.files[0])return;const backup=JSON.parse(await input.files[0].text());if(backup.version!==1||!backup.files)throw Error('Backup inválido.');const specs=sources();const next=specs.map(([file,,,validate])=>validate(file==='awards.json'&&!Object.hasOwn(backup.files,file)?defaults():backup.files[file]));if(next.at(-1).seasons.some(s=>s.status!=='frozen'&&s.awardIds.some(id=>!next[3].awards.some(a=>a.id===id))))throw Error('Backup contém temporadas com prêmios ausentes.');if(!confirm('Substituir os cinco cadastros locais? Backups antigos restauram os 16 prêmios padrão. Exporte um backup antes de continuar.'))return;const previous=specs.map(s=>localStorage.getItem(s[5]));try{specs.forEach((s,i)=>s[4](next[i]));}catch(e){specs.forEach((s,i)=>{if(previous[i]===null)localStorage.removeItem(s[5]);else localStorage.setItem(s[5],previous[i]);});alert('Falha na restauração. Recarregando a versão anterior: '+e.message);location.reload();return;}location.reload();}catch(e){alert(e.message);}finally{input.value='';}};
 node('p','O backup inclui somente os cinco cadastros administrativos. Não inclui BGStats, metadados BGG ou credenciais. Para publicar, use Exportar tudo para o GitHub (ZIP), extraia e envie os cinco JSONs para docs/data/; ou exporte individualmente.',panel);compare();
}
