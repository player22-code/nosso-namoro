(()=>{
'use strict';
const by=id=>document.getElementById(id),nav=by('nh-clean-nav'),dash=by('nh-clean-dashboard'),panel=by('historia-painel'),gallery=by('galeria'),list=by('nh-clean-memory-list'),heroArt=by('nh-clean-feature-art');if(!nav||!dash||!panel||!gallery)return;
let story=null,photos=[],selected=0,signature='',fav=new Set(),modalStory=null;
const current=()=>usuario&&modoAtual==='casal'&&historiaAtual?.historia_id||null;
const dateFmt=d=>{const v=new Date(/^\d{4}-\d{2}-\d{2}$/.test(d||'')?d+'T12:00:00':d);return d&&Number.isFinite(v.getTime())?v.toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'}):'Data não informada'};
const dayKey=d=>{if(!d)return '';if(/^\d{4}-\d{2}-\d{2}$/.test(d))return d;const v=new Date(d);if(!Number.isFinite(v.getTime()))return '';return String(v.getFullYear()).padStart(4,'0')+'-'+String(v.getMonth()+1).padStart(2,'0')+'-'+String(v.getDate()).padStart(2,'0')};
const validDate=d=>d&&Number.isFinite(new Date(d).getTime());
const modal=document.createElement('dialog');modal.id='nh-clean-modal';modal.innerHTML='<h2></h2><div class="nh-clean-modal-body"></div><button class="nh-clean-pill" type="button">Fechar</button>';document.body.append(modal);modal.querySelector('button').onclick=()=>modal.close();modal.addEventListener('close',()=>{modal.querySelector('.nh-clean-modal-body').replaceChildren();modalStory=null});
function openModal(title,children){if(!current()||current()!==story)return;modalStory=story;modal.querySelector('h2').textContent=title;modal.querySelector('.nh-clean-modal-body').replaceChildren(...children);if(!modal.open)modal.showModal()}
function node(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
function photoNode(src){const img=node('img');img.alt='Uma memória do casal';img.decoding='async';img.src=src;return img}
function favKey(){return 'nhCleanFavorites:'+story}
function reset(next){if(story===next)return;story=next;photos=[];selected=0;signature='';fav=new Set();if(modal.open)modal.close();heroArt.replaceChildren();list.replaceChildren();try{const v=JSON.parse(localStorage.getItem(favKey())||'[]');if(Array.isArray(v))fav=new Set(v.filter(x=>typeof x==='string'))}catch{}}
let memoryWrite=0,metadataBusy=false,metadataVersion=0;
async function showPhoto(p){
 const requestedStory=current();if(!p||!requestedStory)return;
 if(!p.src){const im=[...gallery.querySelectorAll('img[data-foto-path]')].find(x=>x.dataset.fotoPath===p.path);if(im){await nhFotoCarregar(im);p={...p,src:im.getAttribute('src')||''}}}
 if(!p||current()!==story||current()!==requestedStory)return;
 const id=story,content=[];if(p.src)content.push(photoNode(p.src));
 const dateText=node('p','Data da lembrança: '+dateFmt(p.date));content.push(dateText);
 if(p.id){const form=node('form',undefined,'nh-memory-date-form'),label=node('label','Personalizar data da foto'),input=node('input'),status=node('p','','nh-memory-date-status'),actions=node('div',undefined,'nh-memory-date-actions');
 input.id='nh-memory-date-input';input.type='date';input.min='0001-01-01';input.max='9999-12-31';input.required=true;input.value=dayKey(p.date);label.htmlFor=input.id;
 const saveBtn=node('button','Salvar data','nh-clean-pill');saveBtn.type='submit';const resetBtn=node('button','Usar data original','nh-clean-pill');resetBtn.type='button';resetBtn.disabled=!p.custom;
 status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const hint=node('small','Escolha o dia em que a lembrança aconteceu. A mudança aparece para vocês dois.');
 actions.append(saveBtn,resetBtn);form.append(label,input,hint,actions,status);content.push(form);
 let busy=false;async function change(value){if(busy||current()!==id||story!==id)return;if(value!==null&&(!input.reportValidity()||!value))return;busy=true;memoryWrite++;metadataVersion++;saveBtn.disabled=resetBtn.disabled=true;input.disabled=true;status.textContent='Salvando…';
 try{const {data,error}=await db.from('story_photos').update({memory_date:value}).eq('story_id',id).eq('id',p.id).select('id,memory_date').single();if(error)throw error;if(current()!==id||story!==id)return;metadataVersion++;const custom=data.memory_date||'';for(const img of gallery.querySelectorAll('img[data-photo-id]'))if(img.dataset.photoId===p.id)img.dataset.memoryDate=custom;
 p.custom=custom;p.date=custom||p.original;dateText.textContent='Data da lembrança: '+dateFmt(p.date);input.value=dayKey(p.date);updatePhotos();status.textContent='Data salva! ♡';
 }catch(e){if(current()===id)status.textContent='Não foi possível salvar: '+(e?.message||'tente novamente.')}finally{memoryWrite--;busy=false;input.disabled=false;saveBtn.disabled=false;resetBtn.disabled=!p.custom}}
 form.addEventListener('submit',e=>{e.preventDefault();change(input.value)});resetBtn.onclick=()=>change(null);
 }openModal(p.title,content)
}
async function refreshMemoryDates(){const id=current();if(!id||id!==story||document.hidden||metadataBusy||memoryWrite||gallery.dataset.treeStory!==id||!dash.getClientRects().length)return;metadataBusy=true;const stamp=metadataVersion;
 try{const {data,error}=await db.from('story_photos').select('id,memory_date').eq('story_id',id);if(error||current()!==id||story!==id||stamp!==metadataVersion||memoryWrite)return;const map=new Map((data||[]).map(row=>[row.id,row.memory_date||'']));for(const img of gallery.querySelectorAll('img[data-photo-id]'))if(map.has(img.dataset.photoId)&&img.dataset.memoryDate!==map.get(img.dataset.photoId))img.dataset.memoryDate=map.get(img.dataset.photoId);
 updatePhotos()}catch(e){console.warn('Datas das lembranças:',e?.message||e)}finally{metadataBusy=false}}
setInterval(refreshMemoryDates,10000);window.addEventListener('focus',refreshMemoryDates);document.addEventListener('visibilitychange',refreshMemoryDates);
function renderFeature(){selected=Math.max(0,Math.min(selected,photos.length-1));const p=photos[selected];heroArt.replaceChildren();if(p?.src)heroArt.append(photoNode(p.src));by('nh-clean-feature-title').textContent=p?(validDate(p.date)?dateFmt(p.date):'Uma lembrança nossa'):'Nossa história começa aqui';
 by('nh-clean-feature-date').textContent=p?'Abrir lembrança ›':'Adicione uma foto à galeria';const f=by('nh-clean-favorite'),chosen=!!p&&fav.has(p.path);f.disabled=!p;f.textContent=chosen?'♥':'♡';f.setAttribute('aria-pressed',String(chosen));by('nh-clean-dots').hidden=photos.length<2;
 by('nh-photo-count').textContent=photos.length>1?(selected+1)+' / '+photos.length:'';
}
function stepPhoto(delta){
 if(photos.length<2||!story||current()!==story)return;
 selected=(selected+delta+photos.length)%photos.length;
 renderFeature();
}
by('nh-photo-next').onclick=()=>stepPhoto(1);
by('nh-photo-back').onclick=()=>stepPhoto(-1);
const feature=heroArt.parentElement;
let touch=null;
feature.addEventListener('touchstart',e=>{
 touch=e.touches.length===1&&!e.target.closest('#nh-clean-dots,#nh-clean-favorite')?e.touches[0]:null;
},{passive:true});
feature.addEventListener('touchcancel',()=>{touch=null});
feature.addEventListener('touchend',e=>{
 const start=touch;touch=null;
 if(!start||e.touches.length||photos.length<2)return;
 const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
 if(Math.abs(dx)>48&&Math.abs(dx)>1.6*Math.abs(dy)){
  if(e.cancelable)e.preventDefault();
  stepPhoto(dx<0?1:-1);
 }
},{passive:false});
function renderTimeline(){list.replaceChildren();const start=historiaAtual?.data_inicio;if(validDate(start)){const b=node('button',undefined,'nh-clean-memory');b.type='button';b.append(node('div','♡','nh-clean-placeholder'),node('span',dateFmt(start)),node('strong','Nosso começo ♡'),node('small','O dia em que tudo começou.'));b.onclick=()=>go('editar-data');list.append(b)}for(const p of photos){const b=node('button',undefined,'nh-clean-memory');b.type='button';if(p.src)b.append(photoNode(p.src));else b.append(node('div','♡','nh-clean-placeholder'));b.append(node('span',dateFmt(p.date)),node('strong',p.title),node('small','✎ Editar data'));b.onclick=()=>showPhoto(p);list.append(b)}const cards=[...list.children];cards.forEach((card,i)=>{card.dataset.memorySort=(validDate(start)&&i===0)?dayKey(start):dayKey(photos[i-(validDate(start)?1:0)]?.date)});cards.sort((a,b)=>a.dataset.memorySort.localeCompare(b.dataset.memorySort)).forEach(card=>list.append(card));if(!list.children.length){const b=node('button',undefined,'nh-clean-memory');b.type='button';b.append(node('div','♡','nh-clean-placeholder'),node('strong','Primeira lembrança'),node('small','Adicione uma foto na galeria.'));b.onclick=()=>go('galeria');list.append(b)}updateArrows()}
function updateArrows(){by('nh-clean-prev').disabled=list.scrollLeft<=2;by('nh-clean-next').disabled=list.scrollLeft+list.clientWidth>=list.scrollWidth-3}
function updatePhotos(){if(!story||current()!==story)return;const next=gallery.dataset.treeStory===story?[...gallery.querySelectorAll('img[data-foto-path]')].map((im,i)=>({id:im.dataset.photoId,path:im.dataset.fotoPath,original:im.dataset.treeDate,custom:im.dataset.memoryDate||'',date:im.dataset.memoryDate||im.dataset.treeDate,src:im.getAttribute('src')||'',title:'Lembrança '+(i+1)})).sort((a,b)=>dayKey(a.date).localeCompare(dayKey(b.date))):[];const sig=JSON.stringify([historiaAtual?.data_inicio,next]);if(sig===signature)return;const previous=photos[selected]?.path;photos=next;selected=Math.max(0,photos.findIndex(p=>p.path===previous));signature=sig;renderFeature();renderTimeline()}
function updateTime(){if(!story||current()!==story)return;const d=historiaAtual?.data_inicio,ms=validDate(d)?Math.max(0,Date.now()-new Date(d).getTime()):null;if(window.nhProfilePhotos)window.nhProfilePhotos.couple(by('nh-clean-couple'),historiaAtual);else by('nh-clean-couple').textContent=(historiaAtual.meu_nome||'Você')+' + '+(historiaAtual.parceiro_nome||'Seu amor')+' ♡';by('nh-clean-since').textContent=validDate(d)?'Desde '+dateFmt(d):'Defina a data de início';const n=(id)=>Number(by(id)?.textContent)||0;const word=(v,s,p)=>v+' '+(v===1?s:p);by('nh-clean-duration').textContent=ms===null?'Nossa história ♡':[word(n('anos'),'ano','anos'),word(n('meses'),'mês','meses'),word(n('dias'),'dia','dias')].join(', ').replace(/, ([^,]+)$/,' e $1');for(const [id,div] of [['days',86400000],['hours',3600000],['minutes',60000],['seconds',1000]]){const node=by('nh-clean-'+id),value=ms===null?'—':Math.floor(ms/div).toLocaleString('pt-BR');if(window.nhUX?.number)window.nhUX.number(node,value);else node.textContent=value}}
function dates(){const children=[],raw=historiaAtual?.data_inicio;if(validDate(raw)){const d=new Date(raw),now=new Date(),ann=new Date(d);ann.setFullYear(now.getFullYear());if(ann<now)ann.setFullYear(now.getFullYear()+1);const card=node('div',undefined,'nh-clean-date');card.append(node('strong','Nosso aniversário de namoro'),node('span',dateFmt(ann)+' · faltam '+Math.max(0,Math.ceil((ann-now)/86400000))+' dias'));children.push(card);const start=node('div',undefined,'nh-clean-date');start.append(node('strong','Nosso começo'),node('span',dateFmt(d)));children.push(start)}for(const p of photos.filter(p=>validDate(p.date))){const card=node('div',undefined,'nh-clean-date');card.append(node('strong',p.title),node('span',dateFmt(p.date)));children.push(card)}if(!children.length)children.push(node('p','Adicione a data do casal e fotos para preencher as datas especiais.'));const edit=node('button','Editar data do casal','nh-clean-pill');edit.type='button';edit.onclick=()=>{modal.close();go('editar-data')};children.push(edit);openModal('Datas especiais ♡',children)}
function scroll(id){requestAnimationFrame(()=>by(id)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}))}

const workBar=by('nh-work-tabs'),workChat=by('nh-work-chat'),chat=by('janela-chat'),casino=by('nh-cassinos-inicio'),gamePanel=by('aba-jogos'),homePanel=by('aba-inicio'),counter=homePanel.querySelector('.nh-contador-card');
const casinoAnchor=document.createComment('cassinos: posição original'),chatAnchor=document.createComment('chat: posição original');casino.before(casinoAnchor);chat.before(chatAnchor);
const workPanels={inicio:dash,arvore:by('nh-love-tree'),pet:by('mascote-juntos'),cinema:by('nosso-cineminha'),chat:workChat,data:counter};
let workspace='inicio',workspaceStory=null,workspaceActive=false;
const workKeys=['inicio','arvore','jogos','pet','cinema','chat'];
const mobileMode=()=>document.documentElement.classList.contains('nh-phone-device')||matchMedia('(max-width:600px)').matches;
function restoreWorkspace(){if(casino.parentElement===gamePanel)casinoAnchor.after(casino);if(chat.parentElement===workChat){if(!chat.hidden)by('chat-fechar').click();chatAnchor.after(chat)}Object.values(workPanels).forEach(el=>el?.classList.remove('nh-workspace-hidden'));workChat.hidden=true;workBar.hidden=true;delete document.body.dataset.nhWorkspace;workspaceActive=false}
function updateWorkspace(show){if(!show){restoreWorkspace();workspaceStory=null;workspace='inicio';return}const actual=document.body.dataset.aba||'inicio';if(workspaceStory!==story){workspaceStory=story;workspace=actual==='jogos'?'jogos':actual==='inicio'?'inicio':'externo'}else if(actual==='jogos')workspace='jogos';else if(actual!=='inicio')workspace='externo';else if(workspace==='jogos'||workspace==='externo')workspace='inicio';
 if(mobileMode()&&workspace==='chat')workspace='inicio';
 workspaceActive=true;workBar.hidden=false;document.body.dataset.nhWorkspace=workspace;
 if(casino.parentElement!==gamePanel)gamePanel.prepend(casino);
 for(const [key,el] of Object.entries(workPanels))if(el)el.classList.toggle('nh-workspace-hidden',key!==workspace);
 workChat.hidden=workspace!=='chat';
 if(workspace==='chat'){if(chat.parentElement!==workChat)workChat.append(chat);if(chat.hidden&&current()===story)by('abrir-chat').click()}
 else if(chat.parentElement===workChat){if(!mobileMode()&&!chat.hidden)by('chat-fechar').click();chatAnchor.after(chat)}
 const active=workspace==='data'?'inicio':workspace;
 workBar.querySelectorAll('[role=tab]').forEach(b=>{const yes=b.dataset.nhGo===active;b.setAttribute('aria-selected',String(yes));b.tabIndex=yes||active==='externo'&&b.dataset.nhGo==='inicio'?0:-1});
 const locationKey=workspace==='externo'?actual:active;
 nav.querySelectorAll('nav [data-nh-go]').forEach(b=>b.setAttribute('aria-current',String(b.dataset.nhGo===locationKey)));
 document.querySelectorAll('#nh-dock button').forEach(b=>{
  if(b.dataset.nhGo===locationKey)b.setAttribute('aria-current','page');
  else b.removeAttribute('aria-current');
 });
 const top=nav.offsetHeight;document.body.style.setProperty('--nh-work-nav-height',Math.ceil(top)+'px');
}
function pickWorkspace(key){if(!current())return;if(key==='chat'&&mobileMode()){if(window.nhMobileUX?.openChat)window.nhMobileUX.openChat();else if(chat.hidden)by('abrir-chat').click();return}workspace=key;const tab=key==='jogos'?'jogos':'inicio';if(document.body.dataset.aba!==tab)by('aba-btn-'+tab).click();updateWorkspace(true);window.scrollTo({top:0,behavior:'auto'})}
workBar.addEventListener('keydown',e=>{const b=e.target.closest('[role=tab]');if(!b)return;const keys=mobileMode()?workKeys.filter(k=>k!=='chat'):workKeys;let i=keys.indexOf(b.dataset.nhGo);if(e.key==='ArrowRight')i=(i+1)%keys.length;else if(e.key==='ArrowLeft')i=(i+keys.length-1)%keys.length;else if(e.key==='Home')i=0;else if(e.key==='End')i=keys.length-1;else return;e.preventDefault();pickWorkspace(keys[i]);by('nh-work-tab-'+keys[i])?.focus()});
if('ResizeObserver'in window)new ResizeObserver(()=>{if(workspaceActive)document.body.style.setProperty('--nh-work-nav-height',Math.ceil(nav.offsetHeight)+'px')}).observe(nav);
function go(to){if(!current())return;by('nh-clean-more').open=false;if(to!=='modo')document.body.classList.remove('nh-mobile-mode-open');
 if(workKeys.includes(to)){pickWorkspace(to);return}
 if(['galeria','mensagem','conexao'].includes(to)){workspace='externo';by('aba-btn-'+to)?.click();updateWorkspace(true);window.scrollTo({top:0,behavior:'auto'});return}
 if(to==='perfil'){by('botao-configuracoes').click();return}
 if(to==='musica'){if(by('janela-musicas').hidden)by('botao-musica').click();return}
 if(to==='tema'){by('botao-tema').click();return}
 if(to==='cenario'){document.body.classList.toggle('nh-clean-show-scene');window.scrollTo({top:0,behavior:'auto'});return}
 if(to==='modo'){document.body.classList.add('nh-mobile-mode-open');by('modo-seletor').hidden=false;scroll('modo-seletor');return}
 if(to==='datas'){dates();return}
 if(to==='editar-data'){pickWorkspace('data');by('nh-data-detalhes').open=true;scroll('nh-data-detalhes');return}
 if(to==='memorias'){pickWorkspace('inicio');scroll('nh-clean-timeline')}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-nh-go]');if(b){e.preventDefault();go(b.dataset.nhGo)}});
by('nh-clean-feature-open').onclick=()=>photos[selected]?showPhoto(photos[selected]):go('galeria');
heroArt.addEventListener('click',()=>by('nh-clean-feature-open').click());by('nh-clean-favorite').onclick=()=>{if(current()!==story)return;const p=photos[selected];if(!p)return;if(fav.has(p.path))fav.delete(p.path);else fav.add(p.path);try{localStorage.setItem(favKey(),JSON.stringify([...fav]))}catch{}renderFeature()};by('nh-clean-prev').onclick=()=>list.scrollBy({left:-Math.max(150,list.clientWidth*(mobileMode()?1:.65)),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});by('nh-clean-next').onclick=()=>list.scrollBy({left:Math.max(150,list.clientWidth*(mobileMode()?1:.65)),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});list.addEventListener('scroll',updateArrows,{passive:true});window.addEventListener('resize',updateArrows);
const dismissMode=node('button','Voltar à história','nh-dismiss-mode');
dismissMode.type='button';
dismissMode.onclick=()=>{
 document.body.classList.remove('nh-mobile-mode-open');
 by('nh-clean-more').querySelector('summary').focus({preventScroll:true});
};
by('modo-seletor').append(dismissMode);
let pending=false;function sync(){pending=false;const next=current();const show=!!next&&!panel.hidden&&by('login-painel').hidden;reset(show?next:null);document.body.classList.toggle('nh-clean-active',show);nav.hidden=!show;dash.hidden=!show;updateWorkspace(show);if(!show){document.body.classList.remove('nh-clean-show-scene');return}updatePhotos();updateTime();const tab=document.body.dataset.aba||'inicio';nav.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',String(b.dataset.nhGo===(workspace==='externo'?tab:workspace))));updateArrows()}
function queue(){if(pending)return;pending=true;queueMicrotask(sync)}
new MutationObserver(queue).observe(panel,{attributes:true,attributeFilter:['hidden']});new MutationObserver(queue).observe(by('login-painel'),{attributes:true,attributeFilter:['hidden']});new MutationObserver(queue).observe(gallery,{childList:true,subtree:true,attributes:true,attributeFilter:['src','data-tree-story','data-memory-date']});new MutationObserver(queue).observe(by('titulo-historia'),{childList:true,subtree:true});new MutationObserver(queue).observe(document.body,{attributes:true,attributeFilter:['data-aba']});window.addEventListener('nh-mobile-ux-change',queue);setInterval(()=>{if(document.hidden)return;if(current()!==story)queue();else if(story){updateTime();if(signature&&!signature.startsWith(JSON.stringify([historiaAtual?.data_inicio]).slice(0,-1)))updatePhotos()}},1000);sync();
})();