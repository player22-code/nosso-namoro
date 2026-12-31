/* Android/Chrome Web Push. No credentials are placed in notification data. */
(()=>{
'use strict';
const key='BHTbK1MR2oWRrUoj1D9dI6py_LkyjswQuduzCUprcLzRihKej92eakUt0om3ch8GzPhHW1koKXY_yclFC37iT_w',by=id=>document.getElementById(id),isAndroid=/Android/i.test(navigator.userAgent),app=new URLSearchParams(location.search).get('app')==='android';
if(!isAndroid&&!app&&!matchMedia('(display-mode: standalone)').matches)return;
const supported=()=>!!(navigator.serviceWorker&&window.PushManager&&window.Notification);
const menu=document.querySelector('#nh-clean-more .nh-clean-menu');let reg=null,pending=null,busy=false,hadUser=null,lastUser=null,route=null;
const ownerKey='nhPushOwner';
const decode=v=>Uint8Array.from(atob(v.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-v.length%4)%4)),c=>c.charCodeAt(0));
const known=()=>typeof usuario!=='undefined'?usuario?.id:null;
const alertText=t=>{window.nhQuality?.toast(t);if(!window.nhQuality)alert(t)};
const readOwner=()=>{try{return localStorage.getItem(ownerKey)}catch{return null}};
const writeOwner=v=>{try{v?localStorage.setItem(ownerKey,v):localStorage.removeItem(ownerKey)}catch{}};
async function registration(){if(!supported())throw Error('Use o Google Chrome atualizado para ativar as notificações.');return reg||(reg=await navigator.serviceWorker.register('./nh-push-sw.js',{scope:'./'}),reg=await navigator.serviceWorker.ready)}
async function forget(remote=true){if(!supported())return;const r=await registration(),sub=await r.pushManager.getSubscription();if(!sub){writeOwner(null);return}if(remote&&known()){await db.from('nh_push_devices').delete().eq('endpoint',sub.endpoint);}await sub.unsubscribe();writeOwner(null)}
async function sync(ask=false){
 if(busy||!known()||!supported())return;busy=true;
 try{
 const user=known();
 if(ask){const result=await Notification.requestPermission();if(result!=='granted')throw Error('Permita as notificações nas configurações do navegador ou Android.')}
 if(Notification.permission!=='granted')return;
 const r=await registration();
 let sub=await r.pushManager.getSubscription();
 if(sub&&readOwner()!==user){await sub.unsubscribe();sub=null}
 if(!sub){if(!ask)return;sub=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decode(key)})}
 const json=sub.toJSON();if(!json.keys)throw Error('O navegador não forneceu as chaves de notificação.');
 if(known()!==user){await sub.unsubscribe();return}
 const {error}=await db.from('nh_push_devices').upsert({endpoint:sub.endpoint,user_id:user,p256dh:json.keys.p256dh,auth_key:json.keys.auth},{onConflict:'endpoint'});
 if(error){if(ask)await sub.unsubscribe();throw error}
 writeOwner(user);if(ask)alertText('Avisos de mensagens e ligações ativados.');
 }catch(e){if(ask)alertText(e?.message||'Não foi possível ativar as notificações.')}finally{busy=false;updateButton()}
}
const button=document.createElement('button');button.type='button';button.id='nh-push-toggle';
function updateButton(){button.textContent=readOwner()===known()&&known()&&supported()&&Notification.permission==='granted'?'Desativar notificações':'Ativar notificações';button.disabled=busy;button.hidden=!known()}
button.onclick=async()=>{by('nh-clean-more').open=false;if(!supported()){alertText('Abra o aplicativo usando o Google Chrome atualizado.');return}if(readOwner()===known()&&Notification.permission==='granted'){try{await forget();alertText('Notificações desativadas.')}catch{alertText('Não foi possível desativar. Tente novamente.')}updateButton()}else await sync(true)};
menu?.append(button);
window.nhPush={beforeSignOut:async()=>{try{await forget()}catch{}},enable:()=>sync(true)};
function session(){const user=known();if(user===lastUser)return;lastUser=user;if(!user){if(hadUser)forget(false).catch(()=>{});hadUser=null;}else{hadUser=user;sync(false)}updateButton();openRoute()}
function validStory(s){return typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)}
function routeFromURL(){const p=new URLSearchParams(location.search);if(['message','call'].includes(p.get('nhpush')))route={kind:p.get('nhpush'),story:p.get('story')};}
let routing=false;
async function openRoute(){if(!route||routing||!known()||!validStory(route.story)||!Array.isArray(historias))return;if(!historias.some(h=>h.historia_id===route.story))return;routing=true;const r=route;route=null;try{if(historiaAtual?.historia_id!==r.story)await selecionarHistoria(r.story);if(r.kind==='call'){await vozLerChamada();if(vozChamada)vozTela(true);else alertText('Esta ligação já terminou.')}else{if(window.nhMobileUX?.active())window.nhMobileUX.openChat();else if(by('janela-chat').hidden)by('abrir-chat').click()}const u=new URL(location.href);u.searchParams.delete('nhpush');u.searchParams.delete('story');history.replaceState(null,'',u.href)}catch(e){alertText('Abra o chat para continuar.')}finally{routing=false}}
routeFromURL();
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.type==='NH_PUSH_OPEN'&&['message','call'].includes(e.data.kind)&&validStory(e.data.story)){route=e.data;openRoute()}});
window.addEventListener('nh-sessao',()=>setTimeout(session,0));window.addEventListener('nh-context',()=>setTimeout(openRoute,0));
const panel=by('historia-painel');if(panel)new MutationObserver(()=>{updateButton();openRoute()}).observe(panel,{attributes:true,attributeFilter:['hidden']});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){session();openRoute()}});
if(supported())registration().catch(()=>{});session();updateButton();
})();