(()=>{
'use strict';
const $=id=>document.getElementById(id),uid=()=>window.nhQuality?.context()?.userId;
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n};
const box=(...nodes)=>{const n=el('div',null,'cc-box');n.append(...nodes);return n};
const line=(...nodes)=>{const n=box(...nodes);n.className='cc-row';return n};
const label=t=>el('small',t),heading=t=>el('h3',t);
function fmt(d){
 const v=new Date(d),today=new Date(),yesterday=new Date();yesterday.setDate(today.getDate()-1);
 const day=v.toDateString()===today.toDateString()?'Hoje':v.toDateString()===yesterday.toDateString()?'Ontem':v.toLocaleDateString('pt-BR',{day:'numeric',month:'short'});
 return day+' · '+v.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
}
const money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const dlg=el('dialog');dlg.id='circulos';dlg.setAttribute('aria-labelledby','cc-title');
const title=el('h2','Círculos');title.id='cc-title';
const status=el('div','','cc-status');status.setAttribute('role','status');
const main=el('div',null,'cc-main'),nav=el('nav',null,'cc-nav'),foot=el('div',null,'cc-foot'),live=el('div',null,'cc-live');
const sheet=el('dialog');sheet.id='cc-sheet';sheet.setAttribute('aria-label','Ações do círculo');
document.body.append(dlg,sheet);
sheet.addEventListener('close',()=>{if(!sheet.open)sheet.replaceChildren()});
let channel,sequence=0,user,room,state={},tab='Início',version=0,epoch=0,tick,pending=false,cancelMic=()=>{},call,movie,reply,backlog=[],muted=false;
let chatLimit=30;
const urls=new Set(),shown=new Set();
function note(t){status.textContent=t||''}
function error(e){const msg=e?.message||'Tente novamente.';if(sheet.open)sheet.querySelector('[role=status]').textContent=msg;else note(msg)}
function button(t,fn,cls){
 const b=el('button',t,cls);b.type='button';
 b.onclick=async ev=>{if(b.disabled)return;b.disabled=true;note('');try{await fn(ev,b)}catch(e){error(e)}finally{b.disabled=false}};
 return b;
}
function field(name,type='text',value='',limit=120){
 const n=el(type==='area'?'textarea':'input');if(type!=='area')n.type=type;
 n.placeholder=name;n.setAttribute('aria-label',name);n.maxLength=limit;n.value=value;return n;
}
function select(name,options,selected){
 const n=el('select');n.setAttribute('aria-label',name);for(const [value,title] of options)n.add(new Option(title,value,false,selected===value));return n;
}
function labeled(t,n){const l=el('label',t);l.append(n);return l}
function modal(t,...nodes){
 const msg=el('p');msg.setAttribute('role','status');
 sheet.classList.remove('vn-sheet');sheet.setAttribute('aria-label',t);sheet.replaceChildren(line(heading(t),button('Fechar',()=>sheet.close())),...nodes,msg);
 if(!sheet.open)sheet.showModal();
}
function confirmDo(t,desc,fn){modal(t,el('p',desc),button('Confirmar',async()=>{await fn();sheet.close()},'primary'))}
function clean(){
 main.querySelectorAll('audio').forEach(a=>a.pause());
 for(const u of urls)URL.revokeObjectURL(u);urls.clear();
}
function stop(){
 info.close();clearInfo();seenId=firstUnread=null;badge.replaceChildren();$('im-style')?.remove();epoch++;version++;if(channel){db.removeChannel(channel);channel=null}clearInterval(tick);pending=false;stopCall();cancelMic();destroyMovie();clean();room=null;state={};reply=null;backlog=[];shown.clear();
 live.replaceChildren();main.replaceChildren();foot.replaceChildren();nav.replaceChildren();sheet.close();note('');
}
async function api(op,p={},id=room){
 const v=epoch;
 if(!user||uid()!==user)throw Error('Entre na sua conta.');
 const {data,error}=await db.rpc('nh_circulos',{op,p:{...p,room:id}});
 if(v!==epoch||uid()!==user)throw Error('A tela mudou.');
 if(error)throw Error(error.message);return data;
}
const back=button('‹ Voltar',()=>room?list():dlg.close()),close=button('Fechar',()=>dlg.close());
dlg.append(line(back,title,close),live,nav,status,main,foot);
dlg.addEventListener('close',()=>{if(!dlg.open){stop();user=null}});
window.addEventListener('nh-sessao',()=>{if(user&&uid()!==user){stop();dlg.close()}syncLaunch()});
window.addEventListener('pagehide',()=>{if(dlg.open){stop();dlg.close()}});
const launch=()=>{user=uid();if(!user)return;if(!dlg.open)dlg.showModal();return list()};
const menuBtn=button('Círculos',()=>{$('nh-clean-more').open=false;return launch()});
document.querySelector('#nh-clean-more .nh-clean-menu')?.prepend(menuBtn);
const icons={
 back:'M20 12H4m7-7-7 7 7 7',close:'M6 6l12 12M6 18 18 6',dots:'M12 5h.1M12 12h.1M12 19h.1',
 camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 clip:'M20 11 11 20a5.7 5.7 0 0 1-8-8l9-9a4 4 0 1 1 5.7 5.7l-9 9a2 2 0 1 1-2.8-2.8l8-8',
 mic:'M9 6a3 3 0 1 1 6 0v6a3 3 0 1 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v4',
 stop:'M6 6h12v12H6z',send:'m3 3 18 9-18 9 4-9-4-9Zm4 9h14',
 call:'M7 3H4a1 1 0 0 0-1 1c0 9.4 7.6 17 17 17a1 1 0 0 0 1-1v-3l-5-2-1.7 2a14 14 0 0 1-7.6-7.6L9 7 7 3Z',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
 smile:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM8 14q4 5 8 0M9 9h.1M15 9h.1',
 down:'m6 10 6 6 6-6'
};
function glyph(b,key,t){
 b.title=t;b.setAttribute('aria-label',t);b.classList.add('im-icon');
 b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(key==='dots'?3.5:1.9)+'"><path d="'+icons[key]+'"/></svg>';return b
}
const icon=(key,t,fn)=>glyph(button('',fn),key,t);
const privateChat=$('janela-chat'),launcher=$('abrir-chat');
const skin=key=>{document.documentElement.dataset.im=key;try{localStorage.setItem('nh-im',key)}catch{}};
let saved;try{saved=localStorage.getItem('nh-im')}catch{}
skin(['blue','dark'].includes(saved)?'dark':'light');
const chatBtn=icon('back','Voltar às conversas',()=>{$('chat-fechar').click();return launch()});
const strip=line(chatBtn);strip.id='cc-strip';$('chat-cabecalho').prepend(strip);
launcher.addEventListener('click',ev=>{
 if(!ev.isTrusted||!privateChat.hidden||!uid()||window.nhQuality.context().modo!=='casal')return;
 ev.preventDefault();ev.stopImmediatePropagation();launch().catch(error);
},true);
function emojiPicker(input){
 const grid=box();grid.className='im-emoji';
 for(const em of ['❤️','🥰','😂','😍','😘','🥹','😊','😁','😅','🤣','😎','😢','🤔','😉','😮','😴','🤗','🙏','👍','👏','🫶','💋','🔥','🎉','💕','✨','🌹','💍','🤍','💜']){
  grid.append(button(em,()=>{
   if(input.disabled||input.value.length+em.length>input.maxLength)return;
   input.setRangeText(em,input.selectionStart,input.selectionEnd,'end');sheet.close();input.focus();input.dispatchEvent(new Event('input',{bubbles:true}))
  }))
 }
 modal('Emojis',grid);
}
$('chat-rodape').prepend(icon('smile','Emojis',()=>emojiPicker($('chat-texto-enviar'))));
const ui=window.nhConversation;
const stars=()=>ui.flags(user,'group:'+room);
function locate(id){
 let row=[...main.querySelectorAll('[data-post]')].find(n=>JSON.parse(n.dataset.post)[0]===id);
 if(!row&&posts(['msg','photo','audio','video']).some(m=>m.id===id)){
  chatLimit=Infinity;chatFeed();row=[...main.querySelectorAll('[data-post]')].find(n=>JSON.parse(n.dataset.post)[0]===id)
 }
 if(row)ui.jump(row);else note('Carregue as mensagens anteriores para ver a original.')
}
function bindGestures(area,selector,onReply,onOptions){
 let start,hold;
 function reset(){clearTimeout(hold);if(start?.b){start.b.style.translate='';start.b.classList.remove('im-swipe')}start=null}
 area.addEventListener('touchstart',e=>{
  reset();const b=e.target.closest(selector);
  if(!b||e.touches.length!==1||e.target.closest('button,input,a,video,audio'))return;
  const t=e.touches[0];start={b,x:t.clientX,y:t.clientY};
  hold=setTimeout(()=>{reset();if(b.isConnected)onOptions(b)},490);
 },{passive:true});
 area.addEventListener('touchmove',e=>{
  if(!start)return;
  const t=e.touches[0];if(e.touches.length!==1||Math.abs(t.clientY-start.y)>25)return reset();
  const dx=t.clientX-start.x;
  if(dx>8||start.b.style.translate){start.b.style.translate=Math.min(65,Math.max(0,dx))+'px';start.b.classList.toggle('im-swipe',dx>56)}
  if(Math.abs(t.clientX-start.x)>8||Math.abs(t.clientY-start.y)>8)clearTimeout(hold)
 },{passive:true});
 area.addEventListener('touchcancel',reset,{passive:true});
 area.addEventListener('touchend',e=>{
  const a=start;reset();if(!a||!a.b.isConnected)return;
  const t=e.changedTouches[0];if(t.clientX-a.x>56&&Math.abs(t.clientY-a.y)<25)onReply(a.b);
 },{passive:true});
 area.addEventListener('contextmenu',e=>{
  const b=e.target.closest(selector);if(!b||e.target.closest('button,a,video,audio'))return;
  e.preventDefault();reset();onOptions(b)
 })
}
bindGestures($('chat-mensagens'),'.chat-linha',n=>window.nhChat.replyTo(n.dataset.chatId),n=>n.querySelector('.nh-chat-message-menu')?.click());
bindGestures(main,'.cc-bubble',n=>n.respond(),n=>n.options());
const toolbar=line(icon('search','Buscar no grupo',()=>{
 const q=field('Pesquisar nas mensagens carregadas','search'),results=box();
 q.oninput=()=>{
  results.replaceChildren();
  const term=q.value.trim().toLowerCase();if(!term)return;
  for(const p of posts(['msg','photo','audio','video']).reverse().filter(p=>(p.body||'').toLowerCase().includes(term)).slice(0,40)){
   results.append(button(p.nick+' · '+p.body.slice(0,90),()=>{sheet.close();chatLimit=Infinity;chatFeed();const target=[...main.querySelectorAll('[data-post]')].find(n=>JSON.parse(n.dataset.post)[0]===p.id);target?.scrollIntoView({block:'center'});target?.animate?.([{opacity:.35},{opacity:1}],450)}))
  }
  if(!results.childNodes.length)results.append(label('Nenhum resultado'))
 };modal('Buscar na conversa',q,button('★ Favoritas',()=>{
  const list=box(),saved=stars();
  for(const p of posts(['msg','photo','audio','video']).reverse().filter(x=>saved.has(x.id)))
   list.append(button(p.nick+' · '+(p.body||'Mídia').slice(0,90),()=>{sheet.close();locate(p.id)}));
  if(!list.childElementCount)list.append(label('Nenhuma favorita nas mensagens carregadas.'));
  modal('Favoritas neste navegador',list)
 }),results);q.focus()
}),icon('call','Chamada em grupo',()=>modal('Chamada em grupo',callButtons())),icon('dots','Opções do grupo',()=>navigate('Início')));
toolbar.id='im-toolbar';title.after(toolbar);
const badge=el('span','','im-avatar');title.before(badge);
const info=el('dialog');info.id='im-info';info.setAttribute('aria-label','Dados do grupo');dlg.append(info);
function clearInfo(){
 for(const n of info.querySelectorAll('img,video'))if(urls.delete(n.src))URL.revokeObjectURL(n.src);
 info.replaceChildren()
}
info.onclose=()=>{if(!info.open){clearInfo();markSeen()}};
info.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.isComposing){e.preventDefault();info.close()}});
function groupInfo(section='Membros'){
 if(tab!=='Chat'||!room)return;
 clearInfo();
 const g=state.group,avatar=el('span',g.cover?'':g.title[0],'im-avatar');
 if(g.cover)avatar.append(media(g.cover,'photo'));
 const go=t=>{info.close();navigate(t)};
 const count=state.members.length;
 const head=line(icon('back','Voltar ao chat',()=>info.close()),heading('Dados do grupo'));
 const actions=line(button('Ligar',()=>modal('Chamada em grupo',callButtons())),button('Pesquisar',()=>{info.close();toolbar.firstChild.click()}),button('Atividades',()=>go('Início')));
 const tabs=line();tabs.className='im-tabs';
 for(const t of ['Membros','Mídias','Configurações']){
  const b=button(t,()=>groupInfo(t));b.setAttribute('aria-pressed',String(t===section));tabs.append(b)
 }
 info.append(head,avatar,heading(g.title),label('Grupo · '+count+(count===1?' membro':' membros')),actions,tabs);
 if(section==='Membros'){
  if(admin())info.append(button('+ Adicionar membros',()=>{
   modal('Adicionar membros',label('Convide uma pessoa por vez. Cada participante entra com a própria conta e escolhe seu apelido.'),
    button('Convidar por ID',()=>searchPerson(room),'primary'),button('Convites por ID enviados',pendingSent),
    button('Convidar via link',async()=>{const {token}=await act('invite');invite(token)},'primary'),
    button('Gerenciar convites',()=>{sheet.close();go('Pessoas')}))
  },'im-add'));
  const q=field('Pesquisar membros','search'),list=el('div'),empty=label('Nenhum membro encontrado');
  for(const m of [...state.members].sort((a,b)=>Number(b.id===user)-Number(a.id===user))){
   const a=el('span',m.avatar?'':m.nick[0],'im-avatar');
   if(m.avatar)a.append(media(m.avatar,'photo'));
   const member=line(a,box(el('strong',m.id===user?'Você':m.nick),label(m.id===user?m.nick:m.online?'Online':'Ausente')),label(m.role==='member'?'':'Admin'));
   member.classList.add('im-member');list.append(member)
  }
  empty.hidden=true;q.oninput=()=>{
   for(const n of list.children)n.hidden=!n.textContent.toLowerCase().includes(q.value.toLowerCase().trim());
   empty.hidden=!!list.querySelector(':scope > :not([hidden])')
  };
  info.append(q,list,empty,button('Participantes e duplas',()=>go('Pessoas')))
 }else if(section==='Mídias'){
  const files=posts(['photo','video']).reverse(),grid=el('div',null,'im-media');
  for(const p of files.slice(0,12))grid.append(media(p.extra.file,p.kind));
  info.append(files.length?grid:label('Nenhuma foto ou vídeo ainda.'),button('Abrir álbum',()=>go('Álbum')))
 }else{
  info.append(button(muted?'Ativar avisos':'Silenciar avisos',()=>{
   muted=!muted;localStorage.setItem('cc-muted:'+user+room,muted?'1':'0');groupInfo(section)
  }),button('Perfil e ajustes do grupo',()=>go('Ajustes')),button('Participantes e permissões',()=>go('Pessoas')))
 }
 if(!info.open)info.showModal();info.scrollTop=0
}
for(const n of [title,badge]){
 n.onclick=()=>groupInfo();
 n.onkeydown=e=>{if(tab==='Chat'&&room&&['Enter',' '].includes(e.key)){e.preventDefault();groupInfo()}}
}
dlg.addEventListener('cancel',e=>{if(room&&!call){e.preventDefault();list().catch(error)}});
function seenMap(){
 try{return JSON.parse(localStorage.getItem('cc-seen:'+user))||{}}catch{return {}}
}
let seenId,firstUnread;
function markSeen(){
 if(!room||tab!=='Chat'||info.open||document.hidden||main.scrollHeight-main.scrollTop-main.clientHeight>90)return;
 const p=state.posts?.findLast(x=>['msg','photo','audio','video'].includes(x.kind));
 if(!p||seenId===p.id)return;
 seenId=p.id;
 try{
  const map=seenMap();delete map[room];map[room]=p.created;
  localStorage.setItem('cc-seen:'+user,JSON.stringify(Object.fromEntries(Object.entries(map).slice(-500))))
 }catch{}
}
main.addEventListener('scroll',markSeen,{passive:true});
document.addEventListener('visibilitychange',markSeen);
const jump=icon('down','Ir para mensagens recentes',()=>main.scrollTop=main.scrollHeight);jump.id='im-jump';jump.hidden=true;main.after(jump);
main.addEventListener('scroll',()=>{jump.hidden=dlg.dataset.view!=='chat'||main.scrollHeight-main.clientHeight-main.scrollTop<160},{passive:true});
function memberNames(){return state.members.map(m=>m.id===user?'Você':m.nick).join(', ')}
function display(view){
 dlg.dataset.view=view;nav.hidden=view!=='group';
 if(view==='chat'){title.tabIndex=0;title.setAttribute('role','button');title.title='Dados do grupo'}
 else{title.removeAttribute('tabindex');title.removeAttribute('role');title.removeAttribute('title')}jump.hidden=true;
 glyph(close,'close','Fechar');glyph(back,'back','Voltar às conversas');
 if(view==='chat'){
  badge.textContent=state.group.title.slice(0,1).toUpperCase();
  if(state.group.cover)badge.replaceChildren(media(state.group.cover,'photo'));
  title.dataset.count=memberNames()
 }
 else delete title.dataset.count
}
const solo=button('Círculos · Grupos e amigos',launch,'cc-launch');solo.id='cc-solo';$('modo-seletor').after(solo);
const home=button('Círculos',launch,'cc-launch');home.id='cc-home';document.querySelector('.nh-hp-heading')?.append(home);
function syncLaunch(){solo.hidden=!uid()||document.body.classList.contains('nh-clean-active')}
new MutationObserver(syncLaunch).observe(document.body,{attributes:true,attributeFilter:['class']});syncLaunch();
window.addEventListener('nh-sessao',e=>{if(e.detail&&inviteLink)setTimeout(()=>{if(uid()&&!dlg.open)launch().catch(error)},500)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&dlg.open&&room)refresh()});
const get=id=>state.members?.find(m=>m.id===id),name=id=>get(id)?.nick||'Ex-participante',self=()=>get(user),admin=()=>['owner','admin'].includes(self()?.role);
const paired=(m,key='pair')=>m?.[key]&&get(m[key])?.[key]===m.id?get(m[key]):null;
async function numberApi(op,p={}){
 const account=uid();
 if(!account)throw Error('Entre na sua conta.');
 const {data,error}=await db.rpc('nh_uid',{op,p});
 if(account!==uid())throw Error('Conta alterada.');
 if(error||!data||data.error)throw Error(error?.message||data?.error||'Não foi possível carregar o ID.');
 return data
}
function searchPerson(group=null){
 const input=field('ID da pessoa','text','',18),result=el('div',null,'uid-result');
 input.inputMode='numeric';input.autocomplete='off';
 const find=button('Buscar',async()=>{
  const number=input.value.trim().replace(/^#/,'');
  if(!/^[1-9][0-9]{0,17}$/.test(number))throw Error('Informe apenas o número do ID.');
  sheet.querySelector('[role=status]').textContent='';result.replaceChildren();
  const person=await numberApi('search',{number});
  if(!result.isConnected||input.value.trim().replace(/^#/,'')!==number)return;
  const name=person.name+' · ID '+person.number;
  result.append(heading(name));
  if(person.self){result.append(label('Este é o seu perfil.'));return}
  const send=button(group?'Convidar para o grupo':'Enviar pedido de namoro',async()=>{
   await numberApi(group?'invite':'couple',{number,room:group});
   if(!group)carregarPedidos().catch(()=>{});
   if(result.isConnected)modal('Convite enviado',label(group?'O convite para '+name+' vale por 48 horas. A pessoa entra quando aceitar.':'Aguarde a resposta de '+name+'. Você pode cancelar o pedido nas configurações.'))
  },'primary');
  result.append(label(group?'Grupo · '+state.group.title:'A história do casal começa quando a outra pessoa aceitar.'),send)
 },'primary');
 input.oninput=()=>result.replaceChildren();
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();find.click()}};
 modal(group?'Convidar por ID':'Buscar pessoa por ID',input,find,result);input.focus()
}
async function pendingSent(){
 const sent=await numberApi('sent',{room});
 modal('Convites por ID',...(sent.length?sent.map(i=>line(label('ID '+i.number),button('Cancelar convite',async()=>{
  await numberApi('cancel',{id:i.id});await pendingSent()
 }))):[label('Nenhum convite pendente.')]))
}
function reviewInvite(i){
 const nick=field('Seu apelido','text','',32);
 modal(i.title,label(i.sender+' · ID '+i.number+' convidou você para este grupo. Seu apelido ficará visível aos participantes.'),nick,
  button('Aceitar convite',async()=>{
   const data=await numberApi('accept',{id:i.id,nick:nick.value});
   sheet.close();if(!dlg.open){user=uid();dlg.showModal()}
   await enter(data.id,true,i.title);updateNumbers()
  },'primary'),button('Recusar convite',async()=>{
   await numberApi('decline',{id:i.id});sheet.close();updateNumbers()
  }))
}
const accountPanel=el('div',null,'uid-panel');
$('config-secao-conectar').querySelector('h2').after(accountPanel);
function renderNumbers(panel,data){
 const copy=button('Meu ID · '+data.number,async(e,b)=>{
  await navigator.clipboard.writeText(data.number);b.textContent='ID copiado · '+data.number
 });
 copy.title='Copiar meu ID';
 panel.replaceChildren(line(copy,button('Buscar por ID',()=>searchPerson())));
 for(const i of data.invites)panel.append(button('Convite · '+i.title+' — '+i.sender,()=>reviewInvite(i),'primary'))
}
let idSeq=0;
async function updateNumbers(){
 const seq=++idSeq,account=uid();if(!account)return;
 try{
  const data=await numberApi('me');
  if(seq!==idSeq||uid()!==account)return;
  renderNumbers(accountPanel,data);
  const inbox=$('uid-inbox');if(inbox)renderNumbers(inbox,data);
  for(const row of $('solicitacoes').children){
   const num=data.requests?.[row.dataset.request];
   if(num&&!row.querySelector('.uid-request'))row.prepend(el('small','ID '+num,'uid-request'))
  }
 }catch(e){
  if(seq!==idSeq||uid()!==account)return;
  for(const panel of [accountPanel,$('uid-inbox')])if(panel)panel.replaceChildren(button('Recarregar meu ID',updateNumbers))
 }
}
window.nhUpdateNumbers=updateNumbers;
window.addEventListener('nh-sessao',()=>{idSeq++;accountPanel.replaceChildren();if(sheet.open)sheet.close()});
if(uid())updateNumbers();
function create(){
 const nick=field('Seu apelido','text','',32),title=field('Nome do círculo','text','',48);
 modal('Criar círculo',labeled('Nome do círculo',title),labeled('Seu apelido no grupo',nick),label('Só entra quem aceitar um convite. Fotos e conversas privadas permanecem separadas.'),
 button('Criar grupo',async()=>{const g=await api('create',{nick:nick.value,text:title.value});await enter(g.id)},'primary'));
}
function join(){
 const code=field('Código de convite'),nick=field('Seu apelido','text','',32);
 modal('Entrar por convite',code,button('Ver convite',async()=>{
  const token=code.value.trim().split('#circulo=').pop();
  if(!/^[a-f0-9-]{36}$/i.test(token))throw Error('Cole um código de convite válido.');
  const g=await api('preview',{token});
  modal(g.title,labeled('Seu apelido no grupo',nick),label('Seu apelido e sua presença ficarão visíveis para os participantes. Seu par precisa de um convite próprio.'),
   button('Aceitar convite',async()=>{const g=await api('join',{nick:nick.value,token});await enter(g.id)},'primary'));
 },'primary'));
 if(inviteLink)code.value=inviteLink;
}
let inviteLink=location.hash.startsWith('#circulo=')?location.hash.slice(9):'';
if(inviteLink){sessionStorage.setItem('nhPendingCircle',inviteLink);history.replaceState(history.state,'',location.pathname+location.search)}
inviteLink=inviteLink||sessionStorage.getItem('nhPendingCircle')||'';
async function list(){
 stop();display('inbox');title.textContent='Conversas';back.hidden=true;dlg.dataset.theme='rosa';
 const q=field('Pesquisar conversas','search'),filters=line(),cards=box(),empty=label('Nenhuma conversa encontrada.'),loading=label('Buscando grupos…');
 const view=select('Visual do chat',[['light','Claro'],['dark','Escuro']],document.documentElement.dataset.im);
 view.onchange=()=>skin(view.value);view.id='im-style';title.after(view);
 q.className='im-search';cards.className='im-list';filters.className='im-filters';
 let filter='Todas';
 const pins=ui.flags(user,'pins'),archive=ui.flags(user,'archive'),favorites=ui.flags(user,'favorites');
 function arrange(){
  for(const b of cards.children){
   const id=b.dataset.thread,marks=b.querySelector('.im-marks');
   b.dataset.pinned=Number(pins.has(id));
   marks.textContent=(pins.has(id)?'Fixada ':'')+(favorites.has(id)?'★':'');
   marks.hidden=!marks.textContent
  }
  cards.append(...[...cards.children].sort((a,b)=>b.dataset.pinned-a.dataset.pinned||b.dataset.time-a.dataset.time));apply()
 }
 function options(b,name){
  const id=b.dataset.thread;
  const item=(store,on,off)=>button(store.has(id)?off:on,()=>{
   if(!store.toggle(id))throw Error('Não foi possível salvar neste navegador.');
   sheet.close();arrange()
  });
  modal(name,label('Organizar neste navegador'),item(pins,'Fixar conversa','Desafixar conversa'),item(favorites,'Adicionar aos favoritos','Remover dos favoritos'),item(archive,'Arquivar conversa','Desarquivar conversa'))
 }

 function apply(){
  let count=0;
  for(const b of cards.children){b.hidden=(filter==='Arquivadas'?!archive.has(b.dataset.thread):archive.has(b.dataset.thread)||(
   filter==='Favoritas'?!favorites.has(b.dataset.thread):filter==='Não lidas'?!Number(b.dataset.unread):filter!=='Todas'&&b.dataset.type!==filter))||!b.textContent.toLowerCase().includes(q.value.trim().toLowerCase());if(!b.hidden)count++}
  empty.hidden=count>0||!loading.hidden;
  for(const b of filters.children)b.setAttribute('aria-pressed',String(b.textContent===filter))
 }
 q.oninput=apply;
 for(const t of ['Todas','Não lidas','Favoritas','Grupos','Privadas','Arquivadas'])filters.append(button(t,()=>{filter=t;apply()}));
 const panel=el('div',null,'uid-panel');panel.id='uid-inbox';
 main.append(q,filters,panel,cards,loading,empty,line(button('+ Criar círculo',create,'primary'),button('Usar convite',join)));
 updateNumbers();
 function add(name,preview,meta,type,fn,avatar,metaData={}){
  const b=button('',fn,'im-thread'),a=el('span',null,'im-avatar');
  if(avatar)a.append(avatar);else a.textContent=name.slice(0,1).toUpperCase();
  const {sent,unread}=metaData,stamp=sent?fmt(sent).split(' · '):null;
  const side=box(label(stamp?(stamp[0]==='Hoje'?stamp[1]:stamp[0]):meta));
  side.className='im-side';if(unread)side.append(el('span',String(unread),'im-counter'));
  b.dataset.unread=unread||0;b.dataset.type=type;b.dataset.time=Date.parse(sent)||0;
  b.dataset.thread=type+':'+(type==='Grupos'?metaData.id:ctx.storyId);
  side.append(el('span','','im-marks'));
  let timer,pressed=false;
  const cancel=()=>clearTimeout(timer);
  b.onpointerdown=e=>{pressed=false;cancel();if(e.button===0)timer=setTimeout(()=>{if(!b.isConnected||!dlg.open||sheet.open)return;pressed=true;options(b,name)},500)};
  b.onpointerup=b.onpointercancel=b.onpointerleave=cancel;
  b.onpointermove=e=>{if(Math.abs(e.movementX)+Math.abs(e.movementY)>6)cancel()};
  b.oncontextmenu=e=>{e.preventDefault();cancel();if(!sheet.open)options(b,name)};
  b.addEventListener('click',e=>{if(pressed||sheet.open){e.stopImmediatePropagation();pressed=false}},true);
  b.onkeydown=e=>{if(e.key==='F10'&&e.shiftKey){e.preventDefault();options(b,name)}};
  b.append(a,box(el('strong',name),el('span',preview)),side);cards.append(b)
 }
 const ctx=window.nhQuality.context();
 if(ctx.modo==='casal'&&ctx.storyId){
  const partner=historiaAtual?.parceiro_nome||'Meu amor';
  add(partner,window.nhChat?.preview?.()||'Conversa privada','Casal','Privadas',()=>{
   if(ctx.storyId!==window.nhQuality.context().storyId)return list();
   dlg.close();if(privateChat.hidden)launcher.click()
  },window.nhProfilePhotos?.avatar(historiaAtual?.parceiro_id,partner),window.nhChat?.summary?.())
 }
 arrange();
 let groups;
 try{groups=await api('list',{seen:seenMap()})}catch(e){loading.textContent='Falha ao carregar os grupos.';loading.after(button('Tentar de novo',list));throw e}
 loading.hidden=true;
 for(const g of groups||[])add(g.title,(g.sender?g.sender+': ':'')+(g.last||'Iniciar conversa'),g.count+(g.count===1?' pessoa':' pessoas'),'Grupos',()=>enter(g.id,true,g.title,g.unread),g.cover?media(g.cover,'photo'):null,g);
 arrange();
 if(inviteLink){join();sessionStorage.removeItem('nhPendingCircle');inviteLink=''}
}
const sections=['Início','Chat','Álbum','Agenda','Enquetes','Gastos','Jogos','Vila','Cinema','Playlist','Pessoas','Ajustes'];
async function enter(id,direct=false,roomTitle='Grupo',unread=0){
 stop();display('group');room=id;title.textContent=roomTitle;back.hidden=false;
 const v=epoch;
 main.append(box(heading('Abrindo grupo…'),label('Carregando participantes e mensagens…')));
 try{muted=localStorage.getItem('cc-muted:'+user+id)==='1'}catch{muted=false}
 nav.hidden=true;
 for(const t of sections)nav.append(button(t,()=>navigate(t)));
 tab='Início';
 await refresh(true,direct,unread);
 if(v!==epoch||room!==id||!state.group)return;
 tick=setInterval(()=>{if(!document.hidden)refresh()},4500);
 try{
  channel=db.channel('cc-'+id).on('postgres_changes',{event:'UPDATE',schema:'public',table:'nh_circulos_rev',filter:'room=eq.'+id},()=>{if(v===epoch&&room===id)refresh()}).subscribe();
 }catch{note('Atualizando o grupo a cada poucos segundos.')}
}
async function loadRoom(){
 let timer;
 try{
  return await Promise.race([api('read',{rev:null}),new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(Error('A conexão demorou demais.')),10000)
  })])
 }finally{clearTimeout(timer)}
}
function navigate(t){
 if(!state.group)return;
 if(!firstUnread||t!=='Chat'){chatLimit=30;firstUnread=null}cancelMic();if(tab==='Cinema')destroyMovie();tab=t;clean();display(t==='Chat'?'chat':'group');version++;reply=null;backlog=[];foot.replaceChildren();main.replaceChildren();note('');
 nav.querySelector('[aria-current=page]')?.removeAttribute('aria-current');
 const active=nav.children[sections.indexOf(t)];
 active.setAttribute('aria-current','page');
 active.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
 draw();main.scrollTop=t==='Chat'?main.scrollHeight:0;
 main.querySelector('.im-unread')?.scrollIntoView({block:'start',behavior:'instant'});markSeen();
}
// Ignore unrelated changes (including movement) while a section is in use.
function viewKey(s){
 const members=s.members,role=members.find(m=>m.id===user)?.role,g=s.group;
 const items=(...types)=>s.posts.filter(p=>types.includes(p.kind));
 const names=()=>members.map(m=>[m.id,m.nick]);
 switch(tab){
  case 'Chat':return JSON.stringify([role,items('msg','audio','photo','video')]);
  case 'Início':return JSON.stringify([g.title,g.cover,g.pet,g.care,g.game?.kind,members.length,members.filter(m=>m.online).length,members.filter(m=>m.call).length,items('msg','audio','photo','video').at(-1)?.id,items('photo','video').length,items('event').map(p=>p.id)]);
  case 'Vila':return JSON.stringify([g.pet,g.care,items('visit'),members.map(m=>[m.id,m.nick,m.online,m.pair,m.decor,m.pet,m.visits,m.points])]);
  case 'Pessoas':return JSON.stringify([s.invites,members.map(m=>[m.id,m.nick,m.avatar,m.online,m.role,m.spot,m.pair,m.team])]);
  case 'Jogos':return JSON.stringify([role,names(),s.rev]);
  case 'Álbum':return JSON.stringify([role,items('photo','video')]);
  default:return JSON.stringify([role,names(),items(({Agenda:'event',Enquetes:'poll',Gastos:'expense',Playlist:'song'})[tab])]);
 }
}
async function refresh(first=false,direct=false,unread=0){
 if(!room||pending&&!first)return;
 const id=room,v=epoch,seq=++sequence,opening=!state.group;pending=true;
 try{
  const next=state.group?await api('read',{rev:first?null:state.rev}):await loadRoom();
  if(id!==room||v!==epoch||seq!==sequence)return;
  const old=state,initial=!old.group;
  if(!next||!Array.isArray(next.members)||initial&&(!next.group||!Array.isArray(next.posts)))throw Error('Resposta incompleta. Tente outra vez.');
  state={...old,...next};
  if(!self())throw Error('Sem acesso a este círculo.');
  if(title.textContent!==state.group.title)title.textContent=state.group.title;
  if(dlg.dataset.theme!==state.group.theme)dlg.dataset.theme=state.group.theme;
  const last=state.posts.filter(p=>['msg','photo','audio','video'].includes(p.kind)).at(-1);
  if(last&&!shown.has(last.id)&&last.author!==user&&!muted&&!initial&&tab!=='Chat')note('Nova mensagem de '+last.nick+' · Abra o chat');
  if(last)shown.add(last.id);
  if(initial){
   if(direct&&unread>0){
    const incoming=posts(['msg','audio','photo','video']).filter(p=>p.author!==user);
    firstUnread=incoming.slice(-unread)[0]?.id;
    chatLimit=Math.max(30,state.posts.length)
   }
   navigate(direct?'Chat':'Início');
   return
  }
  if(tab==='Cinema'){syncMovie();return}
  if(tab==='Chat'){title.dataset.count=memberNames();if(next.group&&viewKey(old)!==viewKey(state))chatFeed();markSeen();return}
  if(tab==='Ajustes'||(tab==='Jogos'&&main.querySelector('canvas')&&!state.group.game?.closed&&old.group.game?.id===state.group.game?.id))return;
  if(viewKey(old)!==viewKey(state)){
   const y=main.scrollTop;clean();draw();main.scrollTop=y;
  }else if(tab==='Vila')updatePins();
 }catch(e){
  if(v!==epoch)return;
  if(/Sessão encerrada|segundo fator/.test(e.message)){stop();title.textContent='Círculos';back.hidden=true;note(e.message+' Entre novamente.')}
  else if(/Sem acesso/.test(e.message)){try{await list();note('Você não participa mais desse círculo.')}catch(err){error(err)}}
  else if(!state.group||opening){
   const name=title.textContent;state={};nav.hidden=true;foot.replaceChildren();display('group');nav.hidden=true;
   main.replaceChildren(box(heading('O grupo não abriu'),label(e.message||'Verifique a conexão.'),button('Tentar novamente',()=>enter(id,direct,name,unread),'primary'),button('Voltar à lista',list)))
  }else note('Não foi possível atualizar. '+e.message);
 }finally{if(v===epoch&&seq===sequence)pending=false}
}
async function act(op,p={}){
 const result=await api(op,p);sheet.close();await refresh(true);return result;
}
const posts=k=>[...backlog,...state.posts].filter(p=>k.includes(p.kind)).sort((a,b)=>a.created.localeCompare(b.created));
function draw(){
 main.replaceChildren();
 const g=state.group;
 if(tab==='Início'){
  const hero=box(heading(g.title),label(state.members.length+(state.members.length===1?' participante · ':' participantes · ')+state.members.filter(m=>m.online).length+' online'));
  hero.className='cc-hero';if(g.cover)hero.prepend(media(g.cover,'photo'));
  const grid=box();grid.className='cc-grid';
  const dates=posts(['event']).filter(p=>new Date(p.extra.date)>new Date()).sort((a,b)=>a.extra.date.localeCompare(b.extra.date));
  const last=posts(['msg','photo','audio','video']).at(-1);
  const summaries=[last?last.nick+' · '+(last.body||'Mídia'):'Iniciar conversa',posts(['photo','video']).length+' mídias',dates.length?fmt(dates[0].extra.date):'Marcar encontro','Decidir em grupo','Dividir a conta',g.game?.kind||'12 modalidades',g.pet+' · Nível '+(1+Math.floor(g.care/10)),'Assistir juntos','Músicas da turma','Convites e duplas','Perfil e aparência'];
  sections.slice(1).forEach((t,i)=>{const b=button('',()=>navigate(t));const icon=el('span',null,'nh-ui-icon');icon.dataset.icon=['chat','galeria','planner','mensagem','plan','jogos','pet','cinema','musica','invite','perfil'][i];b.append(icon,el('strong',t),label(summaries[i]));grid.append(b)});
  main.append(hero);
  if(!last)main.append(button('Enviar a primeira mensagem',()=>navigate('Chat'),'primary'));
  main.append(callButtons(),grid);
 }else if(tab==='Pessoas')people();
 else if(tab==='Ajustes')settings();
 else if(tab==='Chat')chat();
 else if(tab==='Vila')village();
 else if(tab==='Jogos')games();
 else if(tab==='Cinema')cinema();
 else board();
}
function people(){
 main.append(heading('Participantes'),label('Escolham um ao outro para aparecer como casal ou dupla. A dupla de jogo termina ao revelar a rodada.'));
 if(admin()){
  main.append(line(button('Convidar por ID',()=>searchPerson(room)),button('Convites por ID enviados',pendingSent)));
  main.append(button('+ Gerar convite',async()=>{const {token}=await act('invite');invite(token)},'primary'));
  for(const token of state.invites||[])main.append(line(button('Convite '+token.slice(0,6),()=>invite(token)),button('Revogar',()=>act('revoke',{token}))));
 }
 for(const m of state.members){
  const tile=box(heading(m.nick+(m.id===user?' · você':'')),label((m.online?'Online':'Ausente')+' · '+({owner:'Responsável',admin:'Admin',member:'Membro'}[m.role])));
  if(m.avatar)tile.prepend(media(m.avatar,'photo','cc-avatar'));
  if(paired(m))tile.append(label('Casal com '+paired(m).nick));
  if(paired(m,'team'))tile.append(label('Em dupla com '+paired(m,'team').nick));
  if(m.spot&&new Date(m.spot.end)>new Date()){
   const link=external('Local aproximado até '+fmt(m.spot.end),'https://www.openstreetmap.org/?mlat='+m.spot.lat+'&mlon='+m.spot.lng);tile.append(link);
  }
  if(m.id!==user){
   for(const [key,n] of [['pair','casal'],['team','dupla']]){
    const active=self()[key]===m.id;
    tile.append(button(active?'Desfazer '+n:m[key]===user?'Aceitar '+n:'Convidar para '+n,()=>confirmDo('Vínculo de '+n,active?'Desfazer vínculo com '+m.nick+'?':'Vincular seu perfil a '+m.nick+' neste grupo? Substitui sua escolha anterior.',()=>act(key,{target:active?null:m.id}))));
   }
   if(self().role==='owner')tile.append(line(button(m.role==='admin'?'Retirar admin':'Tornar admin',()=>act('role',{target:m.id,kind:m.role==='admin'?'member':'admin'})),button('Transferir grupo',()=>confirmDo('Transferir grupo','Entregar a administração a '+m.nick+'?',()=>act('role',{target:m.id,kind:'owner'})))));
   if(admin()&&(m.role==='member'||self().role==='owner'))tile.append(button('Remover',()=>confirmDo('Remover participante','Remover '+m.nick+' e revogar convites pendentes?',()=>act('remove',{target:m.id}))));
  }
  main.append(tile);
 }
 main.prepend(self().spot?button('Parar compartilhamento',()=>act('spot')):button('Compartilhar local',()=>confirmDo('Localização por 15 minutos','O grupo verá um ponto aproximado. Não há rastreamento contínuo. Pessoas podem salvar o ponto.',async()=>{
  const v=epoch,origin=sheet.firstChild,loc=await new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(ok,no,{timeout:10000,maximumAge:0}));
  if(v===epoch&&sheet.open&&origin===sheet.firstChild)await act('spot',{lat:+loc.coords.latitude.toFixed(3),lng:+loc.coords.longitude.toFixed(3)});
 })));
}
function invite(token){
 const copy=field('Link de convite','text',location.origin+location.pathname+'#circulo='+token,500);copy.readOnly=true;
 modal('Convite individual',label('Vale por 48 horas e pode ser usado uma vez. Envie um por pessoa.'),copy,button('Copiar link',async(e,b)=>{copy.select();await navigator.clipboard.writeText(copy.value);b.textContent='Copiado'}),button('Copiar código',async(e,b)=>{await navigator.clipboard.writeText(token);b.textContent='Copiado'}));
 if(navigator.share)sheet.append(button('Compartilhar link',async()=>{try{await navigator.share({title:state.group.title,url:copy.value})}catch(e){if(e.name!=='AbortError')throw e}}));
}
function settings(){
 const m=self(),g=state.group,nick=field('Apelido','text',m.nick,32),pet=field('Nome do visitante','text',m.pet||'',22),decor=select('Casa',[['rose','Rosa'],['lilac','Lavanda'],['sea','Azul'],['sun','Dourado']],m.decor),avatar=file('image/*');
 main.append(heading('Meu perfil neste círculo'),labeled('Apelido',nick),labeled('Foto pública no grupo',avatar),labeled('Pet visitante · opcional',pet),labeled('Cor da casa',decor),button('Salvar perfil',async()=>{await act('profile',{nick:nick.value,pet:pet.value,decor:decor.value,file:await imageFile(avatar)});navigate('Ajustes');note('Perfil atualizado')},'primary'),
 button(muted?'Ativar avisos neste círculo':'Silenciar avisos neste círculo',()=>{muted=!muted;localStorage.setItem('cc-muted:'+user+room,muted?'1':'0');navigate(tab)}));
 if(admin()){
  const title=field('Grupo','text',g.title,48),theme=select('Tema',[['rosa','Rosa'],['uva','Ameixa'],['mar','Oceano'],['sol','Pôr do sol']],g.theme),cover=file('image/*'),mascot=field('Pet','text',g.pet,22);
  main.append(heading('Personalizar grupo'),title,theme,labeled('Foto de capa',cover),labeled('Pet coletivo',mascot),button('Salvar grupo',async()=>{await act('settings',{text:title.value,theme:theme.value,pet:mascot.value,file:await imageFile(cover)});navigate(tab);note('Grupo atualizado')}));
 }
 if(m.role!=='owner'||state.members.length===1)main.append(button(m.role==='owner'?'Excluir círculo vazio':'Sair do grupo',()=>confirmDo('Confirmar saída','Você perderá acesso. As mensagens enviadas podem permanecer.',async()=>{await api(m.role==='owner'?'close':'leave');await list()})));
 else main.append(label('Para sair, transfira o grupo em Pessoas.'));
}
function file(accept){const f=field('Arquivo','file');f.accept=accept;return f}
async function upload(blob){
 if(!blob||blob.size>8388608)throw Error('Use arquivos de até 8 MB.');
 const id=room,v=epoch,key=id+'/'+user+'/'+crypto.randomUUID();
 const {error}=await db.storage.from('nh-circulos').upload(key,blob,{contentType:blob.type.split(';')[0],cacheControl:'0'});
 if(v!==epoch)throw Error('O círculo mudou.');if(error)throw error;return key;
}
const jpeg=c=>new Promise(ok=>c.toBlob(ok,'image/jpeg',.84));
async function imageFile(input){
 const f=input.files[0];if(!f)return;
 const v=epoch,im=await createImageBitmap(f),scale=Math.min(1,1600/Math.max(im.width,im.height)),c=el('canvas');
 c.width=Math.max(1,im.width*scale);c.height=Math.max(1,im.height*scale);c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close();
 const blob=await jpeg(c);if(v!==epoch)throw Error('O círculo mudou.');return upload(blob)
}
function media(path,k,cls){
 if(k==='audio'){
  const v=epoch;
  const player=ui.player(async()=>{
   const {data,error}=await db.storage.from('nh-circulos').download(path);
   if(error||!data||v!==epoch||!player.isConnected)throw Error();
   const url=URL.createObjectURL(data);urls.add(url);return {url,blob:data}
  });return player
 }
 const n=el(k==='photo'?'img':k,null,cls||'cc-media');if(k==='photo'){n.alt='Imagem do círculo';n.loading='lazy';n.decoding='async'}else{n.controls=true;n.preload='metadata';n.playsInline=true}
 const v=epoch;
 const fetchMedia=async()=>{
  const {data,error}=await db.storage.from('nh-circulos').download(path);
  if(!n.isConnected||v!==epoch)return;
  if(error){n.replaceWith(button('Tentar carregar mídia',(_,b)=>b.replaceWith(media(path,k,cls))));return}
  const u=URL.createObjectURL(data);urls.add(u);n.src=u;
 };
 const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();fetchMedia().catch(error)}});
 observer.observe(n);return n;
}
function external(t,url){const a=el('a',t);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function attach(camera=false){
 const f=file('image/*,video/mp4,video/webm'),caption=field('Legenda opcional');
 if(camera===true){f.accept='image/*';f.capture='environment'}
 modal('Enviar ao grupo',label('Fotos e vídeos também aparecem no álbum. Até 8 MB.'),f,caption,button('Compartilhar',async()=>{
  const item=f.files[0];if(!item)throw Error('Escolha uma foto ou um vídeo.');
  const video=item.type.startsWith('video/');
  await act('post',{kind:video?'video':'photo',file:video?await upload(item):await imageFile(f),text:caption.value,target:reply});reply=null;resetReply()
 },'primary'));
 if(camera===true||camera==='gallery')f.click();
}
function attachments(){
 window.nhAttachments(sheet,[
  ['gallery','Galeria',()=>attach('gallery')],['camera','Câmera',()=>attach(true)],
  ['poll','Enquete',()=>{navigate('Enquetes');newPost('poll')}],
  ['event','Evento',()=>{navigate('Agenda');newPost('event')}]
 ]);
}
function resetReply(){
 const n=foot.querySelector('.cc-reply');if(!n)return;n.replaceChildren();n.hidden=!reply;
 if(reply){
  const p=posts(['msg','photo','audio','video']).find(p=>p.id===reply);
  n.append(label((p?.nick||'Resposta')+' · '+(p?.body||'Mídia').slice(0,75)),button('Cancelar',()=>{reply=null;resetReply()}))
 }
}
function deleteButton(p){
 return button('Excluir',()=>confirmDo('Excluir publicação','Remover do grupo?',async()=>{
  await act('delete',{target:p.id});backlog=backlog.filter(x=>x.id!==p.id);
  if(p.author===user&&p.extra.file)await db.storage.from('nh-circulos').remove([p.extra.file]);
  if(tab==='Chat')chatFeed();else draw();
 }));
}
function older(k){
 const rows=posts([k]);if(rows.length<50)return el('span');
 return button('Anteriores · '+({msg:'textos',audio:'áudios',photo:'fotos',video:'vídeos'}[k]||'ver mais'),async()=>{
  const prev=await api('history',{kind:k,before:rows[0].created});
  if(tab==='Chat')chatLimit+=prev.length;backlog.push(...prev);if(!prev.length)note('Início do histórico.');
  if(tab==='Chat')chatFeed();else draw();
 });
}
function chat(){
 const input=field('Mensagem para o grupo','area','',1800);input.rows=1;
 const send=button('Enviar',async()=>{
  const text=input.value.trim();if(!text)return;
  await act('post',{text,kind:'msg',target:reply});if(input.value.trim()===text){input.value='';syncInput()}
  reply=null;resetReply();main.scrollTop=main.scrollHeight;input.focus();
 },'primary');
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();send.click()}};
 const ref=line();ref.classList.add('cc-reply');ref.hidden=true;
 const camera=icon('camera','Tirar foto',()=>attach(true));
 const voice=icon('mic','Gravar áudio',null);glyph(send,'send','Enviar');voice.classList.add('primary');
 function syncInput(){
  send.hidden=!input.value.trim();voice.hidden=camera.hidden=!send.hidden;
  input.style.height='auto';input.style.height=Math.min(104,input.scrollHeight)+'px'
 }
 input.oninput=syncInput;
 const composer=line(icon('smile','Emojis',()=>emojiPicker(input)),input,icon('clip','Anexar',attachments),camera,voice,send);
 composer.classList.add('im-composer');const panel=el('section');panel.hidden=true;
 foot.append(ref,composer,panel);syncInput();
 const current=room;let fileKey,target;
 cancelMic=window.nhVoice({
  mic:voice,panel,limit:90000,notify:note,
  activate(){
   if(!dlg.open||room!==current)return false;
   fileKey=null;target=reply;note('');composer.hidden=true;panel.hidden=false;return true
  },
  valid:()=>dlg.open&&current===room&&panel.isConnected,
  clear(){composer.hidden=false;panel.hidden=true},
  async send(blob){
   fileKey??=await upload(blob);
   if(!panel.isConnected||current!==room)throw Error();
   await act('post',{kind:'audio',file:fileKey,target});
   if(panel.isConnected&&current===room){reply=null;resetReply();main.scrollTop=main.scrollHeight}
  }
 });
 chatFeed();main.scrollTop=main.scrollHeight;
}
function chatFeed(){
 const bottom=main.scrollHeight-main.scrollTop-main.clientHeight<90,oldY=main.scrollTop;
 const all=posts(['msg','audio','video','photo']),rows=all.slice(-chatLimit),existing=new Map([...main.querySelectorAll('[data-post]')].map(n=>[n.dataset.post,n]));
 const saved=stars();let previous;
 const nodes=[all.length>rows.length?button('Mostrar mensagens anteriores',()=>{
  const anchor=main.querySelector('[data-post]'),top=anchor.getBoundingClientRect().top;
  chatLimit+=30;chatFeed();main.scrollTop+=anchor.getBoundingClientRect().top-top;
 }):line(...['msg','audio','photo','video'].map(older))];
 if(!rows.length)nodes.push(box(heading('Ainda não há mensagens'),label('Escreva a primeira mensagem ou explore o grupo.'),button('Ver atividades do grupo',()=>navigate('Início'))));
 let day='';
 for(const p of rows){
  const stamp=fmt(p.created).split(' · ')[0];
  if(day!==stamp){day=stamp;nodes.push(el('span',day,'im-date'))}
  if(p.id===firstUnread)nodes.push(el('span','Mensagens não lidas','im-date im-unread'));
  const quote=p.extra.reply&&all.find(x=>x.id===p.extra.reply);
  const consecutive=previous?.author===p.author&&p.id!==firstUnread&&fmt(previous.created).split(' · ')[0]===stamp&&Date.parse(p.created)-Date.parse(previous.created)<180000;
  previous=p;
  const id=JSON.stringify([p.id,p.reactions,admin(),quote?.id,consecutive]),old=existing.get(id);if(old){nodes.push(old);continue}
  const b=box();if(p.author!==user&&!consecutive)b.append(el('strong',p.nick));b.dataset.post=id;b.className='cc-bubble';b.classList.toggle('im-starred',saved.has(p.id));b.classList.toggle('im-cont',!!consecutive);if(p.author===user)b.classList.add('mine');
  if(p.extra.reply){
   const q=el('blockquote');
   if(quote)q.append(el('strong',quote.author===user?'Você':quote.nick),el('span',(quote.body||'Mídia').slice(0,90)));
   else q.textContent='Mensagem fora da conversa atual';
   ui.quote(q,()=>locate(p.extra.reply));b.append(q)
  }
  if(p.extra.file)b.append(media(p.extra.file,p.kind));if(p.body)b.append(el('p',p.body));
  b.respond=()=>{sheet.close();reply=p.id;resetReply();foot.querySelector('textarea').focus()};
  b.options=()=>{
   const reactions=line(...['❤️','😂','👏',''].map(text=>button(text||'Remover',()=>act('react',{target:p.id,text}))));
   const actions=box(button('Responder',b.respond));
   if(p.body)actions.append(button('Copiar texto',async()=>{await navigator.clipboard.writeText(p.body);sheet.close()}));
   actions.append(button(stars().has(p.id)?'Remover dos favoritos':'Favoritar mensagem',()=>{
    if(!stars().toggle(p.id))throw Error('Não foi possível salvar neste navegador.');
    b.classList.toggle('im-starred',stars().has(p.id));sheet.close()
   }));
   if(admin()||p.author===user)actions.append(deleteButton(p));
   modal('Mensagem',label(p.body?.slice(0,100)||p.nick),reactions,actions)
  };
  const meta=line(label(Object.values(p.reactions).join(' ')),label(new Date(p.created).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})),icon('dots','Ações da mensagem',b.options));
  if(p.author===user){const check=el('span','✓');check.title='Enviada';meta.lastChild.before(check)}
  meta.classList.add('im-meta');b.append(meta);nodes.push(b);
 }
 for(const old of existing.values())if(!nodes.includes(old))for(const file of old.querySelectorAll('img,audio,video'))if(urls.delete(file.src))URL.revokeObjectURL(file.src);
 // Keep unchanged messages mounted so scrolling and playback survive updates.
 const keep=new Set(nodes);
 for(const child of [...main.children])if(!keep.has(child)){child.querySelector('audio')?.pause();child.remove()}
 let cursor=main.firstChild;
 for(const node of nodes){if(node===cursor)cursor=cursor.nextSibling;else main.insertBefore(node,cursor)}
 if(bottom)main.scrollTop=main.scrollHeight;else if(main.scrollTop!==oldY)main.scrollTop=oldY;
}
function board(){
 const k=({'Agenda':'event','Álbum':'photo','Enquetes':'poll','Gastos':'expense','Playlist':'song'})[tab],rows=posts(k==='photo'?['photo','video']:[k]).reverse();
 main.append(line(heading(tab),button('+ Adicionar',k==='photo'?attach:()=>newPost(k),'primary')));
 if(k==='expense')main.append(label('Registre só o que você pagou. Divisão igual entre as pessoas marcadas. Nenhum pagamento é feito aqui.'));
 if(!rows.length)main.append(label('Ainda não há publicações aqui.'));
 if(k==='event')rows.sort((a,b)=>a.extra.date.localeCompare(b.extra.date));
 for(const p of rows){
  const x=p.extra,b=box(line(el('strong',p.nick),label(fmt(p.created))));
  if(x.file)b.append(media(x.file,p.kind));if(p.body)b.append(heading(p.body));
  if(k==='event')b.append(el('time',new Date(x.date).toLocaleString('pt-BR')));
  if(k==='song'&&/^https:\/\/(open\.spotify\.com|music\.apple\.com|music\.youtube\.com)\//.test(x.url))b.append(external('Abrir na plataforma ↗',x.url));
  if(k==='poll'||k==='event'){
   const opts=x.options||['Vou','Não vou'];
   opts.forEach((s,i)=>{const key=k==='poll'?String(i):i?'não':'sim';
    const names=Object.keys(p.votes).filter(id=>p.votes[id]===key).map(name);
    const choice=button(s+' · '+names.length,()=>act('vote',{target:p.id,text:key}));choice.setAttribute('aria-pressed',String(p.votes[user]===key));b.append(choice);
    if(names.length)b.append(label(names.join(', ')));
   });
  }
  if(k==='expense'){
   b.append(heading(money(x.cents)));x.split.forEach((id,i)=>{
    const amount=Math.floor(x.cents/x.split.length)+Number(i<x.cents%x.split.length);
    b.append(el('span',name(id)+' · '+money(amount)+(p.author===id?' · pagou a conta':p.votes[id]==='sim'?' · acertado':'')));
   });
   if(x.split.includes(user)&&p.author!==user)b.append(button(p.votes[user]==='sim'?'Desfazer acerto':'Marcar minha parte como paga',()=>act('vote',{target:p.id,text:p.votes[user]==='sim'?'não':'sim'})));
  }
  if(admin()||p.author===user)b.append(deleteButton(p));main.append(b);
 }
 main.append(older(k));if(k==='photo')main.append(older('video'));
}
function newPost(kind){
 const desc=field('Título'),extra=field(({event:'Data e hora',poll:'Uma opção por linha',expense:'Valor em reais',song:'Link da faixa'})[kind],kind==='event'?'datetime-local':kind==='poll'?'area':'text','',500);
 const participants=box();
 if(kind==='expense')for(const m of state.members){const c=field(m.nick,'checkbox',m.id);c.checked=true;c.disabled=m.id===user;participants.append(line(c,el('span',m.nick)))}
 modal('Adicionar · '+tab,desc,labeled(extra.placeholder,extra),participants,button('Publicar',async()=>{
  const p={kind,text:desc.value};if(!extra.value.trim())throw Error('Preencha os campos.');
  if(kind==='event')p.date=new Date(extra.value).toISOString();
  if(kind==='poll')p.options=extra.value.split('\n');
  if(kind==='song')p.url=extra.value.trim();
  if(kind==='expense'){if(!/^\d+([.,]\d{1,2})?$/.test(extra.value))throw Error('Use um valor como 15,90.');p.cents=Math.round(Number(extra.value.replace(',','.'))*100);p.split=[...participants.querySelectorAll(':checked')].map(c=>c.value)}
  await act('post',p);
 },'primary'));
}
function positionPin(pin,m,i){
 const unset=m.x===50&&m.y===50;
 pin.style.left=(unset?17+i%5*16:m.x)+'%';
 pin.style.top=(unset?18+Math.floor(i/5)*21%70:m.y)+'%';
}
function updatePins(){
 for(const pin of main.querySelectorAll('.cc-pin')){
  const m=get(pin.dataset.member);if(m)positionPin(pin,m,state.members.indexOf(m));
 }
}
function village(){
 const g=state.group;
 main.append(line(heading('Praça da vila'),label(state.members.filter(m=>m.online).length+' online')),label('Toque no gramado para andar ou escolha uma casa para visitar.'));
 const map=el('div',null,'cc-map');map.onclick=e=>{const rect=map.getBoundingClientRect();api('move',{x:Math.round(100*(e.clientX-rect.left)/rect.width),y:Math.round(100*(e.clientY-rect.top)/rect.height)}).then(()=>refresh()).catch(error)};
 const houses=box();houses.className='cc-grid';
 for(const m of state.members){
  const other=paired(m);
  if(m.online){const pin=el('span',m.nick.slice(0,2),'cc-pin');pin.title=m.nick;
  pin.dataset.member=m.id;positionPin(pin,m,state.members.indexOf(m));map.append(pin)}
  if(other&&other.id<m.id)continue;
  const h=box();h.className='cc-house';h.dataset.color=m.decor;
  const house=el('div',null,'cc-cottage');house.setAttribute('aria-hidden','true');h.append(house);
  for(const resident of [m,other].filter(Boolean)){
   h.append(el('strong',resident.nick),label((resident.pet||'Sem pet visitante')+' · '+resident.visits+' visitas'));
   if(resident.id!==user)h.append(button('Visitar '+resident.nick,()=>act('visit',{target:resident.id})));
  }
  houses.append(h);
 }
 const ranking=box(heading('Ranking de amizade'));
 [...state.members].sort((a,b)=>b.points-a.points).forEach((m,i)=>ranking.append(line(el('strong',(i+1)+'. '+m.nick),label(m.points+' pts · Nível '+(1+Math.floor(m.points/10))+(m.points>=10?' ★':'')+(m.visits>=3?' · Anfitrião':'')))));
 main.append(map,box(heading('🐾 '+g.pet),label('Pet coletivo · '+g.care+' cuidados · Nível '+(1+Math.floor(g.care/10))),button('Dar carinho · +1 ponto',()=>act('care'))),houses,ranking);
 for(const p of posts(['visit']).slice(-6).reverse())main.append(label(p.body+' visitou '+name(p.extra.to)+' · '+fmt(p.created)));
}
const rounds={
 'Sintonia':'Respondam em segredo. Qual seria o encontro ideal da dupla?',
 'Verdade ou desafio':'Escolha verdade ou desafio. Conte uma lembrança ou faça uma imitação.',
 'Mais provável':'Quem é mais provável de esquecer a data de um encontro?',
 'Eu nunca':'Eu nunca me perdi no caminho de um encontro. Responda já ou nunca.',
 'Desenho':'O anfitrião desenha e os outros tentam adivinhar.',
 'Detetive':'Descrevam a palavra sem dizê-la. Votem em quem parece o infiltrado.',
 'Quiz':'Qual é a capital de Santa Catarina?',
 'Batalha':'Cada dupla propõe um encontro criativo com até R$ 30.',
 'Karaokê':'Cantem na chamada e escolham a apresentação favorita.',
 'Stop':'Nome, cidade, fruta e animal com a letra ',
 'Mímica':'O anfitrião representa uma palavra na videochamada. Adivinhem qual é.',
 'Pets':'Qual pet chega primeiro? Toque 15 vezes e envie seu tempo.'
};
function startGame(){
 const kind=select('Modalidade',Object.keys(rounds).map(k=>[k,k])),text=field('Pergunta ou desafio','area','',350),secret=field('Solução secreta','text','',100);
 function fill(){text.value=rounds[kind.value]+(kind.value==='Stop'?'ABCDEFGILMPRST'[Math.floor(Math.random()*14)]:'');secret.value='';secret.hidden=!['Mímica','Quiz','Desenho','Sintonia'].includes(kind.value)}
 kind.onchange=fill;fill();
 modal('Nova rodada',kind,text,secret,label('Respostas ficam ocultas até a revelação. O anfitrião decide a premiação. Forme as duplas em Pessoas.'),button('Começar',()=>act('game',{kind:kind.value,text:text.value,secret:secret.hidden?'':secret.value}),'primary'));
}
function paint(g){
 const c=el('canvas'),ctx=c.getContext('2d');c.width=640;c.height=420;c.style.touchAction='none';
 const clear=()=>{ctx.fillStyle='#fff';ctx.fillRect(0,0,640,420)};clear();ctx.lineWidth=6;ctx.lineCap='round';ctx.strokeStyle='#512544';
 const point=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*640/r.width,(e.clientY-r.top)*420/r.height]};
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(...point(e))};
 c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId)){ctx.lineTo(...point(e));ctx.stroke()}};
 main.append(c,line(button('Limpar',clear),button('Mostrar desenho',async()=>{const round=g.id;await act('draw',{round,file:await upload(await jpeg(c))});note('Desenho publicado')})));
}
function games(){
 const g=state.group.game;
 main.append(line(heading('Salão de jogos'),...(!g||g.closed?[button('Nova rodada',startGame)]:[])),label('Cada rodada vale 5 pontos. O anfitrião escolhe a resposta vencedora. Duplas de jogo compartilham a vitória.'));
 if(!g){main.append(box(heading('Escolham uma brincadeira'),el('p',Object.keys(rounds).join(' · ')),button('Escolher jogo',startGame,'primary')));return}
 const host=g.host===user,round=g.id,control=host||admin();
 main.append(box(heading(g.kind),el('p',g.text),label('Anfitrião · '+name(g.host)+' · '+state.players+' respostas')));
 if(g.drawing)main.append(media(g.drawing,'photo'));
 if(g.closed){
  if(g.solution)main.append(heading('Resposta · '+g.solution));
  if(g.spy)main.append(heading('Infiltrado · '+name(g.spy)));
  if(g.winner)main.append(heading('Vitória de '+name(g.winner)+(g.teams?.[g.winner]?' e '+name(g.teams[g.winner]):'')));
  for(const [target,text] of Object.entries(g.answers||{})){
   const b=box(el('strong',name(target)),el('p',text));
   if(control&&!g.winner&&get(target))b.append(button('Dar vitória',()=>act('award',{round,target})));
   main.append(b);
  }
  return;
 }
 if(state.secret)main.append(label('Só para você · '+state.secret));
 if(g.kind==='Desenho'&&host)paint(g);
 if(['Mímica','Karaokê'].includes(g.kind))main.append(callButtons());
 if(!state.answered){
  const submit=text=>act('answer',{round,text});
  if(g.kind==='Pets'){
   let steps=0,start=0;const track=el('progress');track.max=15;track.value=0;
   main.append(track,button('🐾 Correr',async(_,b)=>{if(!steps)start=performance.now();steps++;track.value=steps;b.textContent=steps+' / 15';if(steps>=15)await submit(((performance.now()-start)/1000).toFixed(2)+' s')},'primary'));
  }else if(['Detetive','Mais provável'].includes(g.kind)){
   for(const m of state.members)main.append(button(m.nick,()=>submit(m.nick)));
  }else if(g.kind==='Eu nunca')main.append(line(button('Já',()=>submit('Já')),button('Nunca',()=>submit('Nunca'))));
  else main.append(button('Responder em segredo',()=>{const n=field('Sua resposta','area','',220);modal(g.kind,el('p',g.text),n,button('Confirmar resposta',()=>submit(n.value),'primary'))},'primary'));
 }else main.append(label('Resposta registrada.'));
 if(control||Date.now()-Date.parse(g.started)>900000)main.append(button('Revelar respostas',()=>act('finish',{round})));
}
function destroyMovie(){if(movie){clearInterval(movie.timer);movie.player?.destroy?.();movie=null}}
function cinema(){
 const link=field('Link de vídeo do YouTube','url','',500);
 main.append(heading('Cineminha'),label('Use um vídeo que você possa compartilhar. Cada pessoa deve entrar na sessão. Use os controles do grupo para sincronizar.'),link,button('Preparar vídeo',async()=>{
  const video=cinemaIdYoutube(link.value);if(!video)throw Error('Confira o link do vídeo.');
  await act('movie',{video,playing:false,pos:0});navigate('Cinema');
 }));
 const stage=box();stage.id='cc-stage';main.append(stage);syncMovie();
}
function syncMovie(){
 const s=state.group?.movie,stage=$('cc-stage');if(!s||!stage)return;
 const at=()=>{const m=state.group.movie;return Math.max(0,m.pos+(m.playing?(Date.now()-Date.parse(m.at))/1000:0))};
 if(movie?.video!==s.video){
  destroyMovie();stage.replaceChildren();
  const slot=el('div'),hint=label('Anfitrião · '+name(s.host));stage.append(hint,slot);
  const m=movie={video:s.video};
  const control=async playing=>{await act('movie',{video:s.video,pos:m.player.getCurrentTime(),playing})};
  const enter=button('Entrar no cinema',async()=>{
   if(!window.YT?.Player){
    if(!document.querySelector('script[src*="youtube.com/iframe_api"]')){const script=el('script');script.src='https://www.youtube.com/iframe_api';document.head.append(script)}
    for(let i=0;i<60&&!window.YT?.Player;i++)await new Promise(ok=>setTimeout(ok,150));
   }
   if(movie!==m)return;
   if(!window.YT?.Player)throw Error('Player indisponível. Verifique a conexão.');
   enter.hidden=true;
   m.player=new YT.Player(slot,{videoId:s.video,width:'100%',height:'220',playerVars:{playsinline:1},events:{
    onReady:()=>{if(m!==movie)return;m.ready=true;syncMovie()},
    onError:()=>note('O vídeo não permite reprodução ou está indisponível.')
   }});
   stage.append(line(button('Reproduzir',()=>control(true)),button('Pausar',()=>control(false)),button('Sincronizar',()=>{m.last=null;syncMovie()})));
  },'primary');
  stage.append(enter);return;
 }
 if(!movie.ready)return;const p=movie.player;
 if(movie.last!==s.at||Math.abs(p.getCurrentTime()-at())>2.5){movie.last=s.at;p.seekTo(at(),true);if(s.playing)p.playVideo();else p.pauseVideo()}
}
function callButtons(){
 const count=state.members.filter(m=>m.call).length;
 return box(label('Chamada · '+count+' de 4 na sala'),line(button('Só voz',()=>startCall(false)),button('Com vídeo',()=>startCall(true))));
}
function stopCall(){
 const c=call;if(!c)return;call=null;clearInterval(c.timer);for(const item of c.peers.values())item.pc.close();
 c.s.getTracks().forEach(t=>t.stop());live.replaceChildren();
 if(c.session)Promise.resolve(db.rpc('nh_circulos',{op:'exit',p:{room:c.room,session:c.session}})).catch(()=>{});
}
async function startCall(video){
 if(call)throw Error('Você já está em chamada.');
 if(typeof vozChamada!=='undefined'&&vozChamada)throw Error('Encerre a ligação privada primeiro.');
 const v=epoch;sheet.close();info.close();
 const s=await navigator.mediaDevices.getUserMedia({audio:true,video:video?{width:{ideal:480},height:{ideal:360},frameRate:{ideal:18}}:false});
 if(epoch!==v||call){s.getTracks().forEach(t=>t.stop());return}
 const c=call={s,room,peers:new Map(),after:0};
 try{
  const join=await api('call',{video});if(c!==call)return;c.session=join.id;
  const videos=el('div',null,'cc-videos'),hint=label('Aguardando participantes');
  const own=el('video');own.muted=true;own.autoplay=true;own.playsInline=true;own.srcObject=s;if(video)videos.append(own);
  const buttons=line(button('Silenciar',(_,b)=>{const t=s.getAudioTracks()[0];t.enabled=!t.enabled;b.textContent=t.enabled?'Silenciar':'Ativar mic'}),button('Desligar',stopCall,'danger'));
  if(video)buttons.prepend(button('Câmera',(_,b)=>{const t=s.getVideoTracks()[0];t.enabled=!t.enabled;b.textContent=t.enabled?'Câmera':'Ligar câmera'}));
  live.append(hint,videos,buttons);
  async function connect(person){
   const target=person.id,pc=new RTCPeerConnection({iceServers:window.NH_ICE_SERVERS||[{urls:'stun:stun.l.google.com:19302'}]});
   const media=el('video');media.autoplay=true;media.playsInline=true;media.title=person.nick;
   const tile=box(label(person.nick),media);if(!person.video)media.hidden=true;videos.append(tile);
   const item={pc,tile,ice:[],send:packet=>api('signal',{target,session:c.session,packet})};c.peers.set(target,item);
   for(const t of s.getTracks())pc.addTrack(t,s);
   if(!video&&person.video)pc.addTransceiver('video',{direction:'recvonly'});
   pc.ontrack=e=>{media.srcObject=e.streams[0];media.play().catch(()=>{if(!tile.querySelector('button'))tile.append(button('Ouvir',()=>media.play()))})};
   pc.onicecandidate=e=>{if(e.candidate&&c===call)item.send({ice:e.candidate.toJSON()}).catch(error)};
   pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed')hint.textContent='Conexão falhou. Saia e entre de novo ou tente outra rede.'};
   if(c.session<target){await pc.setLocalDescription(await pc.createOffer());await item.send({desc:pc.localDescription.toJSON()})}
  }
  async function poll(){
   if(c.busy||c!==call)return;c.busy=true;
   try{
    const data=await api('inbox',{session:c.session,after:c.after});if(c!==call)return;
    for(const [key,item] of c.peers)if(!data.peers.some(m=>m.id===key)){item.pc.close();item.tile.remove();c.peers.delete(key)}
    for(const m of data.peers)if(!c.peers.has(m.id))await connect(m);
    for(const packet of data.packets){
     c.after=packet.id;const item=c.peers.get(packet.src);if(!item)continue;
     const {pc}=item,{ice,desc}=packet.data;
     if(ice){if(pc.remoteDescription)await pc.addIceCandidate(ice);else item.ice.push(ice)}
     if(desc){
      await pc.setRemoteDescription(desc);
      if(desc.type==='offer'){await pc.setLocalDescription(await pc.createAnswer());await item.send({desc:pc.localDescription.toJSON()})}
      for(const candidate of item.ice.splice(0))await pc.addIceCandidate(candidate);
     }
    }
    const peers=[...c.peers.values()];
    hint.textContent=!peers.length?'Aguardando participantes':peers.some(x=>x.pc.connectionState==='failed')?'Falha de rede. Tente entrar novamente.':peers.filter(x=>x.pc.connectionState==='connected').length+' de '+peers.length+' conexões ativas';
    c.fail=0;
   }catch(e){if(c===call&&((c.fail=(c.fail||0)+1)>4||/expirada|Sem acesso/.test(e.message))){stopCall();error(e)}}
   finally{c.busy=false}
  }
  c.timer=setInterval(poll,1250);poll();
 }catch(e){if(call===c)stopCall();throw e}
}
})();
