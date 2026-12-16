import { login, logout, sessionExpiry } from './auth.js?v=40.3';
const el=id=>document.getElementById(id);
const end=()=>{logout();location.reload();};
let started=false;
async function openAdmin(){
 if(started||!sessionExpiry())return;
 started=true;el('loginPanel').hidden=true;el('adminPanel').hidden=false;
 setTimeout(end,Math.max(0,sessionExpiry()-Date.now()));
 try{
  const [{startApp},{renderFame,renderShame,renderQuality}]=await Promise.all([import('../js/app.js?v=40.3'),import('../js/views/awards.js?v=40.3')]);
  if(!sessionExpiry()){end();return;}
  const [{loadCouples},{renderCouples}]=await Promise.all([import('../js/couples.js?v=40.3'),import('../js/views/couples.js?v=40.3')]);
  const [{loadEligibility},{renderPlayerRegistry}]=await Promise.all([import('../js/eligibility.js?v=40.3'),import('../js/views/players-registry.js?v=40.3')]);
  await Promise.all([loadCouples(),loadEligibility()]);
  const [{loadSeasons},{renderSeasons}]=await Promise.all([import('../js/seasons.js?v=40.3'),import('../js/views/seasons.js?v=40.3')]);
  const {loadAwards}=await import('../js/award-registry.js?v=40.3');
  await loadAwards();
  await loadSeasons();
  const {renderAwardRegistry}=await import('../js/views/award-registry.js?v=40.3');
  const {renderDataCenter}=await import('../js/views/data-center.js?v=40.3');
  await startApp({adminViews:{fama:renderFame,vergonha:renderShame,qualidade:renderQuality,casais:renderCouples,elegibilidade:renderPlayerRegistry,temporadas:renderSeasons,dados:renderDataCenter,premios:renderAwardRegistry}});
 }catch(e){el('status').textContent='Erro ao iniciar administração: '+e.message;console.error(e);}
}
el('logoutButton').onclick=end;
el('loginForm').onsubmit=async e=>{e.preventDefault();el('loginButton').disabled=true;try{if(await login(el('username').value,el('password').value)){el('password').value='';await openAdmin();}else el('loginError').textContent='Usuário ou senha incorretos.';}catch(e){el('loginError').textContent='Não foi possível iniciar a sessão: '+e.message;}finally{el('loginButton').disabled=false;}};
for(const event of ['focus','pageshow','visibilitychange'])window.addEventListener(event,()=>{if(started&&!sessionExpiry())end();});
if(sessionExpiry())openAdmin();else el('loginPanel').hidden=false;
