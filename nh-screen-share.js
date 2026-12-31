/* Screen video has its own peer connection; voice/camera and call signaling are unchanged.
   Only an explicit user gesture can start capture. Sessions expire and are call-scoped. */
(()=>{
'use strict';
const el=id=>document.getElementById(id),dialog=el('voz-tela'),button=el('voz-compartilhar-tela'),
  remoteVideo=el('voz-screen-video'),remoteView=el('voz-screen-view'),hint=el('voz-screen-state'),
  nativeLink=el('voz-screen-abrir-app'),nativeNote=el('voz-screen-app-note');
if(!dialog||!button||!remoteVideo||!hint||!nativeLink)return;
let own=null,receiving=null,call=null,busy=false,polling=false,lastPoll=0,epoch=0,ignored=new Set(),stopped=new Set(),timer=null;
const peerConfig=()=>({iceServers:window.NH_ICE_SERVERS||[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}]});
const currentCall=()=>typeof vozChamada!=='undefined'&&vozChamada?.status==='ativa'&&vozAceita&&vozPc?.connectionState==='connected'&&!dialog.hidden?vozChamada.id:null;
const userId=()=>typeof usuario!=='undefined'?usuario?.id:null;
const supportsWeb=()=>typeof navigator.mediaDevices?.getDisplayMedia==='function';
const isAndroid=()=>/Android/i.test(navigator.userAgent);
function status(message){
 hint.textContent=message||'';hint.hidden=!message;
 clearTimeout(timer);
 if(message&&!own&&!receiving)timer=setTimeout(()=>{if(!own&&!receiving){hint.hidden=true;hint.textContent=''}},7500);
}
function render(){
 const connected=!!currentCall();
 button.hidden=!connected;button.disabled=!!busy;
 button.setAttribute('aria-pressed',String(!!own));
 button.title=own?'Parar compartilhamento de tela':'Compartilhar tela';
 button.setAttribute('aria-label',button.title);const label=button.querySelector('.nh-screen-button-label');if(label)label.textContent=own?'Parar':'Tela';
 dialog.classList.toggle('nh-screen-sending',!!own);
 dialog.classList.toggle('nh-screen-receiving',!!receiving?.shown);
 nativeNote.hidden=!(own?.source==='android'&&own.link&&!own.claimed);
 if(nativeNote.hidden)nativeLink.removeAttribute('href');
 else nativeLink.href=own.link;
 if(own&&receiving?.shown)status('Você e seu amor estão compartilhando a tela.');
 else if(own){status(own.source==='android'&&!own.claimed?'Abra o app para autorizar a captura.':own.connected?(own.source==='android'?'Compartilhamento ativado no Android.':'Sua tela está sendo compartilhada.'):'Preparando compartilhamento de tela…')}
 else if(receiving?.shown)status('Seu amor está compartilhando a tela.');
 else if(receiving)status('Conectando à tela do seu amor…');
 else if(!connected)status('');
}
async function rpc(action,callId,id=null,data=null){
 const {data:result,error}=await db.rpc('nh_screen_web',{p_action:action,p_call:callId,p_share:id,p_data:data});
 if(error)throw new Error(error.message||'Não foi possível conectar o compartilhamento.');return result;
}
function closePeer(pc){try{pc?.close()}catch{}}
function stopTracks(stream){for(const track of stream?.getTracks()||[])try{track.stop()}catch{}}
function clearRemote(){
 const r=receiving;receiving=null;closePeer(r?.pc);remoteVideo.srcObject=null;remoteView.hidden=true;
 dialog.classList.remove('nh-screen-receiving');
}
function clearOwn(message,notify=true){
 const prior=own;own=null;++epoch;busy=false;if(prior?.id)stopped.add(prior.id);
 stopTracks(prior?.stream);closePeer(prior?.pc);
 if(notify&&prior?.id&&prior.call)rpc('stop',prior.call,prior.id).catch(()=>{});
 render();if(message)status(message);else if(!receiving)status('');
}
function reset(){const prior=call;call=null;clearOwn('',!!prior);clearRemote();ignored.clear();stopped.clear();busy=false;render();status('')}
window.addEventListener('nh-call-cleared',reset);
window.addEventListener('pagehide',()=>{if(own?.source==='web')clearOwn('',true);clearRemote()});
function completeIce(pc){
 return new Promise(resolve=>{
  if(pc.iceGatheringState==='complete'){resolve();return}
  let timer;const done=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',changed);resolve()};
  const changed=()=>{if(pc.iceGatheringState==='complete'||pc.signalingState==='closed')done()};
  pc.addEventListener('icegatheringstatechange',changed);timer=setTimeout(done,6500);
 });
}
function randomHex(bytes){return Array.from(crypto.getRandomValues(new Uint8Array(bytes)),v=>v.toString(16).padStart(2,'0')).join('')}
async function sha256(value){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),v=>v.toString(16).padStart(2,'0')).join('')}
const valid=(s,token)=>own===s&&epoch===token&&currentCall()===s.call;
async function start(){
 if(busy||own||!currentCall())return;
 if(!supportsWeb()&&!isAndroid()){status('Este navegador não permite compartilhar a tela. Use um navegador compatível no computador.');return}
 const id=currentCall(),source=supportsWeb()?'web':'android',s={id:crypto.randomUUID(),call:id,source,stream:null,pc:null,created:false,createdAt:Date.now(),claimed:false,connected:false};
 own=s;busy=true;const token=++epoch;render();
 try{
  if(source==='web'){
   // getDisplayMedia must run directly from the button click, before any await.
   s.stream=await navigator.mediaDevices.getDisplayMedia({video:{width:{ideal:1280},height:{ideal:720},frameRate:{ideal:15,max:30}},audio:false});
   if(!valid(s,token)){stopTracks(s.stream);return}
   const track=s.stream.getVideoTracks()[0];if(!track)throw new Error('Nenhuma tela foi selecionada.');
   track.contentHint='detail';
   track.addEventListener('ended',()=>{if(own===s)clearOwn('Compartilhamento encerrado.')},{once:true});
   await rpc('create',id,s.id,{source:'web'});s.created=true;
   if(!valid(s,token)){await rpc('stop',id,s.id).catch(()=>{});stopTracks(s.stream);return}
   const pc=s.pc=new RTCPeerConnection(peerConfig());pc.addTrack(track,s.stream);
   pc.onconnectionstatechange=()=>{if(own!==s)return;if(pc.connectionState==='connected'){s.connected=true;render()}else if(pc.connectionState==='failed')clearOwn('Não foi possível enviar a tela nesta rede.')};
   await pc.setLocalDescription(await pc.createOffer());await completeIce(pc);
   if(!valid(s,token))return;
   await rpc('offer',id,s.id,pc.localDescription.toJSON());
  }else{
   const secret=randomHex(32),hash=await sha256(secret);
   if(!valid(s,token))return;
   await rpc('create',id,s.id,{source:'android',token_hash:hash});s.created=true;
   if(!valid(s,token)){await rpc('stop',id,s.id).catch(()=>{});return}
   // The short-lived token is for this screen session only, never the login token.
   const fallback=encodeURIComponent('https://github.com/player22-code/nosso-namoro/releases/tag/android-v1.1.0');
   s.link='intent://share/'+s.id+'/'+secret+'#Intent;scheme=nhscreen;package=com.player22code.nossahistoria;S.browser_fallback_url='+fallback+';end';
  }
 }catch(error){
  if(own===s)clearOwn(error.name==='NotAllowedError'||error.name==='AbortError'?'Compartilhamento cancelado.':'Não foi possível compartilhar a tela. Tente novamente.');
  else stopTracks(s.stream);
 }finally{
  if(own===s){busy=false;render();void poll()}
 }
}
async function receive(row,callId){
 if(ignored.has(row.id)||receiving||!row.offer)return;
 const r={id:row.id,pc:new RTCPeerConnection(peerConfig()),shown:false,started:Date.now()};receiving=r;render();
 const active=()=>receiving===r&&currentCall()===callId;
 const pc=r.pc;
 pc.ontrack=e=>{
  if(!active()||e.track.kind!=='video')return;
  remoteVideo.srcObject=e.streams[0]||new MediaStream([e.track]);
  const show=()=>{if(!active())return;r.shown=true;remoteView.hidden=false;render();remoteVideo.play().catch(()=>{})};
  e.track.addEventListener('unmute',show,{once:true});remoteVideo.addEventListener('loadeddata',show,{once:true});
  if(!e.track.muted)show();
 };
 pc.onconnectionstatechange=()=>{if(active()&&pc.connectionState==='failed'){ignored.add(r.id);clearRemote();render();status('Não foi possível receber a tela nesta rede. Peça para compartilhar novamente.')}};
 try{
  // An existing answer belongs to a previous tab/connection; do not overwrite it.
  if(row.answer)throw new Error('Compartilhamento já respondeu');
  await pc.setRemoteDescription(row.offer);
  if(!active())return;
  await pc.setLocalDescription(await pc.createAnswer());await completeIce(pc);
  if(!active())return;
  await rpc('answer',callId,row.id,pc.localDescription.toJSON());
 }catch{
  if(active()){ignored.add(r.id);clearRemote();render();status('A tela não pôde ser recebida. Peça para compartilhar novamente.')}
 }
}
async function poll(){
 const id=currentCall();if(!id){if(call)reset();else render();return}
 if(call!==id){if(call)reset();call=id;ignored.clear()}
 if(polling||Date.now()-lastPoll<1100)return;
 lastPoll=Date.now();polling=true;render();
 try{
  const rows=await rpc('list',id);if(currentCall()!==id||call!==id||!Array.isArray(rows))return;
  if(!own){const resumed=rows.find(r=>r.owner_id===userId()&&r.source==='android'&&r.claimed&&!stopped.has(r.id));if(resumed){own={id:resumed.id,call:id,source:'android',created:true,claimed:true,createdAt:Date.now(),connected:!!resumed.answer};render()}}
  const mine=own,ownRow=rows.find(r=>r.owner_id===userId()&&r.id===mine?.id);
  if(mine?.created){
   if(!ownRow&&Date.now()-mine.createdAt>4000){clearOwn('Compartilhamento encerrado.',false)}
   else if(ownRow&&own===mine){
    if(mine.source==='android'){mine.claimed=ownRow.claimed;mine.connected=!!ownRow.answer;render()}
    else{
     if(!mine.renewedAt||Date.now()-mine.renewedAt>15000){mine.renewedAt=Date.now();await rpc('renew',id,mine.id).catch(()=>{});}
     if(ownRow.answer&&mine.pc?.signalingState==='have-local-offer'){
      try{await mine.pc.setRemoteDescription(ownRow.answer)}catch{if(own===mine)clearOwn('Não foi possível concluir o compartilhamento.')}
     }
     if(own===mine&&Date.now()-mine.createdAt>45000&&!mine.connected)clearOwn('A outra pessoa não recebeu a tela. Tente novamente.');
    }
   }
  }
  if(currentCall()!==id)return;
  const partner=rows.find(r=>r.owner_id!==userId()&&r.offer);
  if(receiving&&receiving.id!==partner?.id){clearRemote();render();if(!own)status('O compartilhamento foi encerrado.')}
  if(partner&&!receiving&&!ignored.has(partner.id))void receive(partner,id);
  if(receiving&&!receiving.shown&&Date.now()-receiving.started>50000){ignored.add(receiving.id);clearRemote();render();status('A tela não conectou. Peça para compartilhar novamente.')}
 }catch{
  // Never impact the actual call if the optional feature is temporarily unavailable.
 }finally{polling=false}
}
button.addEventListener('click',()=>{if(own)clearOwn('Compartilhamento encerrado.');else void start()});
el('voz-screen-full')?.addEventListener('click',()=>{const full=dialog.classList.contains('nh-fullscreen')||document.fullscreenElement===dialog;if(!full)el('voz-tela-cheia')?.click()});
setInterval(poll,1400);render();
})();
