/* Conversation presentation only. The existing private message/media/RTC
   handlers and the authenticated profile store remain the owners of data. */
(()=>{
'use strict';
const by=id=>document.getElementById(id),chat=by('janela-chat'),area=by('chat-mensagens'),form=by('chat-rodape'),input=by('chat-texto-enviar'),send=by('chat-enviar'),status=by('chat-status'),tools=by('nh-chat-tools-panel'),toolsButton=by('nh-chat-tools-toggle');
if(!chat||!area||!form||!input||!send||!tools||!toolsButton)return;
chat.classList.add('nh-chat-redesigned');
const note=chat.querySelector('.nh-media-note');
const name=by('nh-chat-partner-name'),avatarSlot=by('nh-chat-partner-avatar'),hint=by('nh-chat-partner-hint'),attachment=by('nh-chat-attachment-bar'),mic=form.querySelector('.nh-media-mic');
let personKey='',frame=0;
function updatePerson(){
 const h=typeof usuario!=='undefined'&&usuario&&typeof historiaAtual!=='undefined'?historiaAtual:null;
 const id=h?.parceiro_id||'',label=h?.parceiro_nome||(id?'Meu amor':'Nosso chat'),key=id+'|'+label+'|'+String(!!window.nhProfilePhotos);
 if(key===personKey)return;personKey=key;
 name.textContent=label;
 if(id)name.dataset.nhProfileChatName=id;else delete name.dataset.nhProfileChatName;
 const avatar=window.nhProfilePhotos?.avatar(id,label)||document.createElement('span');
 if(!avatar.classList.contains('nh-profile-avatar')){avatar.className='nh-profile-avatar';avatar.textContent=id?Array.from(label.trim())[0]||'♡':'♡'}
 avatarSlot.replaceChildren(avatar);
 if(!id&&!h?.parceiro_nome)avatar.textContent='♡';
}
function updateStatus(){
 const t=status.textContent.trim();
 const quiet=!t||/^(Conectado em tempo real|Conversa carregada|Mensagem enviada ✓|Mídia enviada ✓|Enviado ✓|Texto copiado\.|Selecione uma história para conversar\.)$/.test(t);
 status.classList.toggle('nh-chat-status-quiet',quiet);
 if(note)note.classList.toggle('nh-chat-status-quiet',note.textContent.trim()===t);
 const warning=/reconect|sem internet|conexão instável|falha/i.test(t);
 hint.textContent=warning?'Conexão instável':'Conversa privada';
}
function panel(open,focus=false){
 tools.hidden=!open;toolsButton.setAttribute('aria-expanded',String(open));
 if(open&&focus)tools.querySelector('input')?.focus({preventScroll:true});
}
toolsButton.addEventListener('click',()=>panel(tools.hidden,true));
function updateComposer(){
 form.classList.toggle('nh-chat-has-content',!!input.value.trim()||!!(attachment&&!attachment.hidden)||send.disabled);
 if(!chat.hidden&&input.getClientRects().length){
  input.style.height='auto';
  input.style.height=Math.min(104,Math.max(44,input.scrollHeight))+'px';
 }
}
if(mic){form.append(mic);form.classList.add('nh-chat-has-mic')}
const viewport=document.createElement('div');viewport.className='nh-chat-viewport';
area.before(viewport);viewport.append(area);
const jump=document.createElement('button');jump.type='button';jump.className='nh-chat-jump';jump.hidden=true;jump.setAttribute('aria-label','Ir para a mensagem mais recente');jump.title='Mensagens recentes';
jump.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 10 6 6 6-6"/></svg>';
viewport.append(jump);
function updateJump(){jump.hidden=chat.hidden||area.scrollHeight-area.clientHeight-area.scrollTop<160}
jump.addEventListener('click',()=>area.scrollTo({top:area.scrollHeight,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
function refresh(){frame=0;updatePerson();updateStatus();updateComposer();updateJump()}
function queue(){if(!frame)frame=requestAnimationFrame(refresh)}
input.addEventListener('input',updateComposer);
area.addEventListener('scroll',updateJump,{passive:true});
new MutationObserver(()=>{if(chat.hidden)panel(false);queue()}).observe(chat,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(updateStatus).observe(status,{childList:true,characterData:true,subtree:true});
new MutationObserver(queue).observe(send,{attributes:true,attributeFilter:['disabled']});
if(attachment)new MutationObserver(queue).observe(attachment,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(queue).observe(area,{childList:true});
if('ResizeObserver'in window)new ResizeObserver(updateJump).observe(viewport);
window.addEventListener('nh-context',queue);
window.addEventListener('nh-sessao',queue);
window.addEventListener('nh-chat-sent',queue);
window.addEventListener('nh-chat-search-open',()=>panel(true));
window.addEventListener('resize',queue,{passive:true});
window.visualViewport?.addEventListener('resize',queue,{passive:true});
refresh();
})();
