(()=>{'use strict';
const by=id=>document.getElementById(id),area=by('chat-mensagens'),form=by('chat-rodape'),input=by('chat-texto-enviar');if(!area||!form)return;
let generation=0,rows=new Map,receipts=[],reactions=[],reply=null,older=true,cursor=null,busy=false,connected=false,activityTimer=0,typingLast=0,readLast='',searchMode=false,searchToken=0,auxTimer=0,attachment=null,previewUrl=null,searchDelay=0,pendingSend=null;
const fields='id,story_id,sender_id,content,created_at,reply_to,photo_id,media_kind,media_path,media_mime,media_duration_ms,media_viewed_at';
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
function button(text,fn,cls){const e=el('button',text,cls);e.type='button';e.onclick=fn;return e}
const tools=el('div',null,'nh-chat-tools'),more=button('Mensagens anteriores',()=>load(chatHistoriaId,false)),retry=button('Reconectar',()=>connect(true)),search=el('input');search.type='search';search.placeholder='Buscar na conversa';search.setAttribute('aria-label','Buscar na conversa');const find=button('Buscar',()=>doSearch()),clear=button('Limpar busca',()=>{searchToken++;clearTimeout(searchDelay);search.value='';searchMode=false;load(chatHistoriaId,true)});tools.id='nh-chat-tools-panel';tools.hidden=true;more.classList.add('nh-chat-older');more.textContent='Carregar mensagens anteriores';tools.append(search,find,clear,retry);area.before(tools);
const ui=window.nhConversation;
const stars=()=>ui.flags(usuario.id,'private:'+chatHistoriaId);
function findRow(id){return [...area.querySelectorAll('[data-chat-id]')].find(n=>n.dataset.chatId===id)}
function starred(){
 if(!scope())return;
 const list=el('div',null,'nh-chat-sheet-list');
 for(const row of [...area.querySelectorAll('.im-starred')].reverse()){
  const m=rows.get(row.dataset.chatId);if(!m)continue;
  list.append(button(chatNomeUsuario(m.sender_id)+' · '+m.content.slice(0,90),()=>{actionDialog.close();ui.jump(findRow(m.id))}))
 }
 if(!list.childElementCount)list.append(el('p','Nenhuma favorita nas mensagens carregadas.'));
 actionDialog.replaceChildren(el('strong','Favoritas neste navegador'),list,button('Fechar',()=>actionDialog.close()));
 actionDialog.showModal()
}
tools.append(button('★ Favoritas',starred));
const writing=el('div',null,'nh-chat-writing'),replyBar=el('div',null,'nh-chat-replybar');writing.setAttribute('role','status');replyBar.hidden=true;form.before(writing,replyBar);
const visible=()=>!document.hidden&&!by('janela-chat').hidden&&area.getClientRects().length>0;
const valid=(id,g)=>id&&id===chatHistoriaId&&id===historiaAtual?.historia_id&&g===generation&&usuario;
const attachBar=el('div',null,'nh-chat-replybar');attachBar.id='nh-chat-attachment-bar';attachBar.hidden=true;form.before(attachBar);
const galleryDialog=document.createElement('dialog');galleryDialog.className='nh-quality-dialog';const actionDialog=document.createElement('dialog');actionDialog.className='nh-chat-action-sheet';actionDialog.setAttribute('aria-label','Ações da mensagem');document.body.append(galleryDialog,actionDialog);
actionDialog.addEventListener('close',()=>{if(!actionDialog.open)actionDialog.replaceChildren()});
galleryDialog.addEventListener('close',()=>{if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null}galleryDialog.replaceChildren()});
function chooseAttachment(p){attachment=p;attachBar.replaceChildren(el('span','Foto da galeria selecionada'),button('Remover',()=>{attachment=null;attachBar.hidden=true}));attachBar.hidden=false;galleryDialog.close();input.focus({preventScroll:true})}
async function attach(){const id=chatHistoriaId,g=generation;if(!valid(id,g))return;galleryDialog.replaceChildren(el('h2','Anexar lembrança'),button('Fechar',()=>galleryDialog.close()),el('p','Escolha uma foto da galeria privada do casal.'));if(!galleryDialog.open)galleryDialog.showModal();try{const {data,error}=await db.from('story_photos').select('id,created_at,memory_date').eq('story_id',id).order('created_at',{ascending:false});if(error)throw error;if(!valid(id,g)||!galleryDialog.open)return;if(!data?.length){galleryDialog.append(el('p','Adicione uma foto à galeria primeiro.'));return}for(const [i,p] of data.entries())galleryDialog.append(button('Lembrança '+(i+1)+' · '+new Date(p.memory_date||p.created_at).toLocaleDateString('pt-BR'),()=>preview(p.id,()=>chooseAttachment(p))))}catch{if(valid(id,g))galleryDialog.append(el('p','Não foi possível carregar as fotos.'))}}
async function preview(photoId,choose){const id=chatHistoriaId,g=generation;if(!valid(id,g))return;if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null}galleryDialog.replaceChildren(el('h2','Lembrança do casal'),button('Fechar',()=>galleryDialog.close()),el('p','Carregando foto…'));if(!galleryDialog.open)galleryDialog.showModal();try{const {data:photo,error}=await db.from('story_photos').select('id,file_path').eq('story_id',id).eq('id',photoId).maybeSingle();if(error||!photo)throw Error('Foto indisponível');const {data:blob,error:e}=await db.storage.from('fotos-privadas').download(photo.file_path);if(e)throw e;if(!valid(id,g)||!galleryDialog.open)return;previewUrl=URL.createObjectURL(blob);const img=el('img');img.alt='Foto privada do casal';img.src=previewUrl;img.style.cssText='max-width:100%;max-height:60vh;object-fit:contain;display:block;margin:12px auto';galleryDialog.replaceChildren(el('h2','Nossa lembrança'),button('Fechar',()=>galleryDialog.close()),img);if(choose)galleryDialog.append(button('Anexar esta foto',choose),button('Escolher outra foto',attach))}catch{if(valid(id,g)&&galleryDialog.open)galleryDialog.replaceChildren(el('h2','Foto indisponível'),button('Fechar',()=>galleryDialog.close()))}}
tools.append(button('Anexar foto',attach));
function reset(){if(actionDialog.open)actionDialog.close();window.nhChatMedia?.reset();generation++;attachment=null;attachBar.hidden=true;if(galleryDialog.open)galleryDialog.close();rows.clear();receipts=[];reactions=[];reply=null;replyBar.hidden=true;writing.textContent='';connected=false;older=true;cursor=null;busy=false;searchMode=false;search.value='';clearTimeout(activityTimer);clearTimeout(auxTimer);clearTimeout(searchDelay);searchToken++;pendingSend=null;typingLast=0;readLast='';more.hidden=false;retry.hidden=true;by('chat-enviar').disabled=false;by('chat-enviar').removeAttribute('aria-busy')}
function setReply(m){reply=m;replyBar.replaceChildren(el('span','Respondendo a '+chatNomeUsuario(m.sender_id)+': '+m.content.slice(0,90)),button('Cancelar',()=>{reply=null;replyBar.hidden=true}));replyBar.hidden=false;input.focus({preventScroll:true})}
const reactionChoices=['❤️','😂','🥰','👍','😮','😢'];
function openMessageActions(m){
 const id=chatHistoriaId,g=generation,me=usuario?.id;if(!valid(id,g)||!m)return;
 const head=el('div',null,'nh-chat-sheet-head'),title=el('strong','Mensagem'),close=button('×',()=>actionDialog.close(),'nh-chat-sheet-close');close.setAttribute('aria-label','Fechar ações');head.append(title,close);
 const snippet=el('p',String(m.content||'Mensagem').slice(0,180),'nh-chat-sheet-snippet');
 const emoji=el('div',null,'nh-chat-sheet-emoji');emoji.setAttribute('aria-label','Reagir à mensagem');
 for(const em of reactionChoices){
  const b=button(em,async()=>{
   if(!valid(id,g))return;
   for(const item of emoji.children)item.disabled=true;
   try{const existing=reactions.find(x=>x.message_id===m.id&&x.user_id===me);const q=existing?.emoji===em?db.from('nh_chat_reactions').delete().eq('message_id',m.id).eq('user_id',me):db.from('nh_chat_reactions').upsert({story_id:id,message_id:m.id,user_id:me,emoji:em},{onConflict:'message_id,user_id'});const {error}=await q;if(error)throw error;if(valid(id,g)){await refreshAux();actionDialog.close()}}
   catch{chatStatus('Não foi possível reagir. Tente novamente.')}
   finally{for(const item of emoji.children)item.disabled=false}
  });b.setAttribute('aria-label','Reagir com '+em);b.setAttribute('aria-pressed',String(reactions.some(x=>x.message_id===m.id&&x.user_id===me&&x.emoji===em)));emoji.append(b)
 }
 const list=el('div',null,'nh-chat-sheet-list');
 list.append(button('↩  Responder',()=>{actionDialog.close();if(valid(id,g))setReply(m)}));
 if(!m.media_kind&&m.content)list.append(button('▣  Copiar texto',async()=>{try{await navigator.clipboard.writeText(m.content);actionDialog.close();chatStatus('Texto copiado.')}catch{chatStatus('Não foi possível copiar. Selecione o texto da mensagem.')}}));
 list.append(button(stars().has(m.id)?'Remover dos favoritos':'Favoritar mensagem',()=>{
  if(!valid(id,g))return;
  if(stars().toggle(m.id))findRow(m.id)?.classList.toggle('im-starred',stars().has(m.id));
  else chatStatus('Não foi possível salvar neste navegador.');
  actionDialog.close()
 }));
 actionDialog.replaceChildren(head,snippet,emoji,list);if(!actionDialog.open)actionDialog.showModal();
}
function decorate(line,m){
 const bubble=line.querySelector('.chat-balao'),meta=line.querySelector('.nh-chat-meta');if(!bubble||!meta)return;
 line.classList.toggle('im-starred',stars().has(m.id));
 const prior=rows.get(m.reply_to);if(m.reply_to){const quote=el('div',prior?'↳ '+String(prior.content||'Mensagem').slice(0,100):'↳ Resposta a uma mensagem anterior','nh-chat-quote');ui.quote(quote,()=>{const row=findRow(m.reply_to);if(row)ui.jump(row);else chatStatus('Carregue as mensagens anteriores para ver a original.')});bubble.prepend(quote)}
 if(m.media_kind)window.nhChatMedia?.render(bubble,m);
 if(m.photo_id)meta.before(button('📷 Ver lembrança',()=>preview(m.photo_id),'nh-chat-photo'));
 const reactionsEl=el('div',null,'nh-chat-reactions');reactionsEl.hidden=true;meta.before(reactionsEl);
 if(m.sender_id===usuario?.id){const receipt=el('small','✓','nh-chat-receipt');meta.append(receipt)}
 const actions=button('',()=>openMessageActions(m),'nh-chat-message-menu');actions.setAttribute('aria-label','Ações da mensagem');actions.title='Responder, reagir ou copiar';actions.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';meta.append(actions);
 updateDecor(line,m);
}
function updateDecor(line,m){
 const r=line.querySelector('.nh-chat-receipt');
 if(r){const read=receipts.some(x=>x.user_id!==usuario?.id&&x.read_at&&Date.parse(x.read_at)>=Date.parse(m.created_at));r.textContent=read?'✓✓':'✓';r.dataset.read=String(read);r.title=read?'Lida':'Enviada';r.setAttribute('aria-label',r.title)}
 const d=line.querySelector('.nh-chat-reactions');if(d){const values=reactions.filter(x=>x.message_id===m.id).map(x=>x.emoji);d.textContent=values.join(' ');d.hidden=!values.length}
}
function showRows(scroll='keep'){
 const top=area.scrollTop,height=area.scrollHeight,atBottom=height-top-area.clientHeight<100;area.replaceChildren();
 const sorted=[...rows.values()].sort((a,b)=>a.created_at.localeCompare(b.created_at)||a.id.localeCompare(b.id));
 more.hidden=!older||searchMode;clear.hidden=!searchMode;
 if(!more.hidden)area.append(more);
 sorted.forEach(chatRenderMensagem);
 if(!sorted.length){const empty=el('div',null,'nh-chat-empty');empty.append(el('span',searchMode?'⌕':'♡'),el('strong',searchMode?'Nenhuma mensagem encontrada':'Comecem a conversa'),el('p',searchMode?'Tente outra palavra.':'Enviem uma mensagem, um áudio ou uma foto.'));area.append(empty)}
 if(scroll==='bottom'||scroll==='keep'&&atBottom)area.scrollTop=area.scrollHeight;else if(scroll==='older')area.scrollTop=top+area.scrollHeight-height;else area.scrollTop=top;
 markRead();
}
async function load(id,initial=false){const g=generation;if(!valid(id,g)||busy)return;busy=true;more.disabled=true;const isInitial=initial||!cursor;if(isInitial&&!rows.size&&window.nhUX?.skeleton)area.replaceChildren(window.nhUX.skeleton('Carregando conversa…'));try{let q=db.from('chat_messages').select(fields).eq('story_id',id).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(40);
 if(!isInitial&&cursor)q=q.or('created_at.lt.'+cursor.created_at+',and(created_at.eq.'+cursor.created_at+',id.lt.'+cursor.id+')');
 const {data,error}=await q;if(error)throw error;if(!valid(id,g)||searchMode)return;if(isInitial){rows.clear();searchMode=false}for(const m of data||[])rows.set(m.id,m);cursor=data?.at(-1)||cursor;older=(data||[]).length===40;showRows(isInitial?'bottom':'older');retry.hidden=true;chatStatus(connected?'Conectado em tempo real':'Conversa carregada');refreshAux()}catch(e){if(valid(id,g)){chatStatus('Não foi possível carregar. Tente reconectar.');area.querySelector('.nh-ux-skeleton')?.remove();retry.hidden=false}}finally{if(valid(id,g)){busy=false;more.disabled=false}}}
async function catchup(){const id=chatHistoriaId,g=generation;if(!valid(id,g)||searchMode)return;const latest=[...rows.values()].sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.id.localeCompare(a.id))[0];if(!latest)return load(id,true);try{let q=db.from('chat_messages').select(fields).eq('story_id',id).gte('created_at',latest.created_at).order('created_at',{ascending:true}).order('id',{ascending:true}).limit(100);const {data,error}=await q;if(error)throw error;if(!valid(id,g))return;if(data?.length===100){await load(id,true);return}let changed=false;for(const m of data||[])if(!rows.has(m.id)){rows.set(m.id,m);changed=true}else if(m.media_kind==='image_once'&&m.media_viewed_at){mediaViewed(m.id,m.media_viewed_at)}if(changed)showRows();refreshAux()}catch{if(valid(id,g)){chatStatus('Conexão instável. Tentaremos novamente.');retry.hidden=false}}}
async function refreshAux(){const id=chatHistoriaId,g=generation;if(!valid(id,g)||!visible())return;try{const [a,b]=await Promise.all([db.from('nh_chat_activity').select('user_id,read_at,typing_at').eq('story_id',id),rows.size?db.from('nh_chat_reactions').select('message_id,user_id,emoji').eq('story_id',id).in('message_id',[...rows.keys()]):Promise.resolve({data:[]})]);if(!valid(id,g))return;if(!a.error)receipts=a.data||[];if(!b.error)reactions=b.data||[];writing.textContent=receipts.some(x=>x.user_id!==usuario.id&&Date.now()-Date.parse(x.typing_at)<6000)?'Seu amor está digitando…':'';for(const line of area.querySelectorAll('[data-chat-id]')){const m=rows.get(line.dataset.chatId);if(m)updateDecor(line,m)}}catch{}}
function queueAux(){clearTimeout(auxTimer);auxTimer=setTimeout(refreshAux,300)}
async function activity(fields){const id=chatHistoriaId,g=generation;if(!valid(id,g)||!visible())return;try{await db.from('nh_chat_activity').upsert({story_id:id,user_id:usuario.id,...fields},{onConflict:'story_id,user_id',ignoreDuplicates:false})}catch{}}
function markRead(){if(!visible()||searchMode||area.scrollHeight-area.scrollTop-area.clientHeight>100)return;const m=[...rows.values()].filter(x=>x.sender_id!==usuario?.id).sort((a,b)=>b.created_at.localeCompare(a.created_at))[0];if(!m||m.created_at<=readLast)return;readLast=m.created_at;clearTimeout(activityTimer);activityTimer=setTimeout(()=>activity({read_at:m.created_at}),200)}
async function connect(force=false){const id=historiaAtual?.historia_id;if(!id||!usuario)return;if(chatHistoriaId===id&&!force)return;chatDesligar();chatHistoriaId=id;const g=generation;by('abrir-chat').hidden=modoAtual==='solo';chatStatus('Carregando conversa…');try{await chatCarregarPerfis(id);if(!valid(id,g))return;chatCanal=db.channel('conversa-'+id).on('postgres_changes',{event:'INSERT',schema:'public',table:'chat_messages',filter:'story_id=eq.'+id},p=>{if(!valid(id,g)||searchMode)return;rows.set(p.new.id,p.new);chatRenderMensagem(p.new);markRead();queueAux()}).on('postgres_changes',{event:'UPDATE',schema:'public',table:'chat_messages',filter:'story_id=eq.'+id},p=>{if(valid(id,g)&&p.new.media_kind==='image_once'&&p.new.media_viewed_at)mediaViewed(p.new.id,p.new.media_viewed_at)}).on('postgres_changes',{event:'*',schema:'public',table:'nh_chat_activity',filter:'story_id=eq.'+id},queueAux).on('postgres_changes',{event:'*',schema:'public',table:'nh_chat_reactions',filter:'story_id=eq.'+id},queueAux).subscribe(status=>{if(!valid(id,g))return;connected=status==='SUBSCRIBED';retry.hidden=connected;chatStatus(connected?'Conectado em tempo real':'Reconectando…');if(connected)catchup()});await load(id,true)}catch{if(valid(id,g)){retry.hidden=false;chatStatus('Falha na conversa. Tente reconectar.')}}}
async function send(){
 const id=chatHistoriaId,g=generation,text=input.value.trim(),photo=attachment,me=usuario?.id;
 if(window.nhChatMedia?.active()||!valid(id,g)||(!text&&!photo)||!navigator.onLine||by('chat-enviar').disabled){if(!navigator.onLine)chatStatus('Sem internet. Sua mensagem continua aqui.');return}
 if(modoAtual==='solo'&&(!nhSoloMensagemRevelada||document.body.dataset.aba!=='mensagem'))return;
 const replyId=reply?.id||null,signature=JSON.stringify([id,me,text,replyId,photo?.id||null]);
 const mid=pendingSend?.signature===signature?pendingSend.id:crypto.randomUUID();pendingSend={signature,id:mid};
 const sendBtn=by('chat-enviar');sendBtn.disabled=true;sendBtn.setAttribute('aria-busy','true');chatStatus('Enviando…');
 const pending=el('div',undefined,'nh-ux-pending-message');pending.append(el('span',text||'Foto compartilhada'),el('small','Enviando…'));area.append(pending);area.scrollTop=area.scrollHeight;
 try{
  let {data,error}=await db.from('chat_messages').insert({id:mid,story_id:id,sender_id:me,content:text||'Foto compartilhada',reply_to:replyId,photo_id:photo?.id||null}).select(fields).single();
  if(error?.code==='23505'){const found=await db.from('chat_messages').select(fields).eq('id',mid).eq('story_id',id).eq('sender_id',me).maybeSingle();data=found.data;error=found.error||(!data?error:null)}
  if(error)throw error;if(!valid(id,g))return;pendingSend=null;pending.remove();
  if(input.value.trim()===text)input.value='';window.dispatchEvent(new CustomEvent('nh-chat-sent',{detail:{scope:me+'|'+id+'|chat'}}));
  reply=null;replyBar.hidden=true;attachment=null;attachBar.hidden=true;
  if(searchMode){searchMode=false;search.value='';searchToken++;await load(id,true)}else{rows.set(data.id,data);chatRenderMensagem(data);area.scrollTop=area.scrollHeight}
  chatStatus('Mensagem enviada ✓');window.nhUX?.feedback(sendBtn);activity({typing_at:null});
 }catch{if(valid(id,g))chatStatus('Não foi possível confirmar o envio. Seu texto foi preservado; toque em enviar para tentar novamente.')}
 finally{pending.remove();if(valid(id,g)){sendBtn.disabled=false;sendBtn.removeAttribute('aria-busy')}}
}
function scope(){const id=chatHistoriaId;if(!valid(id,generation)||modoAtual==='solo')return null;return {story:id,user:usuario.id,generation}}
function mediaViewed(mid,stamp){const m=rows.get(mid);if(m)m.media_viewed_at=stamp;window.nhChatMedia?.update(mid,stamp)}
async function sendMedia(draft){
 const current=scope(),id=current?.story,me=current?.user,g=generation,sendBtn=by('chat-enviar');
 if(!current)throw Error('Abra uma conversa do casal primeiro.');
 if(!navigator.onLine)throw Error('Sem internet. Seu arquivo continua aqui.');
 if(sendBtn.disabled)throw Error('Aguarde o envio anterior.');
 if(draft.scope&&(draft.scope.story!==id||draft.scope.user!==me))throw Error('A conversa mudou.');
 if(!draft.scope)draft.scope={story:id,user:me,replyId:reply?.id||null};
 const mid=draft.id,kind=draft.kind,path=id+'/'+me+'/'+mid,replyId=draft.scope.replyId;
 const find=()=>db.from('chat_messages').select(fields).eq('id',mid).eq('story_id',id).eq('sender_id',me).maybeSingle();
 const check=()=>{if(!valid(id,g)||usuario?.id!==me)throw Error('A conversa mudou.')};
 sendBtn.disabled=true;sendBtn.setAttribute('aria-busy','true');chatStatus('Enviando mídia…');
 try{
  let {data,error}=await find();if(error)throw error;check();
  if(!data){
   if(kind==='image_once'){
    const bytes=new Uint8Array(await draft.blob.arrayBuffer());let str='';for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));
    check();({data,error}=await db.rpc('nh_send_chat_once',{p_story:id,p_id:mid,p_image:btoa(str),p_reply:replyId}));
   }else{
    const up=await db.storage.from('nh-chat-media').upload(path,draft.blob,{contentType:draft.mime,cacheControl:'0',upsert:false});
    if(up.error&&String(up.error.statusCode)!=='409'&&up.error.status!==409&&!/already exists|duplicate/i.test(up.error.message||''))throw up.error;
    draft.uploaded=path;check();
    ({data,error}=await db.from('chat_messages').insert({id:mid,story_id:id,sender_id:me,content:kind==='audio'?'Mensagem de voz':'Foto compartilhada',reply_to:replyId,media_kind:kind,media_path:path,media_mime:draft.mime,media_duration_ms:kind==='audio'?draft.durationMs:null}).select(fields).single());
    if(error?.code==='23505'){const found=await find();data=found.data;error=found.error||(!data?error:null)}
   }
  }
  if(error)throw error;if(data?.media_kind!==kind)throw Error('Não foi possível confirmar esta mídia.');
  check();if(reply?.id===replyId){reply=null;replyBar.hidden=true}
  if(searchMode){searchMode=false;search.value='';searchToken++;await load(id,true)}else{rows.set(data.id,data);chatRenderMensagem(data);area.scrollTop=area.scrollHeight}
  chatStatus('Mídia enviada ✓');return true;
 }finally{if(valid(id,g)){sendBtn.disabled=false;sendBtn.removeAttribute('aria-busy')}}
}
async function doSearch(){const term=search.value.trim().replace(/[%_]/g,' '),id=chatHistoriaId,g=generation,token=++searchToken;if(!term)return;chatStatus('Buscando…');try{const {data,error}=await db.from('chat_messages').select(fields).eq('story_id',id).ilike('content','%'+term+'%').order('created_at',{ascending:false}).limit(60);if(error)throw error;if(!valid(id,g)||token!==searchToken)return;searchMode=true;rows=new Map((data||[]).map(m=>[m.id,m]));showRows('bottom');chatStatus(rows.size+' resultado(s)')}catch{if(valid(id,g))chatStatus('Falha na busca. Tente novamente.')}}
search.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(searchDelay);doSearch()}});
search.addEventListener('input',()=>{clearTimeout(searchDelay);searchToken++;if(!search.value.trim()){searchMode=false;load(chatHistoriaId,true);return}searchDelay=setTimeout(doSearch,350)});
area.addEventListener('scroll',markRead,{passive:true});input.addEventListener('input',()=>{const now=Date.now();if(now-typingLast<2500)return;typingLast=now;activity({typing_at:new Date().toISOString()})});
new MutationObserver(()=>{if(visible()){catchup();refreshAux();markRead()}}).observe(by('janela-chat'),{attributes:true,attributeFilter:['hidden']});
window.addEventListener('online',()=>{if(chatHistoriaId)catchup()});document.addEventListener('visibilitychange',()=>{if(visible()){catchup();markRead()}});
setInterval(()=>{if(visible()){refreshAux();markRead();if(!connected)catchup()}},6000);
window.nhChat={summary:()=>{
 const c=scope();if(!c||searchMode)return {};
 const list=[...rows.values()].filter(x=>x.story_id===c.story);
 const read=readLast||receipts.find(r=>r.user_id===usuario?.id)?.read_at;
 return {sent:list.map(x=>x.created_at).sort().at(-1),unread:read?list.filter(x=>x.sender_id!==usuario?.id&&Date.parse(x.created_at)>Date.parse(read)).length:0}
},preview:()=>{
 const c=scope();if(!c||searchMode)return '';
 const m=[...rows.values()].filter(x=>x.story_id===c.story).sort((a,b)=>b.created_at.localeCompare(a.created_at))[0];
 return String(m?.content||'').slice(0,65)
},replyTo:key=>{const m=rows.get(key);if(m&&m.story_id===chatHistoriaId)setReply(m)},reset,connect,load,send,sendMedia,scope,mediaViewed,decorate,search:term=>{search.value=term;window.dispatchEvent(new Event('nh-chat-search-open'));clearTimeout(searchDelay);doSearch()}};
})();
