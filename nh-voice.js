(()=>{
'use strict';
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
const shapes={
 delete:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 send:'M3 3l18 9-18 9 3-9zM6 12h14',
 pause:'M9 6v12m6-12v12',resume:'M7 4v16l13-8z',
 gallery:'M3 4h18v16H3zM4 17l6-6 4 4 3-3 4 4M16 8h.5',
 camera:'M3 7h5l2-3h4l2 3h5v13H3zM16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
 poll:'M4 20V9m7 11V4m7 16v-7',event:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M8 15h3'
};
function action(key,label,fn,caption){
 const b=node('button',null,'vn-'+key);b.type='button';b.setAttribute('aria-label',label);b.title=label;
 b.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+shapes[key]+'"/></svg>';
 if(caption)b.append(node('span',caption));b.onclick=fn;return b;
}
window.nhAttachments=(dialog,items)=>{
 const grid=node('div',null,'vn-grid');
 for(const [key,name,fn] of items)grid.append(action(key,name,()=>{dialog.close();fn()},name));
 dialog.classList.add('vn-sheet');dialog.addEventListener('close',()=>{if(!dialog.open||!dialog.contains(grid))dialog.classList.remove('vn-sheet')},{once:true});
 const close=node('button','Cancelar');close.type='button';close.onclick=()=>dialog.close();
 dialog.setAttribute('aria-label','Anexos');dialog.replaceChildren(grid,close);dialog.showModal();
};
window.nhVoice=({mic,panel,limit,activate,valid,clear,notify,send})=>{
 let session,hold,delay;
 mic.classList.add('vn-mic');mic.oncontextmenu=e=>e.preventDefault();
 // A compatibility click can hit a new control replacing the mic under the finger.
 mic.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
 function detach(){
  clearTimeout(delay);hold=null;
  window.removeEventListener('pointermove',move,true);window.removeEventListener('pointerup',up,true);window.removeEventListener('pointercancel',cancel,true);
 }
 function release(s){
  clearInterval(s.timer);s.stream?.getTracks().forEach(t=>t.stop());s.ctx?.close().catch(()=>{});s.ctx=null;
 }
 function unplay(s){
  if(s.player){s.player.pause();URL.revokeObjectURL(s.player.src);s.player.remove();s.player=null}
 }
 function reset(){
  detach();const s=session;if(!s)return;session=null;
  if(s.rec&&s.rec.state!=='inactive')try{s.rec.stop()}catch{}
  unplay(s);release(s);panel.replaceChildren();panel.classList.remove('vn-panel');clear();
  document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',hide);
 }
 function hide(){if(document.hidden&&session){if(!session.rec||hold)reset();else finish(session,false)}}
 function fail(s,msg){if(session===s){reset();notify(msg)}}
 function preview(s){
  unplay(s);const a=s.player=node('audio');a.controls=true;a.preload='metadata';a.setAttribute('aria-label','Ouvir gravação');
  a.src=URL.createObjectURL(s.blob||new Blob(s.parts,{type:s.rec.mimeType}));
  a.onerror=()=>{if(s.player===a&&!s.blob){unplay(s);const end=node('button','Finalizar para ouvir');end.type='button';end.onclick=()=>finish(s,false);s.wave.replaceChildren(end)}};
  s.wave.replaceChildren(a);
 }
 function controls(s){
  const del=action('delete','Excluir gravação',reset),submit=action('send','Enviar áudio',()=>finish(s,true));
  const row=node('div',null,'vn-actions');row.append(del);
  if(!s.blob){
   const paused=s.rec.state==='paused';
   row.append(action(paused?'resume':'pause',paused?'Continuar gravação':'Pausar gravação',()=>{
    try{
     if(paused){unplay(s);s.wave.replaceChildren(...s.bars);s.stream.getTracks().forEach(t=>t.enabled=true);s.rec.resume();s.start=performance.now()}
     else{s.ms=elapsed(s);s.rec.pause();s.stream.getTracks().forEach(t=>t.enabled=false);s.rec.requestData()}
     controls(s);
    }catch{finish(s,false)}
   },paused?'Continuar':'Pausar'));
  }else row.append(node('span','Ouça antes de enviar'));
  row.append(submit);panel.replaceChildren(s.top,row);
 }
 const elapsed=s=>s.ms+(s.rec.state==='recording'?performance.now()-s.start:0);
 async function deliver(s){
  if(!valid()){reset();return}
  unplay(s);panel.replaceChildren(node('span','Enviando áudio…'));
  try{await send(s.blob,Math.max(1,Math.min(limit,Math.round(s.ms))),s.id);if(session===s)reset()}
  catch{if(session===s){preview(s);controls(s);notify('Não foi possível confirmar o envio. Confira a conversa antes de tentar novamente.')}}
 }
 function finish(s,post){
  if(s.blob)return deliver(s);
  if(s.finishing)return;
  detach();s.finishing=true;s.post=post;s.ms=elapsed(s);unplay(s);
  panel.replaceChildren(node('span','Finalizando…'));if(s.rec.state!=='inactive')s.rec.stop();release(s);
 }
 function tick(s){
  if(session!==s||s.rec.state!=='recording')return;
  const ms=elapsed(s),sec=Math.floor(ms/1000);
  if(ms>=limit){finish(s,false);return}
  s.clock.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
  if(!s.analyser)return;
  s.analyser.getByteTimeDomainData(s.samples);
  let energy=0;for(const x of s.samples)energy+=(x-128)**2;
  const bar=s.bars.shift();s.bars.push(bar);bar.style.height=Math.min(32,3+Math.sqrt(energy/256)*2)+'px';s.wave.append(bar);
 }
 async function begin(){
  if(session||!mic.isConnected||!activate()){detach();return}
  const s=session={parts:[],ms:0,id:crypto.randomUUID()};
  document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',hide);
  panel.classList.add('vn-panel');panel.replaceChildren(node('span','Aguardando microfone…'),action('delete','Cancelar',reset));
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
   if(session!==s||!valid()||document.hidden){stream.getTracks().forEach(t=>t.stop());if(session===s)reset();return}
   s.stream=stream;
   const mimeType=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t));
   const r=s.rec=new MediaRecorder(stream,{audioBitsPerSecond:64000,...(mimeType?{mimeType}:{})});
   r.ondataavailable=e=>{if(session!==s)return;if(e.data.size)s.parts.push(e.data);if(r.state==='paused'&&s.parts.length)preview(s)};
   r.onerror=()=>fail(s,'A gravação foi interrompida.');
   r.onstop=()=>{
    if(session!==s)return;release(s);detach();
    const mime=r.mimeType.split(';')[0];s.blob=new Blob(s.parts,{type:mime});s.parts=[];
    if(!s.blob.size||!['audio/webm','audio/mp4','audio/ogg'].includes(mime))return fail(s,'Não foi possível salvar este áudio.');
    if(s.post)deliver(s);else{preview(s);controls(s)}
   };
   try{
    const ctx=s.ctx=new AudioContext();s.analyser=ctx.createAnalyser();s.analyser.fftSize=256;s.samples=new Uint8Array(256);
    ctx.createMediaStreamSource(stream).connect(s.analyser);ctx.resume().catch(()=>{});
   }catch{s.analyser=null}
   s.top=node('div',null,'vn-top');s.clock=node('span','0:00');s.wave=node('div',null,'vn-wave');
   s.bars=Array.from({length:32},()=>node('i'));s.wave.append(...s.bars);s.top.append(s.clock,s.wave);
   r.start();s.start=performance.now();s.timer=setInterval(()=>tick(s),90);
   if(hold)panel.replaceChildren(s.top,node('div','← Deslize para cancelar   ·   ↑ Travar','vn-hint'));else controls(s);
  }catch(e){fail(s,e.name==='NotAllowedError'?'Permita o acesso ao microfone para gravar.':'Microfone indisponível. Verifique o navegador e tente novamente.')}
 }
 function move(e){
  if(e.pointerId!==hold?.id)return;
  const x=hold.x-e.clientX,y=hold.y-e.clientY;
  if(x>=74&&x>y){reset();return}
  if(y>=54){detach();if(!session)begin();else if(session.rec)controls(session)}
 }
 function cancel(e){if(e.pointerId===hold?.id)reset()}
 function up(e){
  if(e.pointerId!==hold?.id)return;
  move(e);if(!hold)return;
  detach();if(!session)begin();else if(session.rec)finish(session,elapsed(session)>=450);
 }
 mic.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||session||hold)return;
  e.preventDefault();hold={id:e.pointerId,x:e.clientX,y:e.clientY};
  window.addEventListener('pointermove',move,true);window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',cancel,true);
  delay=setTimeout(begin,210);
 };
 mic.onclick=e=>{if(!e.detail&&!session)begin()};
 return reset;
};
})();
