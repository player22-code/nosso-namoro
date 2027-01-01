/* Shared home previews: same authenticated dashboard and navigation on every device. */
(()=>{
'use strict';
const body=document.body, by=id=>document.getElementById(id), dashboard=by('nh-clean-dashboard');
if(!dashboard)return;
const panel=document.createElement('section');
panel.id='nh-home-preview';panel.hidden=true;panel.setAttribute('aria-labelledby','nh-home-preview-title');
panel.innerHTML=`
 <header class="nh-hp-heading"><div><h2 id="nh-home-preview-title">Nosso cantinho</h2></div></header>
 <div class="nh-hp-grid">
  <button class="nh-hp-card nh-hp-photo" type="button" data-nh-go="galeria">
   <span class="nh-hp-cardhead"><span class="nh-hp-icon nh-ui-icon" data-icon="memorias" aria-hidden="true"></span><span class="nh-hp-label">Memórias</span><span class="nh-hp-arrow" aria-hidden="true">›</span></span>
   <span class="nh-hp-photo-layout"><span class="nh-hp-photos" id="nh-hp-photos"><span>♡</span><span>♡</span><span>♡</span></span><span class="nh-hp-photo-caption"><strong id="nh-hp-photo-count">Nossas lembranças</strong><small id="nh-hp-photo-detail">Adicione a primeira foto</small></span></span>
  </button>
  <button class="nh-hp-card nh-hp-chat" type="button" data-nh-go="chat">
   <span class="nh-hp-cardhead"><span class="nh-hp-icon nh-ui-icon" data-icon="chat" aria-hidden="true"></span><span class="nh-hp-label">Chat</span><span class="nh-hp-arrow" aria-hidden="true">›</span></span>
   <span class="nh-hp-bubble"><small id="nh-hp-chat-author">Nossa conversa</small><strong id="nh-hp-chat-text">Enviar mensagem</strong></span><small class="nh-hp-footer" id="nh-hp-chat-time">Abrir conversa</small>
  </button>
  <button class="nh-hp-card nh-hp-pet" type="button" data-nh-go="pet">
   <span class="nh-hp-cardhead"><span class="nh-hp-icon nh-ui-icon" data-icon="pet" aria-hidden="true"></span><span class="nh-hp-label">Nosso pet</span><span class="nh-hp-arrow" aria-hidden="true">›</span></span>
   <span class="nh-hp-pet-title"><strong id="nh-hp-pet-name">Seu companheiro</strong><small id="nh-hp-pet-level">Cuide e evolua</small></span>
   <span class="nh-hp-meter" hidden><small>Saciedade</small><small class="nh-meter-value" id="nh-hp-hunger-value"></small><span class="nh-hp-track"><span id="nh-hp-hunger"></span></span></span>
   <span class="nh-hp-meter" hidden><small>Carinho</small><small class="nh-meter-value" id="nh-hp-happy-value"></small><span class="nh-hp-track"><span id="nh-hp-happy"></span></span></span>
   <small class="nh-hp-footer" id="nh-hp-pet-status">Visitar o pet</small>
  </button>
  <button class="nh-hp-card nh-hp-plan" type="button" data-nh-go="planner">
   <span class="nh-hp-cardhead"><span class="nh-hp-icon nh-ui-icon" data-icon="planner" aria-hidden="true"></span><span class="nh-hp-label">Nossos planos</span><span class="nh-hp-arrow" aria-hidden="true">›</span></span>
   <span class="nh-hp-plan-body"><span class="nh-hp-date" id="nh-hp-date"><strong>♡</strong><small>A DOIS</small></span><span><small id="nh-hp-plan-label">Próximo encontro</small><strong id="nh-hp-plan-title">Planejem algo juntos</strong><small id="nh-hp-goal-count">Calendário, metas e diário</small></span></span>
  </button>
  <button class="nh-hp-card nh-hp-letter" type="button" data-nh-go="mensagem">
   <span class="nh-hp-cardhead"><span class="nh-hp-icon nh-ui-icon" data-icon="mensagem" aria-hidden="true"></span><span class="nh-hp-label">Cartas</span><span class="nh-hp-arrow" aria-hidden="true">›</span></span>
   <span class="nh-hp-letter-body"><span aria-hidden="true">“</span><strong id="nh-hp-letter-text">Uma mensagem especial espera por vocês.</strong></span>
   <small class="nh-hp-footer">Mensagem do dia</small>
  </button>
  <button class="nh-hp-card nh-hp-cinema" type="button" data-nh-go="cinema">
   <span class="nh-hp-cardhead"><span class="nh-hp-icon nh-ui-icon" data-icon="cinema" aria-hidden="true"></span><span class="nh-hp-label">Cineminha</span><span class="nh-hp-arrow" aria-hidden="true">›</span></span>
   <span class="nh-hp-cinema-screen"><span aria-hidden="true">▶</span><strong id="nh-hp-cinema-text">Escolham um filme</strong></span>
   <small class="nh-hp-footer" id="nh-hp-cinema-status">Sessão a dois</small>
  </button>
  <button class="nh-hp-card nh-hp-game" type="button" data-nh-go="jogos">
   <span class="nh-hp-cardhead"><span class="nh-hp-icon nh-ui-icon" data-icon="jogos" aria-hidden="true"></span><span class="nh-hp-label">Jogos a dois</span><span class="nh-hp-arrow" aria-hidden="true">›</span></span>
   <span class="nh-hp-game-body"><span class="nh-hp-game-chip">Quiz do amor</span><span class="nh-hp-game-chip">Compatibilidade</span><small>Conheçam-se melhor.</small></span>
  </button>
  <button class="nh-hp-card nh-hp-tree" type="button" data-nh-go="arvore">
   <span class="nh-hp-cardhead"><span class="nh-hp-icon nh-ui-icon" data-icon="arvore" aria-hidden="true"></span><span class="nh-hp-label">Árvore do amor</span><span class="nh-hp-arrow" aria-hidden="true">›</span></span>
   <span class="nh-hp-game-body"><strong id="nh-hp-tree-count">Nossa árvore cresce com vocês</strong><small>Ver nossa árvore.</small></span>
  </button>
 </div>`;
// Bring everyday actions before the longer timeline and secondary shortcuts.
const secondary=dashboard.querySelector('.nh-clean-shortcuts');
if(secondary)dashboard.insertBefore(panel,secondary);else dashboard.append(panel);
panel.querySelector('[data-nh-go="planner"]').addEventListener('click',()=>window.nhQuality?.openPlanner());
const gallery=by('galeria'), ctx=()=>window.nhQuality?.context()||{}, home=()=>body.classList.contains('nh-clean-active')&&body.dataset.aba==='inicio'&&body.dataset.nhWorkspace==='inicio'&&!dashboard.hidden&&!dashboard.classList.contains('nh-workspace-hidden')&&by('login-painel')?.hidden&&by('historia-painel')?.hidden===false;
const set=(id,t)=>{const n=by(id);if(n&&n.textContent!==String(t))n.textContent=String(t)};
const clipped=(s,n)=>{s=String(s||'').trim().replace(/\s+/g,' ');return s.length>n?s.slice(0,n-1)+'…':s};
let scope='',generation=0,lastFetch=0,inflight=null,frame=0,lastPhotoSignature='',currentPet=null,lastVisible=false;
function scoped(c){return c.userId&&c.storyId&&c.modo==='casal'?c.userId+'|'+c.storyId:''}
function valid(key,epoch){return home()&&!document.hidden&&scope===key&&scoped(ctx())===key&&generation===epoch}
function meter(id,v){
 const bar=by(id),row=bar.closest('.nh-hp-meter'),valid=Number.isFinite(v);
 row.hidden=!valid;
 if(valid){
  const pct=Math.round(Math.max(0,Math.min(100,v)))+'%';
  bar.style.width=pct;
  set(id+'-value',pct);
 }
}
function reset(){
 generation++;lastFetch=0;inflight=null;lastPhotoSignature='';currentPet=null;
 by('nh-hp-photos').replaceChildren(...Array.from({length:3},()=>{const e=document.createElement('span');e.textContent='♡';return e}));
 set('nh-hp-photo-count','Nossas lembranças');set('nh-hp-photo-detail','Abra a galeria');
 set('nh-hp-tree-count','Nossa árvore cresce com vocês');
 set('nh-hp-chat-author','Nossa conversa');set('nh-hp-chat-text','Enviar mensagem');set('nh-hp-chat-time','Abrir conversa');
 set('nh-hp-pet-name','Seu companheiro');set('nh-hp-pet-level','Cuide e evolua');set('nh-hp-pet-status','Visitar o pet');meter('nh-hp-hunger',NaN);meter('nh-hp-happy',NaN);
 set('nh-hp-plan-label','Próximo encontro');set('nh-hp-plan-title','Planejem algo juntos');set('nh-hp-goal-count','Calendário, metas e diário');
 by('nh-hp-date').querySelector('strong').textContent='♡';by('nh-hp-date').querySelector('small').textContent='A DOIS';
 set('nh-hp-letter-text','Uma mensagem especial espera por vocês.');set('nh-hp-cinema-text','Escolham um filme');set('nh-hp-cinema-status','Sessão a dois');
}
function updatePhotos(c){
 if(!gallery||gallery.dataset.treeStory!==c.storyId)return;
 const images=[...gallery.querySelectorAll('img[data-foto-path]')],sources=images.filter(x=>x.getAttribute('src')?.startsWith('blob:')).slice(0,3).map(x=>x.getAttribute('src'));
 const signature=JSON.stringify([c.storyId,images.length,sources]);if(signature===lastPhotoSignature)return;lastPhotoSignature=signature;
 const elements=Array.from({length:3},(_,i)=>{const e=document.createElement('span');if(sources[i]){const im=document.createElement('img');im.src=sources[i];im.alt='Lembrança do casal';im.decoding='async';e.append(im)}else e.textContent='♡';return e});by('nh-hp-photos').replaceChildren(...elements);
 set('nh-hp-photo-count',images.length===1?'1 lembrança':images.length+' lembranças');
 set('nh-hp-photo-detail',images.length?'Ver lembranças':'Adicione a primeira foto');
 set('nh-hp-tree-count',images.length?images.length+(images.length===1?' memória guardada':' memórias guardadas'):'Nossa árvore cresce com vocês');
}
function letter(){const t=by('mensagem-romantica-dia')?.textContent;if(t&&!/carregando|aguarde|erro|não foi possível/i.test(t))set('nh-hp-letter-text',clipped(t,125));}
function updatePet(state){if(!state||typeof state!=='object')return;set('nh-hp-pet-name',clipped(state.name||'Nosso pet',25));set('nh-hp-pet-level','Nível '+(Number(state.level)||1));meter('nh-hp-hunger',Number(state.hunger));meter('nh-hp-happy',Number(state.happy));set('nh-hp-pet-status',state.sick?'Precisa de cuidados':state.sleeping?'Descansando':Number(state.hunger)<35?'Está com fome':'Visitar o pet');}
function localPet(c){try{return window.NHPoupy4?.cached(c)?.state||JSON.parse(localStorage.getItem('nh-poupy-v3:'+c.userId+':'+c.storyId)||'null')}catch{return null}}
function todayDate(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
async function refresh(force=false){
 const c=ctx(),key=scoped(c),epoch=generation;
 if(!key||!valid(key,epoch)||inflight||(lastFetch&&Date.now()-lastFetch<(force?12000:45000))||!navigator.onLine)return;
 lastFetch=Date.now();const token={};inflight=token;
 try{
 const requests=[
  db.from('chat_messages').select('sender_id,content,created_at').eq('story_id',c.storyId).order('created_at',{ascending:false}).limit(1).maybeSingle(),
  db.from('nh_shared_plans').select('title,due_on').eq('story_id',c.storyId).eq('kind','event').gte('due_on',todayDate()).order('due_on',{ascending:true}).limit(1).maybeSingle(),
  db.from('nh_shared_plans').select('id',{count:'exact',head:true}).eq('story_id',c.storyId).eq('kind','goal').eq('done',false),
  db.from('cinema_casal').select('video_id,playing').eq('story_id',c.storyId).maybeSingle(),
  (async()=>{const next=await window.NHPoupy4?.preview(c);return next||window.nhQuality.petRead(c)})()
 ];
 const [chat,plan,goals,cinema,pet]=await Promise.allSettled(requests);
 if(!valid(key,epoch))return;
 if(chat.status==='fulfilled'&&!chat.value.error){const m=chat.value.data;if(m){set('nh-hp-chat-author',m.sender_id===c.userId?'Você':clipped(historiaAtual?.parceiro_nome||'Seu amor',24));set('nh-hp-chat-text',clipped(m.content,95)||'Uma lembrança');const when=new Date(m.created_at);set('nh-hp-chat-time',Number.isFinite(when.getTime())?when.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'Abrir conversa')}else{set('nh-hp-chat-author','Nossa conversa');set('nh-hp-chat-text','Envie a primeira mensagem');set('nh-hp-chat-time','Abrir conversa')}}
 if(plan.status==='fulfilled'&&!plan.value.error){const p=plan.value.data;if(p?.due_on){const [y,m,d]=p.due_on.split('-').map(Number);by('nh-hp-date').querySelector('strong').textContent=String(d).padStart(2,'0');by('nh-hp-date').querySelector('small').textContent=new Date(y,m-1,d).toLocaleDateString('pt-BR',{month:'short'}).replace('.','').toUpperCase();set('nh-hp-plan-label','Próximo plano');set('nh-hp-plan-title',clipped(p.title,50))}else{by('nh-hp-date').querySelector('strong').textContent='♡';by('nh-hp-date').querySelector('small').textContent='A DOIS';set('nh-hp-plan-title','Planejem algo juntos')}}
 if(goals.status==='fulfilled'&&!goals.value.error&&Number.isFinite(goals.value.count)){const n=goals.value.count;set('nh-hp-goal-count',n?n+(n===1?' meta em andamento':' metas em andamento'):'Calendário, metas e diário')}
 if(cinema.status==='fulfilled'&&!cinema.value.error){const v=cinema.value.data;set('nh-hp-cinema-text',v?.video_id?'Sessão preparada':'Escolham um filme');set('nh-hp-cinema-status',v?.video_id?(v.playing?'Em reprodução':'Pronto para continuar'):'Sessão a dois')}
 if(pet.status==='fulfilled'){const remote=pet.value?.state,local=localPet(c);currentPet=local&&Number(local.time||0)>=Number(remote?.time||0)?local:remote;updatePet(currentPet)}
 }catch{}finally{if(inflight===token)inflight=null}
}
function sync(){
 frame=0;const c=ctx(),key=scoped(c),visible=Boolean(key&&home());if(key!==scope){scope=key;reset();lastVisible=false}panel.hidden=!visible;
 if(!visible||document.hidden){lastVisible=false;return}
 updatePhotos(c);letter();const local=localPet(c);if(local&&Number(local.time||0)>=Number(currentPet?.time||0)){currentPet=local;updatePet(local)}
 const entered=!lastVisible;lastVisible=true;if(entered||!lastFetch||Date.now()-lastFetch>=45000)refresh(entered);
}
function queue(){if(!frame)frame=requestAnimationFrame(sync)}
new MutationObserver(queue).observe(body,{attributes:true,attributeFilter:['class','data-aba','data-nh-workspace']});
if(gallery)new MutationObserver(queue).observe(gallery,{childList:true,subtree:true,attributes:true,attributeFilter:['src','data-tree-story']});
const msg=by('mensagem-romantica-dia');if(msg)new MutationObserver(queue).observe(msg,{childList:true,subtree:true,characterData:true});
for(const id of ['login-painel','historia-painel']){const x=by(id);if(x)new MutationObserver(queue).observe(x,{attributes:true,attributeFilter:['hidden']})}
window.addEventListener('nh-context',queue);window.addEventListener('nh-sessao',()=>{panel.hidden=true;scope='';reset();lastVisible=false;queue()});
window.addEventListener('online',()=>{lastFetch=0;queue()});document.addEventListener('visibilitychange',()=>{if(!document.hidden){lastVisible=false;queue()}else lastVisible=false});
setInterval(()=>{if(home()&&!document.hidden)queue()},45000);
queue();
})();
