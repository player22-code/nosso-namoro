(()=>{'use strict';const root=document.querySelector('#poupy-web');if(!root)return;const c=root.querySelector('canvas[data-pou-game]'),ctx=c.getContext('2d');c.width=960;c.height=540;
// Mobile artwork and world geometry are isolated from the desktop pet.
let phoneScene=false,mobileGarden=null,mobilePoses=null,phoneOrder=null,phoneDrawer=null;
const mobileWanted=()=>!!document.body?.classList?.contains('nh-mobile-app')&&document.body?.dataset?.nhMobileScreen==='pet';
function ensurePhoneArt(){
 if(mobileGarden&&mobilePoses)return;
 mobileGarden=new Image();mobileGarden.decoding='async';mobileGarden.src='assets/mobile-reference/pet-garden.webp?v=1';
 mobilePoses=new Image();mobilePoses.decoding='async';mobilePoses.src='assets/mobile-reference/pet-poses.webp?v=1';
 mobilePoses.addEventListener('load',()=>{if(progressDetails?.open)drawPreview()});
}
function syncPhoneWorld(){
 const want=mobileWanted();if(want===phoneScene)return;
 phoneScene=want;c.width=960;c.height=want?840:540;adaptPhoneControls(want);if(want){ensurePhoneArt();s.x=Math.max(260,Math.min(700,s.x));s.target=Math.max(260,Math.min(700,s.target))}
}
function adaptPhoneControls(on){
 if(on&&!phoneDrawer){
  phoneOrder=[...controls.children];
  phoneDrawer=document.createElement('details');phoneDrawer.className='nh-pet-extra';
  const summary=document.createElement('summary');summary.textContent='Mais cuidados e loja';
  const grid=document.createElement('div');grid.className='nh-pet-extra-grid';
  for(const b of phoneOrder){const action=b.dataset.pouAction;if(['feed','pet','shop','reward'].includes(action)||b.dataset.pouToggle==='accessories')grid.append(b)}
  phoneDrawer.append(summary,grid);controls.append(phoneDrawer)
 }else if(!on&&phoneDrawer){controls.append(...phoneOrder);phoneDrawer.remove();phoneDrawer=null;phoneOrder=null}
 const labels={hunger:on?'🍖 Fome ':'🍖 Fome ',clean:on?'💧 Higiene ':'🧼 Limpeza ',happy:on?'💗 Alegria ':'💕 Felicidade '};
 for(const [key,label] of Object.entries(labels)){const node=root.querySelector('[data-pou-value="'+key+'"]')?.parentElement?.firstChild;if(node?.nodeType===3)node.nodeValue=label}
}
const phoneOffset=()=>phoneScene?215:0;
const petSize=stage=>(phoneScene?[475,505,535,565,595]:[120,145,170,195,220])[stage];
function drawMobilePet(g,stage,action,x,y,size,variant){
 ensurePhoneArt();if(!mobilePoses.complete||!mobilePoses.naturalWidth)return false;
 const cell=action==='sleep'?2:['sad','dirty','hungry'].includes(action)?3:['eat','pet'].includes(action)?1:0;
 const w=mobilePoses.naturalWidth/2,h=mobilePoses.naturalHeight/2;
 g.imageSmoothingEnabled=true;g.drawImage(mobilePoses,(cell%2)*w+7,Math.floor(cell/2)*h+7,w-14,h-14,x,y,size,size);
 if(variant&&variant!=='none'&&variant!=='default')drawAccessory(g,variant,x+size*.58,y+size*.045,size*.88);
 return true;
}
const base='https://raw.githubusercontent.com/mts-lucas/POUPY/main/assets/sprites/';const names=['fundo_jardim_1920x1080','cobrinha_idle_32x32','cobrinha_walk_32x32','cobrinha_pet_32x32','cobrinha_eat_32x32','cobrinha_scrub_32x32','cobrinha_hungry_32x32','cobrinha_dirty_32x32','cobrinha_sad_32x32','carne_puft_168x24','osso_puft_168x24','espuma_sabao_24x24'];const im=Object.fromEntries(names.map(n=>[n,new Image()]));let assetsRequested=false;function requestAssets(){if(assetsRequested)return;assetsRequested=true;for(const n of names)im[n].src=base+n+'.png'}const finite=(v,f)=>Number.isFinite(v)?v:f, stat=(v)=>Math.max(0,Math.min(100,finite(v,85)));
function makeState(old={}){const savedBoosts=old.boosts&&typeof old.boosts==='object'?old.boosts:{};
let state={name:old.name||'Poupy',hunger:stat(old.hunger),clean:stat(old.clean),happy:stat(old.happy),energy:stat(old.energy),x:480,target:480,mode:old.sleeping?'sleep':'idle',until:0,last:performance.now(),food:[],nextWalk:0,level:Math.max(1,finite(old.level,1)),xp:Math.max(0,finite(old.xp,0)),coins:old.coins??30,outfit:old.outfit||'none',lastReward:old.lastReward||0,stars:Math.max(0,Math.floor(finite(old.stars,15))),sick:!!old.sick,scene:['garden','meadow','lagoon','space','candy'].includes(old.scene)?old.scene:'garden',ownedScenes:Array.isArray(old.ownedScenes)?old.ownedScenes.filter(x=>['meadow','lagoon','space','candy'].includes(x)):[],boosts:{xp:finite(savedBoosts.xp,0),fresh:finite(savedBoosts.fresh,0),joy:finite(savedBoosts.joy,0)},eatingEmoji:''};
if(old.time){const d=Math.max(0,Math.min(24,(Date.now()-old.time)/3600000));for(const k of ['hunger','clean','happy'])state[k]=Math.max(0,state[k]-d*2);state.energy=Math.max(0,Math.min(100,state.energy+(old.sleeping?d*7200:-d*2)));if(state.mode==='sleep'&&state.energy>=100)state.mode='idle'}
return state;}
let s=makeState(),scope='',cloudReady=false,scopeEpoch=0,cloudLast=0,dirty=false,cloudTimer=0,cloudBusy=false;
const legacyKey='nh-poupy-v2';
function currentContext(){return window.nhQuality?.context()||window.NH_PATCH_BRIDGE?.context()||{}}
function key(c){return c.userId&&c.storyId?'nh-poupy-v3:'+c.userId+':'+c.storyId:''}
function snapshot(){return {name:s.name,hunger:s.hunger,clean:s.clean,happy:s.happy,energy:s.energy,level:s.level,xp:s.xp,outfit:s.outfit,stars:s.stars,sick:s.sick,sleeping:s.mode==='sleep',scene:s.scene,ownedScenes:s.ownedScenes,boosts:s.boosts,time:Date.now()}}
function localRead(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}}
function refreshPet(){root.querySelector('.pou-name').textContent=s.name;updateCareHud();try{renderAccessories()}catch{}needsClock=Date.now();lastPaint=0}
function save(){if(!scope||!cloudReady||scope!==key(currentContext()))return;dirty=true;try{localStorage.setItem(scope,JSON.stringify(snapshot()))}catch{}clearTimeout(cloudTimer);cloudTimer=setTimeout(flush,1200)}
async function flush(){if(cloudBusy||!scope||!cloudReady||!dirty||!navigator.onLine||Date.now()-cloudLast<15000)return;const c=currentContext(),k=key(c);if(k!==scope)return;cloudBusy=true;const data=snapshot(),epoch=scopeEpoch;dirty=false;try{await window.nhQuality.petWrite(c,data);cloudLast=Date.now()}catch{if(epoch===scopeEpoch)dirty=true}finally{cloudBusy=false}}
async function switchScope(){const c=currentContext(),k=key(c);if(k===scope)return;const epoch=++scopeEpoch;scope=k;cloudReady=false;dirty=false;cloudLast=0;const local=k?localRead(k):null;s=makeState(local||{});refreshPet();legacyBtn.hidden=!k||!localRead(legacyKey)||!!localStorage.getItem('nh-poupy-legacy-imported');if(!k)return;
 try{const cloud=await window.nhQuality.petRead(c);if(epoch!==scopeEpoch)return;if(cloud?.state&&Number(cloud.state.time||0)>=Number(local?.time||0)){s=makeState(cloud.state);refreshPet();try{localStorage.setItem(k,JSON.stringify(cloud.state))}catch{}}else if(local)dirty=true}catch{tell('Progresso local disponível. Sincronização será tentada quando houver internet.')}finally{if(epoch===scopeEpoch)cloudReady=true}
}
const legacyBtn=document.createElement('button');legacyBtn.type='button';legacyBtn.textContent='Recuperar pet salvo neste aparelho';legacyBtn.hidden=true;legacyBtn.onclick=()=>{if(!scope||!cloudReady||!confirm('Se este pet antigo é seu, importe neste espaço. Isso substituirá o progresso atual deste pet.'))return;const old=localRead(legacyKey);if(!old)return;s=makeState(old);try{localStorage.setItem('nh-poupy-legacy-imported','1')}catch{}legacyBtn.hidden=true;refreshPet();save();flush()};root.append(legacyBtn);
const ages=[['Bebê',1],['Criança',4],['Jovem',9],['Adolescente',15],['Adulto',23]];const age=()=>ages.reduce((a,v)=>s.level>=v[1]?v:a,ages[0]);const gain=(n)=>{s.xp+=n*(s.boosts.xp>Date.now()?2:1);while(s.xp>=s.level*20){s.xp-=s.level*20;s.level++;if(typeof renderProgress==='function'&&progressDetails.open)renderProgress();if(typeof renderAccessories==='function'&&!accessoryPanel.hidden)renderAccessories();tell('Novo nível! ✨')}save()};const tell=t=>root.querySelector('.pou-message').textContent=t;const sprite=(name,x,y,w,h,f=0,sw=32,sh=32,g=ctx)=>{let a=im[name];if(!a?.naturalWidth)return false;let cols=Math.max(1,Math.floor(a.width/sw)),rows=Math.max(1,Math.floor(a.height/sh));f=Math.floor(f)%(cols*rows);g.imageSmoothingEnabled=false;g.drawImage(a,(f%cols)*sw,Math.floor(f/cols)*sh,sw,sh,x,y,w,h);g.imageSmoothingEnabled=true;return true};let walletBusy=false;async function act(a){if(!scope||!cloudReady||scope!==key(currentContext()))return tell('Aguarde o carregamento do pet.');const t=performance.now();if(careAction(a))return;if((a==='feed'||a==='pet')&&!careAllowed())return;if(a==='rename'){let n=prompt('Nome do bichinho:',s.name);if(n?.trim()){s.name=n.trim().slice(0,16);root.querySelector('.pou-name').textContent=s.name;save()}return}if(a==='feed'||a==='reward'){
 if(walletBusy)return;
 if(a==='feed'&&s.hunger>=100)return tell('Já está satisfeito!');
 if(a==='feed'&&(s.food.length||s.mode==='eat'))return tell('Espere o Poupy terminar a comida.');
 if(!window.nhPoupyWallet)return tell('Carteira ainda não disponível. Entre na sua conta.');
 walletBusy=true;const buttons=root.querySelectorAll('[data-pou-action="feed"],[data-pou-action="reward"]');buttons.forEach(b=>b.disabled=true);
 try{await window.nhPoupyWallet.action(a);
 if(a==='feed'){s.food.push({x:phoneScene?250+Math.random()*460:150+Math.random()*660,t:performance.now()});tell('Comidinha servida! −3 moedas 🍖')}
 else tell('Presente diário: +15 moedas! 🪙');
 save();
 }catch(e){tell(e?.message||'Não foi possível atualizar a carteira.')}
 finally{walletBusy=false;buttons.forEach(b=>b.disabled=false)}
 return;
}if(a==='pet'){s.mode='pet';s.until=t+1800;s.happy=Math.min(100,s.happy+9);gain(3);tell('Carinho recebido! 💕')}save()}const outfitLabels={none:'Sem acessório',bow:'🎀 Laço',cap:'🧢 Boné',glasses:'🕶️ Óculos',crown:'👑 Coroa',tie:'👔 Gravata'};const available=()=>{let a=age()[0];return a==='Bebê'?['none','bow']:a==='Criança'?['none','bow','cap']:a==='Jovem'?['none','cap','glasses']:a==='Adolescente'?['none','cap','glasses','crown']:['none','glasses','crown','tie']};const accessoryPanel=root.querySelector('.pou-accessories-panel');const progressDetails=root.querySelector('.pou-progress-details');const progressPanel=root.querySelector('.pou-progress-panel');const renderAccessories=()=>{const options=available();if(!options.includes(s.outfit)){s.outfit='none';save()}const container=root.querySelector('.pou-accessories-options');container.replaceChildren();for(const id of options){const b=document.createElement('button');b.type='button';b.textContent=outfitLabels[id];b.setAttribute('aria-pressed',String(s.outfit===id));b.addEventListener('click',()=>{s.outfit=id;save();renderAccessories();tell('Acessório escolhido: '+outfitLabels[id])});container.appendChild(b)}};const drawPetFallback=(g,x,y,size)=>{g.save();g.translate(x,y);g.fillStyle='#4b9c4c';g.strokeStyle='#235c3b';g.lineWidth=Math.max(2,size*.025);g.beginPath();g.ellipse(0,size*.53,size*.38,size*.39,0,0,Math.PI*2);g.fill();g.stroke();g.fillStyle='#76c66c';g.beginPath();g.ellipse(size*.07,size*.55,size*.28,size*.26,0,0,Math.PI*2);g.fill();g.fillStyle='#fff';for(const dx of [-.13,.14]){g.beginPath();g.arc(size*dx,size*.35,size*.075,0,Math.PI*2);g.fill();g.fillStyle='#223c2b';g.beginPath();g.arc(size*dx,size*.35,size*.035,0,Math.PI*2);g.fill();g.fillStyle='#fff'}g.strokeStyle='#235c3b';g.lineWidth=Math.max(2,size*.018);g.beginPath();g.arc(0,size*.52,size*.11,0,Math.PI);g.stroke();g.restore()};const accessoryForStage=(stage)=>['bow','cap','glasses','crown','tie'][stage];const drawAccessory=(g,id,x,y,size)=>{if(id==='none')return;g.save();g.translate(x,y);g.scale(size,size);g.lineJoin='round';g.lineCap='round';g.lineWidth=.018;g.strokeStyle='#6d3656';const poly=(pts,fill)=>{g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);g.closePath();g.fillStyle=fill;g.fill();g.stroke()};const oval=(x,y,rx,ry,fill)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();g.stroke()};if(id==='bow'){poly([[.12,.17],[.36,.08],[.33,.33],[.12,.26]],'#ed6e9d');poly([[.36,.08],[.52,.17],[.5,.28],[.33,.33]],'#f38cb2');oval(.34,.22,.055,.055,'#fff1f8')}else if(id==='cap'){poly([[-.29,.23],[-.2,.08],[.18,.08],[.28,.24]],'#8e7bcf');poly([[-.29,.23],[.3,.23],[.37,.27],[-.36,.27]],'#5f55ad')}else if(id==='glasses'){g.strokeStyle='#42324e';g.lineWidth=.035;for(const dx of [-.13,.14]){g.beginPath();g.roundRect(dx-.105,.28,.21,.14,.045);g.stroke()}g.beginPath();g.moveTo(-.025,.33);g.lineTo(.025,.33);g.stroke()}else if(id==='crown'){poly([[-.29,.19],[-.32,-.01],[-.13,.08],[0,-.12],[.14,.08],[.32,-.01],[.29,.19]],'#f6cc61');oval(0,.09,.045,.045,'#f090a8')}else if(id==='tie'){poly([[-.065,.66],[.065,.66],[.095,.74],[0,.87],[-.095,.74]],'#d76a9d');poly([[-.07,.63],[.07,.63],[.055,.69],[-.055,.69]],'#f5a6c5')}g.restore()};const artCache=new Map(),lastArt=new Map();
const activeMotion=new Set(['walk','eat','scrub','pet']);
function getArt(stage,action,frame,variant){
 if(!window.PoupyArt)return null;
 const pose=activeMotion.has(action)?((Math.floor(frame)%12)+12)%12:0,key=[stage,action,pose,variant].join(':');
 let img=artCache.get(key);if(!img){img=new Image();img.decoding='async';img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(window.PoupyArt.svg(stage,action,pose,variant));artCache.set(key,img);if(artCache.size>112)artCache.delete(artCache.keys().next().value)}
 return img;
}
function petArt(g,stage,action,frame,x,y,size,variant='default',isLive=false){
 let img=getArt(stage,action,frame,variant);const key=stage+':'+variant;
 if(img?.complete&&img.naturalWidth){if(isLive)lastArt.set(key,img);g.drawImage(img,x,y,size,size);return true}
 if(isLive){img=lastArt.get(key)||getArt(stage,'idle',0,variant);if(img?.complete&&img.naturalWidth){g.drawImage(img,x,y,size,size);return true}}
 return false
}
let warmed='',warmToken=0;
function warmArt(stage,variant){const key=stage+':'+variant;if(warmed===key)return;warmed=key;const token=++warmToken;lastArt.clear();
 const jobs=[['idle',0],['blink',0],['sad',0],['dirty',0],['hungry',0],...['walk','eat','scrub','pet'].flatMap(a=>Array.from({length:12},(_,f)=>[a,f]))];
 function batch(){if(token!==warmToken)return;for(let i=0;i<5&&jobs.length;i++){const [a,f]=jobs.shift();getArt(stage,a,f,variant)}if(jobs.length)setTimeout(batch,45)}batch()
}
let previewStage=0;const drawPreview=()=>{const imgPreview=root.querySelector('.pou-preview-image');if(!imgPreview)return;const cv=document.createElement('canvas');cv.width=320;cv.height=210;const g=cv.getContext('2d');g.clearRect(0,0,320,210);const size=[132,150,170,185,195][previewStage];const top=(210-size)/2-8;const variant=['bow','cap','glasses','crown','tie'][previewStage];const ok=(mobileWanted()&&drawMobilePet(g,previewStage,'idle',160-size/2,top,size,variant))||petArt(g,previewStage,'idle',0,160-size/2,top,size,variant);if(!ok){if(!progressDetails.open)return;drawPetFallback(g,160-size/2,top,size)}imgPreview.src=cv.toDataURL('image/png');imgPreview.alt='PNG estático, fundo transparente: pet '+ages[previewStage][0]+' com '+outfitLabels[accessoryForStage(previewStage)];root.querySelector('.pou-preview-caption').textContent=ages[previewStage][0]+' · Nível '+ages[previewStage][1]+' · '+outfitLabels[accessoryForStage(previewStage)]+' (imagem estática)'};im.cobrinha_idle_32x32.addEventListener('load',drawPreview);const renderProgress=()=>{const target=root.querySelector('.pou-milestones');target.replaceChildren();ages.forEach(([name,level],i)=>{const row=document.createElement('div');row.className='pou-milestone '+(s.level>=level?(age()[0]===name?'current':'done'):'')+(previewStage===i?' selected':'');row.setAttribute('role','button');row.tabIndex=0;row.setAttribute('aria-label','Pré-visualizar '+name);const select=()=>{previewStage=i;renderProgress()};row.addEventListener('click',select);row.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select()}});const left=document.createElement('span');left.textContent=['👶','🧒','🌱','💗','✨'][i]+' '+name;const right=document.createElement('span');right.textContent='Nível '+level+(s.level>=level?' ✓':' 🔒');row.append(left,right);target.appendChild(row)});if(progressDetails.open)drawPreview();const next=ages.find(a=>a[1]>s.level);root.querySelector('[data-pou-next]').textContent=next?'Sua próxima fase real: '+next[0]+' no nível '+next[1]:'Todas as fases de crescimento desbloqueadas!'};root.querySelectorAll('[data-pou-toggle="accessories"]').forEach(b=>b.addEventListener('click',()=>{accessoryPanel.hidden=!accessoryPanel.hidden;b.setAttribute('aria-expanded',String(!accessoryPanel.hidden));if(!accessoryPanel.hidden)renderAccessories()}));progressDetails.addEventListener('toggle',()=>{if(progressDetails.open)renderProgress()});renderProgress();
// Original additional care mechanics. Pet stars are local rewards, not the shared wallet.
const foods=[
 ['apple','🍎','Maçã',2,12,3],['berries','🫐','Frutas',3,16,5],['carrot','🥕','Cenoura',3,20,2],
 ['sandwich','🥪','Sanduíche',5,30,4],['soup','🥣','Sopa',5,26,8],['cake','🍰','Bolo',6,18,16],
 ['salad','🥗','Salada',6,36,4],['rice','🍙','Bolinho de arroz',8,42,10],['vitamin','💊','Vitamina',5,8,5]
];
const shopItems=[
 ['meadow','🌷','Campo florido',1,12],['lagoon','🌊','Lagoa ao pôr do sol',4,20],['space','🌙','Céu cósmico',9,32],['candy','🍬','Mundo de doces',15,45],
 ['xp','✨','XP em dobro · 10 min',4,10],['fresh','🌿','Saciedade extra · 10 min',6,12],['joy','💖','Alegria extra · 10 min',9,12]
];
const controls=root.querySelector('.pou-controls'), stats=root.querySelector('.pou-stats');
const style=document.createElement('style');
style.textContent=`
#poupy-web .pou-stats{grid-template-columns:repeat(4,minmax(0,1fr))}
#poupy-web .pou-stats>div{overflow-wrap:anywhere}
#poupy-web [data-pou-bar="energy"]{background:#c38aeb}
#poupy-web .pou-local-stars{font-weight:700;color:inherit;white-space:nowrap}
#poupy-web .pou-health-notice{font-size:11px;color:#ad426e;font-weight:700}body.tema-escuro #poupy-web .pou-health-notice{color:#ffc1db}
#poupy-web .pou-evolution{flex-wrap:wrap;gap:5px}
#poupy-web .pou-controls [hidden],#poupy-web [hidden]{display:none!important}
#poupy-web canvas.pou-scrubbing{touch-action:none;cursor:grab}
#poupy-web .pou-care-dialog{box-sizing:border-box;width:min(520px,calc(100vw - 26px));max-height:min(86dvh,650px);overflow:auto;margin:auto;padding:19px;border:1px solid #e9bdd2;border-radius:22px;background:#fff8fb;color:#633954;box-shadow:0 20px 70px #2b142c66;text-align:left}
#poupy-web .pou-care-dialog:not([open]){display:none!important}
#poupy-web .pou-care-dialog::backdrop{background:#24152988;backdrop-filter:blur(3px)}
body.tema-escuro #poupy-web .pou-care-dialog{background:#35273d;color:#f4e0ef;border-color:#6d506b}
#poupy-web .pou-care-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}
#poupy-web .pou-care-head h3{font-size:19px;text-align:left;margin:0;color:inherit}
#poupy-web .pou-care-dialog button{min-height:43px;border:1px solid #b4739755;background:#edcada66;color:inherit;border-radius:12px;padding:9px 11px;font-family:inherit;font-size:13px;text-align:left;line-height:1.3;white-space:normal}
#poupy-web .pou-care-dialog button:disabled{opacity:.45;cursor:default}
#poupy-web .pou-care-dialog button:focus-visible{outline:3px solid #d4769e;outline-offset:2px}
#poupy-web .pou-care-close{width:40px;flex:none;text-align:center!important;font-size:22px!important;padding:0!important}
#poupy-web .pou-care-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#poupy-web .pou-care-list button{display:flex;flex-direction:column;justify-content:center;gap:5px;min-width:0}
#poupy-web .pou-care-dialog small{display:block;font-size:11px;opacity:.9}
#poupy-web .pou-care-dialog p{margin:8px 0;font-size:13px;line-height:1.45}
#poupy-web .pou-care-meta{display:flex;justify-content:space-between;align-items:center;gap:7px}
#poupy-web .pou-game-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin:12px 0}
#poupy-web .pou-care-dialog .pou-game-cell{aspect-ratio:1;min-height:0;text-align:center;padding:4px;font-size:clamp(22px,6vw,36px)}
#poupy-web .pou-care-dialog .pou-game-cell.lit{box-shadow:0 0 0 3px #f1bda5,0 0 20px #e08dba;background:#f3cace;color:#633954;opacity:1}
#poupy-web .pou-care-dialog .pou-game-cell.matched{background:#d6edcb;color:#3d694d;opacity:.65}
#poupy-web .pou-care-footer{margin-top:12px}
@media(max-width:600px){#poupy-web .pou-stats>div{padding-left:2px!important;padding-right:2px!important;font-size:10px!important}#poupy-web .pou-care-dialog{padding:13px}}
`;
document.head.append(style);
const energy=document.createElement('div');energy.innerHTML='⚡ Energia <b data-pou-value="energy">85%</b><div class="pou-track"><div data-pou-bar="energy"></div></div>';stats.append(energy);
const starBadge=document.createElement('span');starBadge.className='pou-local-stars';starBadge.title='Estrelas locais do pet, separadas das moedas da conta';starBadge.innerHTML='⭐ <b data-pou-stars>0</b>';const healthNotice=document.createElement('span');healthNotice.className='pou-health-notice';healthNotice.textContent='💊 Indisposto';healthNotice.hidden=true;root.querySelector('.pou-evolution').append(starBadge,healthNotice);
const rewardBtn=root.querySelector('[data-pou-action="reward"]');
function addControl(action,label){const b=document.createElement('button');b.type='button';b.dataset.pouAction=action;b.textContent=label;controls.insertBefore(b,rewardBtn);return b}
const foodBtn=addControl('food-menu','🍽️ Cardápio'),sleepBtn=addControl('sleep','🌙 Dormir'),playBtn=addControl('play','🎮 Brincar'),shopBtn=addControl('shop','🛍️ Loja');
const finishBathBtn=addControl('bath-finish','✓ Encerrar banho');finishBathBtn.hidden=true;
const bathBtn=root.querySelector('[data-pou-action="bath"]');
const dlg=document.createElement('dialog');dlg.className='pou-care-dialog';dlg.setAttribute('aria-labelledby','pou-care-title');dlg.innerHTML='<div class="pou-care-head"><h3 id="pou-care-title"></h3><button class="pou-care-close" type="button" aria-label="Fechar">×</button></div><div class="pou-care-body"></div>';root.append(dlg);
const careBody=dlg.querySelector('.pou-care-body'),careTitle=dlg.querySelector('h3');let gameSession=0,gameTimer=0,modalKind='';
function button(label,fn,desc){const b=document.createElement('button');b.type='button';const strong=document.createElement('strong');strong.textContent=label;b.append(strong);if(desc){const small=document.createElement('small');small.textContent=desc;b.append(small)}b.addEventListener('click',fn);return b}
function paragraph(t,parent=careBody){const p=document.createElement('p');p.textContent=t;parent.append(p);return p}
function list(parent=careBody){const d=document.createElement('div');d.className='pou-care-list';parent.append(d);return d}
function openCare(title,kind){gameSession++;clearInterval(gameTimer);gameTimer=0;modalKind=kind;careTitle.textContent=title;careBody.replaceChildren();if(!dlg.open)dlg.showModal()}
function closeCare(){gameSession++;clearInterval(gameTimer);gameTimer=0;modalKind='';if(dlg.open)dlg.close()}
dlg.querySelector('.pou-care-close').addEventListener('click',closeCare);
dlg.addEventListener('cancel',e=>{e.preventDefault();closeCare()});
dlg.addEventListener('close',()=>{gameSession++;clearInterval(gameTimer);gameTimer=0;modalKind=''});
function careAllowed(){if(s.mode==='sleep'){tell('O pet está descansando. Acorde-o primeiro.');return false}if(s.mode==='scrub'){tell('Termine o banho antes de fazer outra atividade.');return false}if(s.food.length||s.mode==='eat'||walletBusy){tell('Espere o pet terminar a refeição.');return false}return true}
function renderFood(){if(!careAllowed())return;openCare('Cardápio do pet','food');paragraph('⭐ '+s.stars+' estrelas do pet. Ganhe mais nos minijogos.');if(s.sick)paragraph('O pet está indisposto. Uma vitamina ajuda a recuperar a saúde.');
const grid=list();for(const [id,emoji,name,cost,happyH,happy] of foods){const b=button(emoji+' '+name+' · ⭐'+cost,()=>{if(!careAllowed()||s.stars<cost)return;if(id==='vitamin'&&!s.sick){paragraph('Seu pet não precisa de vitamina agora.');return}if(id!=='vitamin'&&s.hunger>=100){paragraph('Seu pet já está satisfeito.');return} s.stars-=cost;s.hunger=Math.min(100,s.hunger+happyH);s.happy=Math.min(100,s.happy+happy);if(id==='vitamin'){s.sick=false;s.clean=Math.max(5,s.clean);s.hunger=Math.max(5,s.hunger)}s.mode='eat';s.until=performance.now()+1900;s.eatingEmoji=emoji;gain(6);save();closeCare();tell(id==='vitamin'?'Seu pet está melhor! 💗':'Seu pet adorou '+name.toLowerCase()+'! '+emoji)},id==='vitamin'?'Recupera a saúde':('Saciedade +'+happyH+' · alegria +'+happy));b.disabled=s.stars<cost||(id==='vitamin'?!s.sick:s.hunger>=100);grid.append(b)}
}
function renderShop(){openCare('Loja de estrelas','shop');paragraph('⭐ '+s.stars+' estrelas · fundos e bônus exclusivos do pet.');const grid=list();
const base=button('🌱 Jardim original',()=>{s.scene='garden';save();renderShop()},s.scene==='garden'?'Equipado':'Equipar grátis');grid.append(base);
for(const [id,emoji,name,level,cost] of shopItems){const boost=['xp','fresh','joy'].includes(id),owned=!boost&&s.ownedScenes.includes(id),active=boost?s.boosts[id]>Date.now():s.scene===id;const desc=s.level<level?'Desbloqueia no nível '+level:active?(boost?'Bônus ativo':'Equipado'):owned?'Equipar':'⭐ '+cost;const b=button(emoji+' '+name,()=>{if(s.level<level||active)return;if(!owned){if(s.stars<cost)return;s.stars-=cost}if(boost)s.boosts[id]=Date.now()+600000;else{if(!owned)s.ownedScenes.push(id);s.scene=id}save();renderShop()},desc);b.disabled=active||s.level<level||(!owned&&s.stars<cost);grid.append(b)}
}
function sleeping(on,automatic=false){if(on){if(!automatic&&s.energy>=100)return tell('Seu pet já está descansado!');if(!careAllowed())return;s.mode='sleep';s.until=0;s.target=s.x;closeCare();tell('Boa noite! 🌙 A energia está se recuperando.')}else{if(s.mode!=='sleep')return;s.mode='idle';s.target=s.x;s.nextWalk=performance.now()+3000;tell(automatic?'Seu pet acordou cheio de energia! ☀️':'Bom dia! ☀️')}save();updateCareHud()}
function setBath(on){if(on){if(s.clean>=100)return tell('O pet já está limpinho!');if(!careAllowed())return;s.mode='scrub';s.until=Infinity;s.target=s.x;c.classList.add('pou-scrubbing');tell('Esfregue o bichinho com o dedo ou mouse para tirar a sujeira.')}else{if(s.mode!=='scrub')return;s.mode='idle';s.until=0;c.classList.remove('pou-scrubbing');tell(s.clean>=100?'Banho completo! 🫧':'Banho encerrado.')}save();updateCareHud()}
let lastScrub=0;
function scrub(n=5){if(s.mode!=='scrub')return;const now=performance.now();if(now-lastScrub<120)return;lastScrub=now;const before=s.clean;s.clean=Math.min(100,s.clean+n);if(s.clean>before){s.happy=Math.min(100,s.happy+.8);gain(1);if(s.clean>=100)setBath(false);else tell('Limpando… '+Math.round(s.clean)+'% 🫧')}}
function updateCareHud(){root.querySelector('[data-pou-stars]').textContent=s.stars;sleepBtn.textContent=s.mode==='sleep'?(phoneScene?'Acordar':'☀️ Acordar'):phoneScene?'Dormir':'🌙 Dormir';bathBtn.textContent=s.mode==='scrub'?(phoneScene?'Esfregar':'🧽 Esfregar'):phoneScene?'Banho':'🧼 Dar banho';foodBtn.textContent=phoneScene?'Comida':'🍽️ Cardápio';playBtn.textContent=phoneScene?'Brincar':'🎮 Brincar';finishBathBtn.hidden=s.mode!=='scrub';foodBtn.disabled=s.mode==='sleep';playBtn.disabled=s.mode==='sleep';energy.querySelector('b').textContent=Math.round(s.energy)+'%';energy.querySelector('[data-pou-bar]').style.width=s.energy+'%';energy.title=s.sick?'Pet indisposto: cuide da fome, higiene e use vitamina.':'Energia';healthNotice.hidden=!s.sick;
}
function rewardGame(score,kind,session){if(session!==gameSession||!dlg.open)return;gameSession++;clearInterval(gameTimer);gameTimer=0;s.energy=Math.max(0,s.energy-8);const stars=Math.max(2,Math.min(24,score));s.stars+=stars;s.happy=Math.min(100,s.happy+12+Math.floor(stars/2));gain(4+Math.floor(stars/2));save();careBody.replaceChildren();paragraph('Resultado: '+kind);paragraph('⭐ +'+stars+' estrelas · felicidade recuperada · XP ganho');const row=list();row.append(button('Jogar de novo',renderGames),button('Voltar ao pet',closeCare));tell('Seu pet se divertiu! 🎉');updateCareHud()}
function renderGames(){if(!careAllowed())return;if(s.energy<8){tell('O pet precisa dormir antes de brincar.');closeCare();return}openCare('Brincar juntos','play');paragraph('Ganhe estrelas, XP e felicidade. Cada partida usa 8% de energia.');const grid=list();grid.append(button('💗 Caça aos corações',startCatch,'Toque nos corações antes que mudem de lugar.'),button('🧩 Pares coloridos',startPairs,'Encontre os pares escondidos.'),button('🎵 Memória de luzes',startSequence,'Repita o padrão de símbolos.'))}
function gameGrid(count=16){const g=document.createElement('div');g.className='pou-game-grid';const cells=Array.from({length:count},(_,i)=>{const b=document.createElement('button');b.type='button';b.className='pou-game-cell';b.setAttribute('aria-label','Casa '+(i+1));b.textContent='·';g.append(b);return b});careBody.append(g);return cells}
function startCatch(){openCare('Caça aos corações','game');const session=gameSession,deadline=Date.now()+30000;let score=0,target=-1,lastJump=0;const status=paragraph('30s · 0 corações');const cells=gameGrid();function move(){let n;do n=Math.floor(Math.random()*cells.length);while(n===target);target=n;cells.forEach((b,i)=>{b.textContent=i===target?'💗':'·';b.classList.toggle('lit',i===target);b.setAttribute('aria-label',i===target?'Coração':'Casa vazia')});lastJump=Date.now()}cells.forEach((b,i)=>b.addEventListener('click',()=>{if(session!==gameSession||Date.now()>=deadline)return;if(i===target){score++;move();status.textContent=Math.ceil((deadline-Date.now())/1000)+'s · '+score+' corações'}}));move();gameTimer=setInterval(()=>{if(session!==gameSession)return;if(Date.now()>=deadline){rewardGame(score,'Corações: '+score,session);return}if(Date.now()-lastJump>=900)move();status.textContent=Math.ceil((deadline-Date.now())/1000)+'s · '+score+' corações'},100)}
function startPairs(){openCare('Pares coloridos','game');const session=gameSession;const symbols=['🌸','🍋','💜','🍀','🐚','🍊','💎','🍓'];const deck=[...symbols,...symbols];for(let i=deck.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}let first=-1,locked=false,pairs=0,tries=0;const status=paragraph('0 / 8 pares');const cells=gameGrid();cells.forEach((b,i)=>b.addEventListener('click',()=>{if(locked||session!==gameSession||b.disabled||i===first)return;b.textContent=deck[i];b.classList.add('lit');if(first<0){first=i;return}tries++;const one=first;first=-1;if(deck[one]===deck[i]){for(const j of [one,i]){cells[j].disabled=true;cells[j].classList.remove('lit');cells[j].classList.add('matched')}pairs++;status.textContent=pairs+' / 8 pares · '+tries+' tentativas';if(pairs===8)rewardGame(Math.max(8,24-Math.floor(tries/2)),'Todos os pares encontrados!',session)}else{locked=true;setTimeout(()=>{if(session!==gameSession)return;for(const j of [one,i]){cells[j].textContent='·';cells[j].classList.remove('lit')}locked=false},700)}}))}
function startSequence(){openCare('Memória de luzes','game');const session=gameSession;const symbols=['🌸','🌿','💎','🌙'];let seq=[],input=0,ready=false,rounds=0;const status=paragraph('Observe o padrão…');const cells=gameGrid(4);cells.forEach((b,i)=>{b.textContent=symbols[i];b.disabled=true;b.setAttribute('aria-label',symbols[i])});const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));async function next(){seq.push(Math.floor(Math.random()*4));ready=false;input=0;cells.forEach(b=>b.disabled=true);status.textContent='Observe '+seq.length+' luzes';await wait(500);for(const i of seq){if(session!==gameSession)return;cells[i].classList.add('lit');await wait(420);cells[i].classList.remove('lit');await wait(180)}if(session!==gameSession)return;status.textContent='Sua vez! Repita o padrão.';ready=true;cells.forEach(b=>b.disabled=false)}cells.forEach((b,i)=>b.addEventListener('click',()=>{if(!ready||session!==gameSession)return;if(i!==seq[input]){ready=false;rewardGame(rounds*3,'Sequências completas: '+rounds,session);return}input++;if(input===seq.length){rounds++;ready=false;status.textContent='Acertou!';if(rounds===8)rewardGame(24,'Oito sequências completas!',session);else next()}}));next()}
function careAction(a){switch(a){case 'food-menu':renderFood();return true;case 'shop':renderShop();return true;case 'play':renderGames();return true;case 'sleep':sleeping(s.mode!=='sleep');return true;case 'bath':if(s.mode==='scrub')scrub(8);else setBath(true);return true;case 'bath-finish':setBath(false);return true;default:return false}}
function paintNewScene(){const night=s.mode==='sleep',scene=s.scene;if(!night&&scene==='garden')return false;const colors=night?['#242046','#585781','#41476e']:({meadow:['#e5d6f6','#f8e2d4','#9bc79a'],lagoon:['#855891','#ffd0a5','#75b5b6'],space:['#191b43','#6e538e','#7567ad'],candy:['#ffc2db','#fff1d7','#e6b4dc']}[scene]||['#cfe7f4','#e9f5dd','#8ec791']);const sky=ctx.createLinearGradient(0,0,0,540);sky.addColorStop(0,colors[0]);sky.addColorStop(.72,colors[1]);sky.addColorStop(.73,colors[2]);sky.addColorStop(1,colors[2]);ctx.fillStyle=sky;ctx.fillRect(0,0,960,540);ctx.save();if(night||scene==='space'){ctx.fillStyle='#fff0c9';for(let i=0;i<36;i++){const x=(i*137+41)%950,y=(i*71+20)%350;ctx.globalAlpha=.35+(i%4)*.16;ctx.beginPath();ctx.arc(x,y,i%3+1,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;ctx.beginPath();ctx.arc(770,95,39,0,Math.PI*2);ctx.fill();ctx.fillStyle=colors[0];ctx.beginPath();ctx.arc(788,83,35,0,Math.PI*2);ctx.fill()}else{ctx.fillStyle='#fff6ca';ctx.beginPath();ctx.arc(770,107,46,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.35;ctx.fillStyle='#fff';for(let i=0;i<5;i++){ctx.beginPath();ctx.ellipse(100+i*154,75+(i%3)*42,65,20,0,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1}if(!night&&scene!=='space'){for(let i=0;i<22;i++){const x=(i*127+28)%950,y=410+(i*19)%124;ctx.fillStyle=['#fff4c2','#f5a8c7','#f9d9ff'][i%3];ctx.beginPath();ctx.arc(x,y,4+i%5,0,Math.PI*2);ctx.fill()}}ctx.restore();return true}
let needsClock=Date.now();
function updateNeeds(){const now=Date.now(),seconds=Math.max(0,Math.min(86400,(now-needsClock)/1000));if(seconds<.25)return;needsClock=now;const slow=document.hidden||seconds>5;const scale=slow?.12:1;const resting=s.mode==='sleep';s.hunger=Math.max(0,s.hunger-seconds*.023*scale*(s.boosts.fresh>now?.35:1));s.clean=Math.max(0,s.clean-seconds*.014*scale);s.happy=Math.max(0,s.happy-seconds*.019*scale*(s.boosts.joy>now?.35:1));s.energy=Math.max(0,Math.min(100,s.energy+seconds*(resting?2:-.019*scale)));if((s.hunger<=2||s.clean<=2)&&!s.sick){s.sick=true;tell('Seu pet está indisposto. Cuide dele e use uma vitamina.');save()}if(resting&&s.energy>=100)sleeping(false,true);else if(s.energy<=0&&!resting&&s.mode!=='scrub'&&s.mode!=='eat'&&!s.food.length&&!walletBusy)sleeping(true,true)}

root.querySelectorAll('[data-pou-action]').forEach(b=>b.addEventListener('click',()=>act(b.dataset.pouAction)));function inPet(e){const r=c.getBoundingClientRect();if(!r.width||!r.height)return false;const x=(e.clientX-r.left)*960/r.width,y=(e.clientY-r.top)*c.height/r.height-phoneOffset();const size=petSize(ages.findIndex(v=>v[0]===age()[0]));return Math.abs(x-s.x)<size*.58&&y>485-size&&y<520}
let scrubbingPointer=null,lastScrubPoint=null;
c.addEventListener('pointerdown',e=>{if(!inPet(e))return;if(s.mode==='scrub'){e.preventDefault();scrubbingPointer=e.pointerId;lastScrubPoint=[e.clientX,e.clientY];try{c.setPointerCapture(e.pointerId)}catch{}scrub(4)}else act('pet')});
c.addEventListener('pointermove',e=>{if(s.mode!=='scrub'||scrubbingPointer!==e.pointerId||!inPet(e))return;if(lastScrubPoint&&Math.hypot(e.clientX-lastScrubPoint[0],e.clientY-lastScrubPoint[1])<5)return;lastScrubPoint=[e.clientX,e.clientY];scrub(5)});
for(const event of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(event,()=>{scrubbingPointer=null;lastScrubPoint=null});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const pose={mode:'idle',since:0,scaleX:1,scaleY:1,tilt:0,lift:0,dir:1,lastX:s.x};
let lastHud=0,lastPaint=0,visible=true;
if('IntersectionObserver'in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;lastPaint=0},{rootMargin:'80px'}).observe(c);
function motion(mode,t,dt){
 if(mode!==pose.mode){pose.mode=mode;pose.since=t}
 const elapsed=Math.max(0,t-pose.since)/1000,sec=t/1000,walk=mode==='walk',phase=elapsed*(walk?2.65:mode==='eat'?2.6:mode==='scrub'?1.8:1.6)*Math.PI*2,breath=Math.sin(sec*2.15);
 const direction=Math.sign(s.x-pose.lastX)||pose.dir;pose.lastX=s.x;if(walk)pose.dir=direction;
 const attack=ease(elapsed/.16),decay=['pet','scrub','eat'].includes(mode)?ease((s.until-t)/220):1,amp=attack*decay;
 let x=1+.013*breath,y=1+.021*breath,tilt=.012*Math.sin(sec*1.4),lift=0;
 if(walk){const step=Math.sin(phase);lift=(3+7*Math.abs(step))*attack;x=1+.035*Math.cos(phase*2)*amp;y=1-.045*Math.cos(phase*2)*amp;tilt=(pose.dir*.06+step*.035)*amp}
 if(mode==='pet'){const p=Math.sin(phase);lift=Math.max(0,p)*12*amp;x=1-.045*p*amp;y=1+.065*p*amp;tilt=.075*Math.sin(phase*.5)*amp}
 if(mode==='eat'){const p=Math.sin(phase);x=1+.045*p*amp;y=1-.035*p*amp;tilt=pose.dir*.045*amp;lift=2*Math.abs(p)*amp}
 if(mode==='scrub'){lift=3*Math.abs(Math.sin(phase))*amp;tilt=.075*Math.sin(phase)*amp;x=1+.025*Math.sin(phase*2)*amp;y=1-.025*Math.sin(phase*2)*amp}
 if(['sad','hungry','dirty'].includes(mode)){y=.965+.01*breath;tilt=-.045}
 if(reduced.matches){x=y=1;tilt=lift=0}
 const blend=1-Math.exp(-Math.max(.001,dt)*16);pose.scaleX+=(x-pose.scaleX)*blend;pose.scaleY+=(y-pose.scaleY)*blend;pose.tilt+=(tilt-pose.tilt)*blend;pose.lift+=(lift-pose.lift)*blend;
 let face=mode;const blinkTime=((sec+1.37)%5.3);if(mode==='idle'&&blinkTime<.15&&!reduced.matches)face='blink';
 return {face,frame:reduced.matches?0:Math.floor(phase/(2*Math.PI)*12)%12,elapsed,amp};
}
function heart(g,x,y,r,alpha){g.save();g.translate(x,y);g.scale(r,r);g.globalAlpha=alpha;g.fillStyle='#ef78a5';g.beginPath();g.moveTo(0,.9);g.bezierCurveTo(-1.6,-.1,-.95,-1.15,0,-.47);g.bezierCurveTo(.95,-1.15,1.6,-.1,0,.9);g.fill();g.fillStyle='#ffe0ed';g.beginPath();g.ellipse(-.45,-.37,.2,.1,-.6,0,Math.PI*2);g.fill();g.restore()}
function sparkle(g,x,y,r,alpha,color){g.save();g.globalAlpha=alpha;g.fillStyle=color;g.beginPath();g.moveTo(x,y-r);g.quadraticCurveTo(x+r*.16,y-r*.15,x+r,y);g.quadraticCurveTo(x+r*.16,y+r*.16,x,y+r);g.quadraticCurveTo(x-r*.16,y+r*.16,x-r,y);g.quadraticCurveTo(x-r*.16,y-r*.16,x,y-r);g.fill();g.restore()}
function bubble(g,x,y,r,alpha){g.save();g.globalAlpha=alpha;const gr=g.createRadialGradient(x-r*.35,y-r*.45,0,x,y,r);gr.addColorStop(0,'#ffffffdd');gr.addColorStop(.5,'#e0f8ff66');gr.addColorStop(1,'#80d7ef99');g.fillStyle=gr;g.strokeStyle='#d9f8ffdd';g.lineWidth=1.5;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();g.stroke();g.fillStyle='#fff';g.beginPath();g.ellipse(x-r*.33,y-r*.4,r*.23,r*.12,-.7,0,Math.PI*2);g.fill();g.restore()}
function effects(g,m,p,size){
 if(reduced.matches)return;const t=p.elapsed,head=485-size*.83-pose.lift,amp=p.amp;
 if(m==='pet'){for(let i=0;i<7;i++){const q=(t*.82+i/7)%1,alpha=Math.sin(Math.PI*q)*amp,x=s.x+Math.sin(i*2.4+q*1.3)*size*.49,y=head+size*.20-q*size*.72;heart(g,x,y,5+q*8,alpha*.95)}}
 if(m==='scrub'){for(let i=0;i<12;i++){const q=(t*.67+i/12)%1,alpha=Math.sin(Math.PI*q)*amp,x=s.x+Math.sin(i*2.4+q*2.4)*size*.62,y=485-size*.24-q*size*.95;bubble(g,x,y,4+(i%4)*2.3+q*4,alpha*.84)}}
 if(m==='eat'){for(let i=0;i<5;i++){const q=(t*1.4+i/5)%1,alpha=Math.sin(Math.PI*q)*amp;sparkle(g,s.x+Math.cos(i*2.4+q)*size*.42,head+size*.25-q*size*.4,3+q*4,alpha,'#fff0a8')}}
}
function background(){
 if(phoneScene){
  ensurePhoneArt();
  if(s.scene==='garden'&&s.mode!=='sleep'&&mobileGarden.complete&&mobileGarden.naturalWidth){
   const ratio=Math.max(c.width/mobileGarden.naturalWidth,c.height/mobileGarden.naturalHeight),w=mobileGarden.naturalWidth*ratio,h=mobileGarden.naturalHeight*ratio;
   ctx.imageSmoothingEnabled=true;ctx.drawImage(mobileGarden,(960-w)/2,(840-h)*.32,w,h);return;
  }
  ctx.save();ctx.scale(1,c.height/540);
 }
 if(paintNewScene()){if(phoneScene)ctx.restore();return}const garden=im.fundo_jardim_1920x1080;if(garden?.naturalWidth){ctx.imageSmoothingEnabled=false;ctx.drawImage(garden,0,0,960,540);ctx.imageSmoothingEnabled=true}
 else{const sky=ctx.createLinearGradient(0,0,0,540);sky.addColorStop(0,'#a7d8f2');sky.addColorStop(.75,'#e8f8f3');sky.addColorStop(.751,'#9ed39c');sky.addColorStop(1,'#69b46d');ctx.fillStyle=sky;ctx.fillRect(0,0,960,540)}
 if(phoneScene)ctx.restore();
}
function draw(t,dt){
 ctx.clearRect(0,0,960,c.height);background();ctx.save();ctx.translate(0,phoneOffset());
 for(const f of s.food){if(!sprite('carne_puft_168x24',f.x-35,445,70,35,Math.floor(t/140),24,24)){ctx.fillStyle='#d97b58';ctx.beginPath();ctx.ellipse(f.x,466,17,11,0,0,Math.PI*2);ctx.fill()}}
 let m=s.mode;if(m==='idle')m=s.sick?'sad':s.hunger<20?'hungry':s.clean<20?'dirty':s.happy<20?'sad':s.energy<20?'blink':'idle';
 const stage=ages.findIndex(v=>v[0]===age()[0]),size=petSize(stage),p=motion(m,t,dt);if(!phoneScene||!mobilePoses?.complete||!mobilePoses?.naturalWidth)warmArt(stage,s.outfit);
 ctx.save();ctx.globalAlpha=.17;ctx.fillStyle='#3c6040';ctx.beginPath();ctx.ellipse(s.x,480,size*.31*(1-pose.lift/80),size*.055,0,0,Math.PI*2);ctx.fill();ctx.restore();
 ctx.save();ctx.translate(s.x,485-pose.lift);ctx.rotate(pose.tilt);ctx.scale(pose.scaleX*(phoneScene&&m==='walk'&&pose.dir<0?-1:1),pose.scaleY);
 if(!(phoneScene&&drawMobilePet(ctx,stage,p.face,-size/2,-size,size,s.outfit))&&!petArt(ctx,stage,p.face,p.frame,-size/2,-size,size,s.outfit,true)){if(!sprite('cobrinha_'+m+'_32x32',-size/2,-size,size,size,Math.floor(t/235),32,32))drawPetFallback(ctx,0,-size,size)}ctx.restore();
 effects(ctx,m,p,size);
 if(m==='sleep'){ctx.save();ctx.fillStyle='#e8defe';ctx.font='bold 24px system-ui';for(let i=0;i<3;i++){const q=reduced.matches?0:((t/1800+i/3)%1);ctx.globalAlpha=.9*(1-q);ctx.fillText('Z',s.x+size*.35+i*12,485-size+10-q*38)}ctx.restore()}
 if(m==='eat'&&s.eatingEmoji){ctx.save();ctx.font='32px system-ui';ctx.fillText(s.eatingEmoji,s.x+size*.39,485-size*.39);ctx.restore()}
 if(s.sick||s.happy<20||s.clean<20){ctx.save();ctx.font=phoneScene?'32px system-ui':'24px system-ui';ctx.textAlign='center';ctx.fillText(s.sick?'💊':s.clean<20?'🫧':'💧',s.x,485-size-12);ctx.restore()}
 ctx.restore();

}
function loop(t){if(!visible||document.hidden||!c.getClientRects().length||!scope||!cloudReady){s.last=t;setTimeout(()=>requestAnimationFrame(loop),350);return}requestAssets();syncPhoneWorld();const dt=Math.max(0,Math.min(.08,(t-s.last)/1000));s.last=t;
 updateNeeds();
 if(t>s.until&&['pet','eat'].includes(s.mode)){s.mode='idle';s.eatingEmoji=''}
 if(s.mode==='idle'&&s.food.length)s.target=s.food[0].x;else if(s.mode==='idle'&&t>s.nextWalk){s.target=phoneScene?260+Math.random()*440:160+Math.random()*640;s.nextWalk=t+4500}
 if(!['scrub','pet','eat','sleep'].includes(s.mode)){let dx=s.target-s.x;if(Math.abs(dx)>3){s.x+=Math.sign(dx)*Math.min(Math.abs(dx),dt*85);s.mode='walk'}else s.mode='idle';if(s.food.length&&Math.abs(s.x-s.food[0].x)<28){s.food.shift();s.eatingEmoji='🍖';s.mode='eat';s.until=t+1900;s.hunger=Math.min(100,s.hunger+18);gain(8);s.happy=Math.min(100,s.happy+4);tell('Nhac! Que delícia! 🍖');save()}}
 if(s.mode==='scrub'&&t+dt*1000>=s.until)save();
 if(visible&&!document.hidden&&c.getClientRects().length&&t-lastPaint>=1000/60-1){draw(t,Math.min(.08,Math.max(dt,(t-lastPaint)/1000)));lastPaint=t}
 if(t-lastHud>=160){lastHud=t;updateCareHud();for(let k of ['hunger','clean','happy']){root.querySelector('[data-pou-value='+k+']').textContent=Math.round(s[k])+'%';root.querySelector('[data-pou-bar='+k+']').style.width=s[k]+'%'}root.querySelector('[data-pou-level]').textContent='Nível '+s.level+' · '+age()[0];root.querySelector('[data-pou-xp]').style.width=(s.xp/(s.level*20)*100)+'%';const balance=window.nhPoupyWallet?.balance();root.querySelector('[data-pou-coins]').textContent=Number.isInteger(balance)?balance:'—'}
 requestAnimationFrame(loop)
}
root.querySelector('.pou-name').textContent=s.name;updateCareHud();setInterval(()=>{if(scope!==key(currentContext()))switchScope();if(visible&&!document.hidden&&scope&&cloudReady){updateNeeds();save();flush()}},30000);window.addEventListener('nh-pet-context',switchScope);window.addEventListener('online',flush);window.addEventListener('pagehide',()=>{save();flush()});document.addEventListener('visibilitychange',()=>{if(document.hidden){save();flush()}else switchScope()});switchScope();requestAnimationFrame(loop)})();

