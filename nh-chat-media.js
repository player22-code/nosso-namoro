(()=>{'use strict';
const by=id=>document.getElementById(id),form=by('chat-rodape'),chat=by('janela-chat'),area=by('chat-mensagens');
if(!form||!chat||!area||!window.nhChat)return;
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
const button=(label,fn,cls='')=>{const e=make('button',label,cls);e.type='button';e.onclick=fn;return e};
const shapes={mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/>',image:'<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 6"/>',pause:'<path d="M9 5v14M15 5v14"/>',play:'<path d="m8 5 12 7-12 7z"/>',stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',send:'<path d="m3 3 19 9-19 9 3-9-3-9Zm3 9h16"/>',trash:'<path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>'};
function icon(name,label,fn,cls=''){const b=button('',fn,'nh-media-icon '+cls);b.title=label;b.setAttribute('aria-label',label);b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+shapes[name]+'</svg>';return b}
const panel=make('section',null,'nh-media-draft');panel.hidden=true;form.before(panel);
const note=make('p',null,'nh-media-note');note.hidden=true;note.setAttribute('role','status');panel.before(note);
const chooser=make('dialog',null,'nh-media-dialog');const viewer=make('dialog',null,'nh-media-dialog nh-media-viewer');document.body.append(chooser,viewer);
const gallery=make('input'),camera=make('input');for(const f of [gallery,camera]){f.type='file';f.accept='image/*';f.hidden=true;document.body.append(f);f.addEventListener('change',()=>{const file=f.files?.[0];f.value='';if(file&&isScope(pickerScope))prepareImage(file);pickerScope=null})}camera.setAttribute('capture','environment');
let pickerScope=null,mode='idle',version=0,scope=null,draft=null,localUrl=null,viewerUrl=null,viewerToken=0,rec=null,stream=null,ctx=null,analyser=null,raf=0,timer=0,startAt=0,spent=0,chunks=[],bytes=0,finishSend=false,recordError='',forceFinish=false,opening=new Set(),mediaNodes=new Set();
const isScope=s=>{const c=window.nhChat.scope();return !!(s&&c&&s.story===c.story&&s.user===c.user&&s.generation===c.generation)};
const duration=ms=>{const n=Math.floor(Math.max(0,ms)/1000);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};
const elapsed=()=>spent+(mode==='recording'?performance.now()-startAt:0);
function say(t){note.textContent=t||'';note.hidden=!t;chatStatus(t||'')}
function setMode(next){mode=next;panel.hidden=next==='idle';form.classList.toggle('nh-media-drafting',next!=='idle');mic.disabled=images.disabled=next!=='idle'}
function release(){cancelAnimationFrame(raf);clearInterval(timer);raf=timer=0;stream?.getTracks().forEach(t=>t.stop());stream=null;if(ctx)ctx.close().catch(()=>{});ctx=null;analyser=null}
function revokeDraft(){if(localUrl)URL.revokeObjectURL(localUrl);localUrl=null}
function resetDraft(cleanup=false){version++;const old=draft;draft=null;const r=rec;rec=null;if(r&&r.state!=='inactive'){r.ondataavailable=r.onstop=r.onerror=null;try{r.stop()}catch{}}release();revokeDraft();chunks=[];bytes=spent=0;scope=null;recordError='';finishSend=forceFinish=false;panel.replaceChildren();setMode('idle');note.hidden=true;if(cleanup&&old?.uploaded&&old.scope?.story===window.nhChat.scope()?.story&&old.scope?.user===window.nhChat.scope()?.user){db.storage.from('nh-chat-media').remove([old.uploaded]).catch(()=>{})}}
function reset(){pickerScope=null;resetDraft();if(chooser.open)chooser.close();if(viewer.open)viewer.close();for(const e of mediaNodes)disposeNode(e);opening.clear()}
const mic=icon('mic','Gravar mensagem de voz',begin,'nh-media-mic'),images=icon('image','Enviar imagem',chooseImage);
form.prepend(images,mic);
const head=(label,dialog)=>{const h=make('header',null,'nh-media-head');h.append(make('h2',label),icon('close','Fechar',()=>dialog.close()));return h};
function chooseImage(){if(mode!=='idle')return;if(!window.nhChat.scope()){say('Abra a conversa do casal primeiro.');return}chooser.replaceChildren(head('Enviar imagem',chooser),button('Escolher da galeria',()=>{pickerScope=window.nhChat.scope();chooser.close();gallery.click()},'nh-media-choice'),button('Tirar uma foto',()=>{pickerScope=window.nhChat.scope();chooser.close();camera.click()},'nh-media-choice'));chooser.setAttribute('aria-label','Enviar imagem');chooser.showModal()}
async function jpeg(file){
 if(file.size>35*1024*1024)throw Error('Escolha uma imagem de até 35 MB.');
 let img,object;try{
  if(typeof createImageBitmap==='function')try{img=await createImageBitmap(file)}catch{}
  if(!img){object=URL.createObjectURL(file);img=await new Promise((resolve,reject)=>{const i=new Image;i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Formato de imagem não suportado.'));i.src=object})}
  const w=img.width,h=img.height;if(!w||!h)throw Error('Imagem inválida.');
  const canvas=document.createElement('canvas');let max=1280;
  for(let j=0;j<5;j++){const scale=Math.min(1,max/Math.max(w,h));canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));const c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);c.drawImage(img,0,0,canvas.width,canvas.height);for(const q of [.88,.72,.56]){const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',q));if(blob&&blob.size>0&&blob.size<=1572864)return blob}max=Math.floor(max*.75)}
  throw Error('Não foi possível compactar a imagem.');
 }finally{img?.close?.();if(object)URL.revokeObjectURL(object)}
}
async function prepareImage(file){if(mode!=='idle')return;scope=window.nhChat.scope();if(!scope)return;const token=++version;setMode('preparing');panel.replaceChildren(make('p','Preparando imagem…'),icon('trash','Cancelar',()=>resetDraft()));say('');try{const blob=await jpeg(file);if(token!==version||!isScope(scope))return;draft={id:crypto.randomUUID(),kind:'image',blob,mime:'image/jpeg'};showPreview()}catch(e){if(token===version){resetDraft();say(e.message||'Não foi possível abrir a imagem.')}}}
async function begin(){
 if(mode!=='idle')return;
 scope=window.nhChat.scope();if(!scope){say('Abra a conversa do casal primeiro.');return}
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){say('Este navegador não suporta gravação de voz. Abra o site no Chrome ou Safari atualizado.');return}
 const token=++version;setMode('requesting');panel.replaceChildren(make('p','Aguardando permissão do microfone…'),icon('trash','Cancelar',()=>resetDraft()));say('');
 try{
  const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
  if(token!==version||!isScope(scope)||chat.hidden||document.hidden){s.getTracks().forEach(t=>t.stop());if(token===version)resetDraft();return}stream=s;
  const supported=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t));rec=new MediaRecorder(s,supported?{mimeType:supported,audioBitsPerSecond:64000}:{audioBitsPerSecond:64000});
  chunks=[];bytes=spent=0;recordError='';finishSend=forceFinish=false;
  const r=rec;r.ondataavailable=e=>{if(token!==version||!e.data.size)return;chunks.push(e.data);bytes+=e.data.size;if(bytes>9700000&&!forceFinish){forceFinish=true;finalize(false)}};
  r.onerror=()=>{if(token===version){recordError='A gravação falhou. Tente novamente.';finalize(false)}};
  r.onstop=()=>{if(token!==version)return;let mime=(r.mimeType||chunks[0]?.type||'').split(';')[0].toLowerCase();const blob=new Blob(chunks,{type:mime}),ms=Math.max(1,Math.min(300000,Math.round(spent)));release();rec=null;chunks=[];if(recordError||!blob.size||blob.size>10485760||!['audio/webm','audio/mp4','audio/ogg','audio/mpeg','audio/wav'].includes(mime)){const err=recordError||'Não foi possível salvar este áudio. Grave novamente.';resetDraft();say(err);return}draft={id:crypto.randomUUID(),kind:'audio',blob,mime,durationMs:ms};showPreview();if(finishSend)sendDraft()};
  try{const AC=window.AudioContext||window.webkitAudioContext;ctx=AC?new AC():null;if(ctx){analyser=ctx.createAnalyser();analyser.fftSize=256;ctx.createMediaStreamSource(s).connect(analyser);ctx.resume().catch(()=>{})}}catch{analyser=null}
  if(token!==version||!isScope(scope)||chat.hidden||document.hidden){if(token===version)resetDraft();return}
  r.start(250);startAt=performance.now();setMode('recording');drawRecording();timer=setInterval(()=>{if(mode==='recording'&&elapsed()>=300000)finalize(false)},200);
  for(const t of s.getAudioTracks())t.addEventListener('ended',()=>{if(token===version&&['recording','paused'].includes(mode))finalize(false)});
 }catch(e){if(token===version){resetDraft();say(e.name==='NotAllowedError'?'Permita o microfone nas configurações do navegador para gravar.':'Não foi possível iniciar o microfone. Tente novamente.')}}
}
function drawRecording(){
 cancelAnimationFrame(raf);const info=make('div',null,'nh-media-rec-info'),tag=make('span',mode==='paused'?'Pausado':'Gravando','nh-media-rec-label'),clock=make('strong',duration(elapsed()),'nh-media-clock');info.append(tag,clock);
 const wave=make('div',null,'nh-media-wave');wave.setAttribute('aria-hidden','true');const bars=Array.from({length:28},()=>make('i'));wave.append(...bars);
 const controls=make('div',null,'nh-media-controls');controls.append(icon('trash','Excluir gravação',()=>resetDraft()),icon(mode==='paused'?'play':'pause',mode==='paused'?'Continuar gravação':'Pausar gravação',togglePause),icon('stop','Finalizar e ouvir',()=>finalize(false)),icon('send','Enviar áudio',()=>finalize(true),'nh-media-primary'));
 panel.replaceChildren(info,wave,controls);const samples=new Uint8Array(analyser?.fftSize||256),history=new Array(28).fill(.04);let frame=0,level=0;
 function animate(){if(!['recording','paused'].includes(mode))return;clock.textContent=duration(elapsed());let rms=0;if(mode==='recording'&&analyser){analyser.getByteTimeDomainData(samples);for(const x of samples){const a=(x-128)/128;rms+=a*a}rms=Math.min(1,Math.sqrt(rms/samples.length)*5)}level=level*.65+rms*.35;wave.style.setProperty('--nh-level',String(level));if(frame++%3===0){history.push(Math.max(.04,level));history.shift();bars.forEach((b,i)=>b.style.setProperty('--h',String(history[i])))}raf=requestAnimationFrame(animate)}
 animate();
}
function togglePause(){try{if(mode==='recording'){spent=elapsed();rec.pause();setMode('paused')}else if(mode==='paused'){rec.resume();startAt=performance.now();setMode('recording')}else return;drawRecording()}catch{say('Não foi possível pausar ou continuar. Finalize o áudio.')}}
function finalize(send){if(!rec||!['recording','paused'].includes(mode))return;spent=elapsed();finishSend=send;setMode('finishing');panel.replaceChildren(make('p','Finalizando áudio…'));try{if(rec.state!=='inactive')rec.stop();release()}catch{resetDraft();say('Não foi possível finalizar a gravação.')}}
function showPreview(){
 revokeDraft();localUrl=URL.createObjectURL(draft.blob);setMode('preview');const top=make('div',null,'nh-media-rec-info');top.append(make('strong',draft.kind==='audio'?'Ouça antes de enviar':'Prévia da imagem'));
 if(draft.kind==='audio'){top.append(make('span',duration(draft.durationMs)));const a=make('audio');a.controls=true;a.preload='metadata';a.src=localUrl;panel.replaceChildren(top,a)}else{const img=make('img');img.src=localUrl;img.alt='Imagem selecionada';const choices=make('div',null,'nh-media-modes');for(const [kind,label] of [['image','Normal'],['image_once','Visualização única']]){const b=button(label,()=>{if(draft.scope)return;draft.kind=kind;for(const c of choices.children)c.setAttribute('aria-pressed',String(c===b))});b.setAttribute('aria-pressed',String(draft.kind===kind));choices.append(b)}panel.replaceChildren(top,img,choices,make('small','A foto de visualização única é consumida na primeira abertura. Não impede capturas de tela.'))}
 const controls=make('div',null,'nh-media-controls');controls.append(icon('trash','Excluir rascunho',()=>resetDraft(true)),button('Enviar',sendDraft,'nh-media-send nh-media-primary'));panel.append(controls)
}
async function sendDraft(){if(mode!=='preview'||!draft)return;const token=version,d=draft;setMode('sending');for(const b of panel.querySelectorAll('button'))b.disabled=true;say('Enviando…');try{await window.nhChat.sendMedia(d);if(token===version){resetDraft();say('Enviado ✓')}}catch(e){if(token===version){setMode('preview');showPreview();if(d.scope)for(const b of panel.querySelectorAll('.nh-media-modes button'))b.disabled=true;say(navigator.onLine?'Não foi possível confirmar o envio. Toque em enviar para tentar novamente.':'Sem internet. Seu arquivo foi preservado.')}}}
function disposeNode(node){const st=node._nhMedia;if(!st)return;if(st.url){URL.revokeObjectURL(st.url);st.url=null}node.querySelector('audio')?.pause();mediaNodes.delete(node)}
function dialogImage(url,title){viewer.setAttribute('aria-label',title);viewer.replaceChildren(head(title,viewer));const img=make('img');img.alt=title;img.src=url;viewer.append(img)}
viewer.addEventListener('close',()=>{viewerToken++;if(viewerUrl)URL.revokeObjectURL(viewerUrl);viewerUrl=null;viewer.replaceChildren()});
async function download(node,m){const st=node._nhMedia;if(st.loading||st.url)return;const s=window.nhChat.scope();if(!s||s.story!==m.story_id)return;st.loading=true;const b=node.querySelector('button');b.disabled=true;b.textContent='Carregando…';try{const {data,error}=await db.storage.from('nh-chat-media').download(m.media_path);if(error||!data)throw error||Error();if(!isScope(s)||!node.isConnected)return;st.url=URL.createObjectURL(new Blob([data],{type:m.media_mime}));if(m.media_kind==='audio'){const a=make('audio');a.controls=true;a.preload='metadata';a.src=st.url;node.replaceChildren(a,make('small',duration(m.media_duration_ms)));a.play().catch(()=>{})}else{const img=make('img');img.src=st.url;img.alt='Foto compartilhada';b.replaceChildren(img);b.disabled=false;b.onclick=()=>{if(viewer.open)return;viewerToken++;viewerUrl=URL.createObjectURL(new Blob([data],{type:m.media_mime}));dialogImage(viewerUrl,'Foto compartilhada');viewer.showModal()};if(!chat.hidden&&!document.hidden)b.onclick()}}catch{if(node.isConnected){b.textContent='Tentar carregar novamente';b.disabled=false}}finally{st.loading=false}}
function onceLabel(node,m){const b=node.querySelector('button');if(!b)return;const mine=m.sender_id===window.nhChat.scope()?.user;b.textContent=m.media_viewed_at?'Foto visualizada':mine?'Foto de visualização única enviada':'Abrir foto uma vez';b.disabled=!!m.media_viewed_at||mine||opening.has(m.id)}
function render(bubble,m){
 const node=make('div',null,'nh-media-message');node.dataset.mediaId=m.id;node._nhMedia={m,url:null,loading:false};mediaNodes.add(node);if(m.media_kind==='image_once'){node.append(button('',()=>openOnce(m),'nh-media-once'));onceLabel(node,m)}else if(m.media_kind==='audio'){node.append(button('▶ Ouvir áudio · '+duration(m.media_duration_ms),()=>download(node,m),'nh-media-load'))}else if(m.media_kind==='image'){node.append(button('Abrir foto',()=>download(node,m),'nh-media-load'))}
 bubble.querySelector('.chat-texto')?.after(node);
}
function update(mid,stamp){for(const node of mediaNodes){const m=node._nhMedia?.m;if(m?.id===mid&&m.media_kind==='image_once'){if(stamp)m.media_viewed_at=stamp;onceLabel(node,m)}}}
function openOnce(m){
 if(m.media_viewed_at||m.sender_id===window.nhChat.scope()?.user||opening.has(m.id)||viewer.open)return;
 const s=window.nhChat.scope();if(!s||s.story!==m.story_id)return;viewer.replaceChildren(head('Visualização única',viewer),make('p','A foto será consumida na abertura e não poderá ser aberta novamente.'),button('Abrir agora',async()=>{
  if(opening.has(m.id))return;opening.add(m.id);update(m.id);const token=++viewerToken;viewer.replaceChildren(make('p','Abrindo foto…'));try{const {data,error}=await db.rpc('nh_open_chat_once',{p_id:m.id});if(error)throw error;if(data?.opened_at)window.nhChat.mediaViewed(m.id,data.opened_at);else if(!data)window.nhChat.mediaViewed(m.id,new Date().toISOString());if(token!==viewerToken||!isScope(s)||!viewer.open)return;if(!data?.data){viewer.replaceChildren(head('Foto indisponível',viewer),make('p','Esta foto já foi aberta ou não está disponível.'));return}const raw=atob(data.data),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));viewerUrl=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}));dialogImage(viewerUrl,'Foto de visualização única');
  }catch{if(token===viewerToken&&viewer.open)viewer.replaceChildren(head('Não foi possível abrir',viewer),make('p','Verifique a conexão. Se a foto já tiver sido consumida pelo servidor, não será possível reabri-la.'))}finally{opening.delete(m.id);update(m.id)}
 },'nh-media-send nh-media-primary'));viewer.setAttribute('aria-label','Visualização única');viewer.showModal()
}
new MutationObserver(()=>{for(const node of mediaNodes)if(!node.isConnected)disposeNode(node)}).observe(area,{childList:true,subtree:true});
new MutationObserver(()=>{if(chat.hidden){if(['recording','paused'].includes(mode))finalize(false);else if(mode==='requesting')resetDraft();if(chooser.open)chooser.close();if(viewer.open)viewer.close()}}).observe(chat,{attributes:true,attributeFilter:['hidden']});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(['recording','paused'].includes(mode))finalize(false);else if(mode==='requesting')resetDraft();if(viewer.open)viewer.close()}});
window.addEventListener('nh-sessao',e=>{if(!e.detail||scope&&e.detail.id!==scope.user)reset()});
window.nhChatMedia={active:()=>mode!=='idle',reset,render,update};
})();
