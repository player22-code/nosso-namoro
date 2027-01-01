/* Poupy Home — original expansion of the existing pet; no casino wallet or remote sprite requests. */
(()=>{
'use strict';
const root=document.getElementById('poupy-web');
if(!root)return;
const database=()=>typeof db!=='undefined'?db:null;
const context=()=>window.nhQuality?.context?.()||{};
const scopeOf=c=>c.userId&&(c.modo==='solo'||(c.modo==='casal'&&c.storyId))?(c.modo==='solo'?'solo:'+c.userId:'story:'+c.storyId):'';
const identity=c=>scopeOf(c)?scopeOf(c)+':'+c.userId:'';
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const cached=c=>read('nh-poupy4:'+identity(c));
window.NHPoupy4={cached,preview:async c=>{
 const key=scopeOf(c);if(!key||!database())return null;
 const {data,error}=await database().from('nh_poupy4').select('state,revision,updated_at').eq('scope',key).maybeSingle();
 if(error)throw error;return data;
}};
const $=s=>root.querySelector(s), e=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
const uuid=()=>crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),(v,i)=>((i===6?(v&15)|64:i===8?(v&63)|128:v).toString(16).padStart(2,'0'))).join('').replace(/^(........)(....)(....)(....)/,'$1-$2-$3-$4-');
const button=(txt,fn,cls='')=>{let b=e('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b};
const rooms={living:['Sala','🛋️'],bedroom:['Quarto','🛏️'],kitchen:['Cozinha','🍳'],bathroom:['Banheiro','🛁'],garden:['Jardim','🌿']};
const food={apple:['Maçã','🍎',3,18],soup:['Sopa','🍲',5,28],cake:['Bolo','🍰',6,20],fish:['Peixe','🐟',7,35],salad:['Salada','🥗',5,25],vitamin:['Vitamina','💊',8,0]};
const clothes={none:['Sem acessório','♡',0],bow:['Laço','🎀',0],cap:['Boné','🧢',0],glasses:['Óculos','🕶️',0],crown:['Coroa','👑',0],tie:['Gravata','👔',0],scarf:['Cachecol','🧣',16],flower:['Flor','🌼',16],star:['Estrela','⭐',25]};
const decor={bed:['Cama','🛏️',0,'bedroom',50,72],table:['Mesa','🍽️',0,'kitchen',50,79],bath:['Banheira','🛁',0,'bathroom',50,72],sofa:['Sofá','🛋️',0,'living',25,65],plant:['Planta','🪴',0,'garden',20,69],lamp:['Luminária','🪔',15,'bedroom',80,52],rug:['Tapete','🟤',18,'living',50,85],ball:['Bola','⚽',12,'living',77,81],teddy:['Ursinho','🧸',18,'bedroom',63,76],flowers:['Flores','💐',14,'garden',78,68],fountain:['Fonte','⛲',30,'garden',60,55],chair:['Cadeira','🪑',18,'kitchen',25,72],duck:['Patinho','🐤',12,'bathroom',75,81]};
const games={hearts:['Caça aos corações','💗','Toque nos corações antes que mudem de lugar.'],memory:['Memória','🧩','Encontre os pares de cartas.'],sequence:['Sequência','🎨','Repita a ordem das cores.'],race:['Corrida','🏁','Desvie dos obstáculos mudando de pista.'],fishing:['Pesca','🎣','Fisgue quando a boia entrar na zona verde.'],garden:['Jardinagem','🌱','Regue as plantinhas que pedirem água.'],cook:['Culinária','🍳','Monte os pedidos na ordem correta.'],platform:['Saltos','🐾','Pule na hora certa para passar pelos obstáculos.'],rhythm:['Ritmo','🎵','Toque no pulso quando o marcador entrar na zona.']};
const age=l=>l>=50?['Especial',4]:l>=23?['Adulto',4]:l>=15?['Adolescente',3]:l>=9?['Jovem',2]:l>=4?['Criança',1]:['Bebê',0];
let c={},id='',state=null,revision=0,epoch=0,channel=null,busy=false,ready=false,room='living',placement='',panel='',session=null,status='Conectando…',lastSync=0,lastMove=0,moodUntil=0,mood='idle',petX=55,frame=0,paintKey='',sound=false,notify=false,effects=false,audioCtx=null,dragging=null,ignoreClick=0,activity=null,foodDrag=null,foodClickUntil=0;
const animationCache=new Map();
root.classList.add('p4-live');
root.innerHTML=`<div class="p4">
<header class="p4-head"><div class="p4-identity"><img class="p4-avatar" alt="" hidden><div class="p4-identity-copy"><div class="p4-kicker" data-p4-mode>Nosso pet</div><h2 id="p4-name">Poupy</h2><button type="button" class="p4-textbtn" data-p4-panel="settings">Editar perfil</button></div></div><div class="p4-wallet"><span>Moedas do pet</span><strong><span class="p4-coin-mark" aria-hidden="true">✦</span> <b id="p4-coins">—</b></strong><button type="button" class="p4-textbtn" data-p4-panel="progress">Progresso ›</button></div></header>
<div class="p4-xp"><span id="p4-level"><span id="p4-level-number">Nível 1</span><span id="p4-level-age"></span></span><progress id="p4-xp" max="20" value="0" aria-label="Experiência"></progress><small id="p4-xp-text"></small></div>
<div class="p4-world">
 <nav class="p4-rooms" aria-label="Cômodos do pet"></nav>
 <div class="p4-stage" data-room="living" aria-label="Cômodo interativo"><div class="p4-wall"></div><div class="p4-floor"></div><div class="p4-window"><span></span></div><div class="p4-roomlabel"></div><div class="p4-furniture"></div><div class="p4-petwrap"><div class="p4-shadow"></div><button type="button" class="p4-pet" aria-label="Dar carinho ao Poupy"><img alt="Poupy" draggable="false"><span class="p4-extra-outfit"></span></button><div class="p4-petbubble" aria-hidden="true"></div></div><div class="p4-fixtures"></div><div class="p4-scene-fx" aria-hidden="true"></div><div class="p4-away" hidden><span>O Poupy está dormindo no quarto.</span><button type="button">Ir ao quarto</button></div><div class="p4-placing" hidden></div><div class="p4-night" hidden></div></div>
 <div class="p4-mood"><span id="p4-mood">Preparando o cantinho…</span><button type="button" class="p4-textbtn" data-p4-panel="decor">Decorar ›</button></div>
</div>
<div class="p4-needs" aria-label="Necessidades"></div>
<div class="p4-actions" aria-label="Cuidados"></div>
<div class="p4-menu"><button type="button" data-p4-panel="shop"><span class="p4-menu-icon" aria-hidden="true">🛍️</span><span>Loja</span></button><button type="button" data-p4-panel="games"><span class="p4-menu-icon" aria-hidden="true">🎮</span><span>Jogos</span></button><button type="button" data-p4-panel="missions"><span class="p4-menu-icon" aria-hidden="true">📋</span><span>Missões</span></button><button type="button" data-p4-panel="history"><span class="p4-menu-icon" aria-hidden="true">🗓️</span><span>Atividade</span></button></div>
<p class="p4-status" role="status" aria-live="polite" id="p4-status">Entre na sua conta para cuidar do Poupy.</p>
<button type="button" class="p4-retry" hidden>Sincronizar agora</button>
<dialog class="p4-dialog" aria-labelledby="p4-panel-title"><header><h3 id="p4-panel-title"></h3><span class="p4-bag" hidden aria-label="Itens no inventário">🛍 <b>0</b></span><button type="button" class="p4-close" aria-label="Fechar">×</button></header><div class="p4-content"></div><p class="p4-modal-status" role="status" aria-live="polite"></p></dialog>
</div>`;
const dlg=$('.p4-dialog'),content=$('.p4-content'),stage=$('.p4-stage'),pet=$('.p4-pet'),petImg=pet.querySelector('img');
pet.classList.add('p4-art-fallback');petImg.addEventListener('load',()=>pet.classList.remove('p4-art-fallback'));petImg.addEventListener('error',()=>pet.classList.add('p4-art-fallback'));
function say(t){status=t;$('#p4-status').textContent=t;$('.p4-modal-status').textContent=t;$('.p4-retry').hidden=!!ready&&navigator.onLine&&!queued().length}
function queued(){return id?read('nh-poupy4-queue:'+id)||[]:[]}
function queueSave(list,which=id){return write('nh-poupy4-queue:'+which,list)}
function isVisible(){return !document.hidden&&root.getClientRects().length>0}
const roomCare={feed:'kitchen',medicine:'kitchen',bath:'bathroom',sleep:'bedroom',pet:'living',toy:'living',garden:'garden',start_game:'living'};
const activityNow=()=>activity&&activity.room===room&&activity.epoch===epoch&&Date.now()<activity.until?activity:null;
function accept(row,expected=epoch){if(expected!==epoch||!row?.state||Number(row.revision)<revision)return false;state=row.state;revision=Number(row.revision)||0;if(id)write('nh-poupy4:'+id,{state,revision,updated_at:row.updated_at});render();drawPet();return true}
function offlineError(err){return !navigator.onLine||!err?.code&&/fetch|network|timeout|connection|failed|load/i.test(String(err?.message||err))}
async function rpc(action,value='',extra={},nonce=uuid(),ctx=c){
 const client=database();if(!client)throw new Error('Conexão indisponível');
 const {data,error}=await client.rpc('nh_poupy4_action',{p_story:ctx.storyId||null,p_solo:ctx.modo==='solo',p_action:action,p_value:String(value),p_nonce:nonce,p_extra:extra});
 if(error)throw error;if(!data?.state)throw new Error('Resposta inválida do servidor');return data;
}
async function sync(force=false){
 if(!id||busy||!navigator.onLine||!isVisible()&&!force)return;
 const ek=epoch,ctx={...c},which=id;busy=true;lastSync=Date.now();if(!state)render();
 try{
  const row=await rpc('sync','',{},uuid(),ctx);if(ek!==epoch)return;accept(row,ek);ready=true;
  let list=queued();
  for(const op of list.slice()){
   if(ek!==epoch)break;
   try{const data=await rpc(op.action,op.value,op.extra,op.nonce,ctx);if(ek!==epoch)break;accept(data,ek);say(data.message||'Ação sincronizada')}
   catch(err){if(offlineError(err))throw err;say('Ação pendente não aplicada: '+(err.message||'verifique o item'))}
   list=list.filter(x=>x.nonce!==op.nonce);queueSave(list,which);
  }
  if(ek===epoch){if(!status.startsWith('Ação pendente'))say('Progresso salvo · '+(ctx.modo==='casal'?'compartilhado':'individual'));render()}
 }catch(err){if(ek===epoch){ready=false;say(state?'Sem sincronização · novas ações ficam pendentes':'Não foi possível carregar. Toque em sincronizar.');render()}}
 finally{if(ek===epoch){busy=false;render()}}
}
function enqueue(op){let list=queued();if(list.length>=30){say('Fila cheia. Conecte-se à internet.');return false}if(!queueSave([...list,op])){say('Sem espaço para salvar a ação. Tente com internet.');return false}say('Ação pendente · '+(list.length+1)+' na fila');render();return true}
async function action(kind,value='',extra={},options={}){
 if(!id||!state){say('Aguarde o carregamento do pet.');return null}
 if(roomCare[kind]&&roomCare[kind]!==room){say('Esta ação está disponível em '+rooms[roomCare[kind]][0]+'.');return null}
 if(state.sleeping&&['feed','medicine','bath','pet','toy','garden','start_game'].includes(kind)){say('Acorde o Poupy no quarto primeiro.');return null}
 if(busy||activityNow()&&roomCare[kind]){say('Aguarde o Poupy terminar a atividade.');return null}
 const actionRoom=room,ctx={...c},ek=epoch,op={action:kind,value,extra,nonce:options.nonce||uuid()},canQueue=!['start_game','finish_game'].includes(kind);
 if(!navigator.onLine||!ready){if(canQueue)enqueue(op);else say('Conecte-se à internet para jogar.');return null}
 busy=true;
 try{
  const row=await rpc(kind,value,extra,op.nonce,ctx);if(ek!==epoch)return null;
  if(room===actionRoom)animate(kind,value,options,row.state);accept(row,ek);say(row.message||'Progresso salvo');if(sound&&navigator.vibrate)navigator.vibrate(22);playEffect();
  if(panel&&panel!=='game')renderPanel();if(kind==='buy'&&options.purchase&&panel==='shop')window.nhUX?.flyTo(options.purchase.from,$('.p4-bag'),options.purchase.icon,dlg);return row;
 }catch(err){if(ek===epoch){if(offlineError(err)){ready=false;if(canQueue)enqueue(op);else say('Partida sem conexão. Tente novamente.')}else say(err.message||'Não foi possível concluir.');if(panel&&panel!=='game')renderPanel()}return null}
 finally{if(ek===epoch){busy=false;render()}}
}
function closePanel(){if(dlg.open)dlg.close();else stopGame();panel=''}
function switchScope(){
 const next=context(),newId=identity(next);
 if(id===newId)return;
 epoch++;if(channel&&database())database().removeChannel(channel);channel=null;closePanel();placement='';c={...next};id=newId;revision=0;ready=false;busy=false;state=null;
 room='living';clearActivity();petX=55;mood='idle';moodUntil=0;lastSync=0;paintKey='';status=id?'Carregando o Poupy…':'Entre no modo casal ou solo para cuidar do Poupy.';
 if(id){const local=cached(c);if(local)accept(local);const key=scopeOf(c),ek=epoch;
  if(database())channel=database().channel('p4:'+key+':'+uuid()).on('postgres_changes',{event:'*',schema:'public',table:'nh_poupy4',filter:'scope=eq.'+key},payload=>{
   if(ek===epoch&&payload.new?.state){accept(payload.new,ek);if(panel&&panel!=='game')renderPanel()}
  }).subscribe();
 }
 render();if(id)sync();
}
/* Room-local interactions. Shared progress remains handled by the existing RPC. */
function clearActivity(){
 activity=null;moodUntil=0;stage.dataset.activity='';$('.p4-scene-fx').replaceChildren();
 cancelFoodDrag();paintKey='';
}
function point(ev){const r=stage.getBoundingClientRect();return {x:(ev.clientX-r.left)/r.width*100,y:(ev.clientY-r.top)/r.height*100}}
function centerOf(node){const a=node.getBoundingClientRect(),b=stage.getBoundingClientRect();return {x:(a.left+a.width/2-b.left)/b.width*100,y:(a.top+a.height/2-b.top)/b.height*100}}
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
function fixturePosition(key){
 const d=decor[key],saved=state?.decor?.[key],x=Number(saved?.x??d[4]),y=Number(saved?.y??d[5]);
 return boundedPosition(key,x,y);
}
function boundedPosition(key,x,y){
 const fixture=['bed','bath','table'].includes(key);
 return {x:fixture?clamp(x,key==='table'?43:36,key==='table'?57:64):clamp(x,10,90),y:fixture?clamp(y,key==='table'?75:56,key==='table'?81:76):clamp(y,43,90)};
}
/* Saved furniture coordinates stay unchanged. The bedroom and bathroom
   reserve a foreground walking lane; only the drawing coordinates are offset. */
const rearFurniture=key=>key==='bed'||key==='bath';
function scenePosition(key,saved=fixturePosition(key)){return {x:saved.x,y:saved.y-(rearFurniture(key)?12:0)}}
function savedPosition(key,x,y){return boundedPosition(key,x,y+(rearFurniture(key)?12:0))}
function floorLane(which){const key=which==='bedroom'?'bed':which==='bathroom'?'bath':null;if(!key)return 55;return fixturePosition(key).x<=50?76:24}
function placeAt(n,key){const pos=scenePosition(key);n.style.left=pos.x+'%';n.style.top=pos.y+'%';return pos}
function effect(cls,txt,parent=$('.p4-scene-fx')){const n=e('span',cls,txt);n.setAttribute('aria-hidden','true');parent.append(n);return n}
function burst(x,y,icons,cls='p4-particle',delay=0){
 for(let i=0;i<icons.length;i++){const n=effect(cls,icons[i]);n.style.left=x+'%';n.style.top=y+'%';n.style.setProperty('--dx',((i-(icons.length-1)/2)*18)+'px');n.style.setProperty('--dy',(-28-(i%3)*12)+'px');n.style.animationDelay=(delay+i*80)+'ms'}
}
function animate(kind,value,options,nextState){
 const fx=$('.p4-scene-fx');fx.replaceChildren();
 const now=Date.now(),type=kind==='sleep'?(nextState.sleeping?'sleep':'wake'):kind;
 const duration={feed:2500,medicine:2200,bath:3400,sleep:1250,wake:1000,pet:1800,toy:2000,garden:2200,finish_game:1500}[type];
 if(!duration||(['finish_game'].includes(type)&&room!=='living'))return;
 activity={kind:type,start:now,until:now+duration,room,epoch,value};stage.dataset.activity=type;moodUntil=now+duration;paintKey='';
 const mouth=centerOf(pet);mouth.y+=3;
 if(type==='feed'||type==='medicine'){
   const from=options?.visual?.from||{x:52,y:72};const n=effect('p4-food-flight',food[value]?.[1]||'🍎');n.style.left=from.x+'%';n.style.top=from.y+'%';n.style.setProperty('--to-x',mouth.x+'%');n.style.setProperty('--to-y',mouth.y+'%');
   burst(mouth.x,mouth.y,['·','✦','·','✧','·'],'p4-crumb',700);
   burst(mouth.x,mouth.y-9,['♡','✦'],'p4-particle',1700);
 }else if(type==='pet'||type==='finish_game'){burst(mouth.x,mouth.y-15,['♡','♥','♡','♥'],'p4-particle',60)}
 else if(type==='toy'){const n=effect('p4-toy-ball','⚽');n.style.left=mouth.x+'%';n.style.top=(mouth.y+15)+'%';burst(mouth.x,mouth.y-12,['✦','♡','✦'],'p4-particle',500)}
 else if(type==='garden'){const pos=fixturePosition('plant');const n=effect('p4-watering','💧');n.style.left=pos.x+'%';n.style.top=(pos.y-10)+'%';burst(pos.x,pos.y,['💧','✦','🌱','💧'],'p4-particle',260)}
}
function setRoom(next){
 if(room===next)return;
 if(panel==='game')closePanel();
 placement='';clearActivity();room=next;petX=next==='kitchen'?50:floorLane(next);lastMove=Date.now();renderRoom();render();drawPet();
}
function renderFood(table){
 const available=Object.keys(food).filter(key=>(Number(state?.inventory?.[key])||0)>0&&(key!=='vitamin'||state?.sick));
 const tray=e('div','p4-meal-tray');table.append(tray);
 if(!available.length){tray.append(e('span','p4-empty-table','Sem alimentos na mesa'));return}
 tray.dataset.count=String(available.length);
 for(const key of available){const d=food[key],count=Number(state.inventory[key]);const b=button('',ev=>{if(Date.now()<foodClickUntil||placement)return;serveFood(key,centerOf(b))},'p4-food');
  b.dataset.food=key;b.setAttribute('aria-label',d[0]+', '+count+' disponível'+(count===1?'':'is')+'. Toque ou arraste para o Poupy');b.title=d[0];
  b.disabled=!!state.sleeping;b.append(e('span','p4-food-icon',d[1]),e('small','p4-food-count',String(count)));
  b.addEventListener('pointerdown',ev=>startFoodDrag(ev,b,key));tray.append(b)
 }
}
function cancelFoodDrag(){if(foodDrag){foodDrag.ghost?.remove();foodDrag=null}stage.classList.remove('p4-food-dragging')}
function startFoodDrag(ev,b,key){
 if(ev.button!==0||b.disabled||placement||room!=='kitchen'||busy||activityNow())return;
 ev.stopPropagation();foodDrag={id:ev.pointerId,button:b,key,sx:ev.clientX,sy:ev.clientY,moved:false,from:centerOf(b),ghost:null};b.setPointerCapture?.(ev.pointerId)
}
stage.addEventListener('pointermove',ev=>{
 const d=foodDrag;if(!d||d.id!==ev.pointerId)return;
 if(!d.moved&&Math.hypot(ev.clientX-d.sx,ev.clientY-d.sy)<7)return;
 if(!d.moved){d.moved=true;d.ghost=effect('p4-drag-food',food[d.key][1]);stage.classList.add('p4-food-dragging')}
 ev.preventDefault();const q=point(ev);d.ghost.style.left=clamp(q.x,0,100)+'%';d.ghost.style.top=clamp(q.y,0,100)+'%'
});
stage.addEventListener('pointerup',ev=>{
 const d=foodDrag;if(!d||d.id!==ev.pointerId)return;
 foodDrag=null;d.ghost?.remove();stage.classList.remove('p4-food-dragging');foodClickUntil=Date.now()+400;
 const r=pet.getBoundingClientRect(),pad=Math.max(12,r.width*.10),inside=ev.clientX>=r.left-pad&&ev.clientX<=r.right+pad&&ev.clientY>=r.top-pad&&ev.clientY<=r.bottom+pad;
 if(!d.moved||inside)serveFood(d.key,d.moved?point(ev):d.from);else say('Arraste o alimento até o Poupy para servir.');
});
stage.addEventListener('pointercancel',()=>{cancelFoodDrag();stage.classList.remove('p4-food-dragging')});
function serveFood(key,from){
 if(room!=='kitchen'||placement||!state||state.sleeping)return;
 if(!(Number(state.inventory?.[key])>0)){say('Este alimento acabou. Visite a loja.');return}
 action(key==='vitamin'?'medicine':'feed',key,{}, {visual:{from}})
}
function fixture(key,d,parent){
 const node=key==='table'?e('div','p4-object p4-table'):button('',()=>{if(placement||Date.now()<ignoreClick)return;action(key==='bed'?'sleep':'bath')},'p4-object p4-'+key);
 node.dataset.item=key;node.title=d[0];node.setAttribute('aria-label',key==='bed'?(state?.sleeping?'Acordar na cama':'Dormir na cama'):key==='bath'?'Entrar na banheira':'Mesa de alimentos');
 placeAt(node,key);
 if(key==='bed'){node.append(e('span','p4-bed-head'),e('span','p4-bed-mattress'),e('span','p4-bed-pillow'),e('span','p4-bed-foot'))}
 else if(key==='bath'){node.append(e('span','p4-tub-back'),e('span','p4-tub-water'),e('span','p4-tub-faucet'))}
 else{node.append(e('div','p4-table-legs'),e('div','p4-table-top'));renderFood(node)}
 parent.append(node);
 return node
}
function renderRoom(){
 cancelFoodDrag();stage.classList.remove('p4-food-dragging');
 stage.dataset.room=room;$('.p4-roomlabel').textContent=rooms[room][0];
 $('.p4-rooms').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.room===room)));
 const list=$('.p4-furniture'),front=$('.p4-fixtures');list.replaceChildren();front.replaceChildren();
 for(const [key,d] of Object.entries(decor)){
  if(d[3]!==room||!state?.owned?.includes(key))continue;
  if(['bed','bath','table'].includes(key)){fixture(key,d,key==='table'?front:list);continue}
  const b=button(d[1],()=>{if(placement||Date.now()<ignoreClick)return;if(room==='garden')action('garden');else if(room==='living')action('toy')},'p4-object');
  placeAt(b,key);b.dataset.item=key;b.title=d[0];b.setAttribute('aria-label',d[0]);list.append(b);
 }
 if(room==='bedroom'&&state?.owned?.includes('bed')){
  const cover=e('div','p4-bed-cover');placeAt(cover,'bed');cover.append(e('span','p4-bed-quilt'));front.append(cover);
 }
 if(room==='bathroom'&&state?.owned?.includes('bath')){
  const tub=e('div','p4-bath-front');placeAt(tub,'bath');tub.append(e('span','p4-tub-shell'));
  const foam=e('div','p4-bath-foam');for(let i=0;i<9;i++){const b=e('i');b.style.setProperty('--i',String(i));b.style.setProperty('--row',String(i%3));foam.append(b)}
  tub.append(foam,e('span','p4-sponge','🧽'));front.append(tub)
 }
 $('.p4-placing').hidden=!placement;stage.classList.toggle('p4-editing',!!placement);if(placement)$('.p4-placing').textContent='Toque no chão ou arraste '+decor[placement][0];
}
$('.p4-away button').onclick=()=>setRoom('bedroom');
stage.addEventListener('click',ev=>{
 if(!placement||Date.now()<ignoreClick)return;const rect=stage.getBoundingClientRect();const x=Math.round((ev.clientX-rect.left)/rect.width*100),y=Math.round((ev.clientY-rect.top)/rect.height*100);if(x<10||x>90||y<(rearFurniture(placement)?32:43)||y>90){say('Escolha uma posição no chão.');return}
 const item=placement;placement='';renderRoom();action('place',item,savedPosition(item,x,y));
});
stage.addEventListener('pointerdown',ev=>{const b=ev.target.closest('.p4-object');if(!placement||b?.dataset.item!==placement)return;dragging={id:ev.pointerId,element:b,sx:ev.clientX,sy:ev.clientY,moved:false}});
stage.addEventListener('pointermove',ev=>{if(dragging?.id!==ev.pointerId)return;if(!dragging.moved&&Math.hypot(ev.clientX-dragging.sx,ev.clientY-dragging.sy)<7)return;if(!dragging.moved){dragging.moved=true;stage.setPointerCapture(ev.pointerId)}const q=point(ev),pos=scenePosition(placement,savedPosition(placement,q.x,q.y));dragging.element.style.left=pos.x+'%';dragging.element.style.top=pos.y+'%';const front=placement==='bed'?$('.p4-bed-cover'):placement==='bath'?$('.p4-bath-front'):null;if(front){front.style.left=pos.x+'%';front.style.top=pos.y+'%'}});
stage.addEventListener('pointerup',ev=>{if(dragging?.id!==ev.pointerId)return;const d=dragging;dragging=null;if(!d.moved)return;const item=placement;placement='';ignoreClick=Date.now()+350;action('place',item,savedPosition(item,Math.round(parseFloat(d.element.style.left)),Math.round(parseFloat(d.element.style.top))));renderRoom()});
stage.addEventListener('pointercancel',()=>{dragging=null;renderRoom()});
pet.addEventListener('click',ev=>{if(placement||room!=='living'||state?.sleeping)return;ev.stopPropagation();action('pet')});
for(const [k,v] of Object.entries(rooms)){const b=button('',()=>setRoom(k));b.dataset.room=k;b.setAttribute('aria-label',v[0]);b.append(e('span','p4-room-icon',v[1]),e('span','p4-room-name',v[0]));if(k==='bathroom')b.append(e('span','p4-room-short','Banho'));$('.p4-rooms').append(b)}
const needs={hunger:['🍴','Comida'],clean:['🫧','Higiene'],happy:['♡','Alegria'],energy:['☾','Energia']};
for(const [k,v] of Object.entries(needs)){let n=e('div','p4-need');const label=e('span','p4-need-label');label.append(e('span','p4-need-icon',v[0]),e('span','p4-need-name',v[1]));n.append(label,e('b','', '—'));const bar=e('progress');bar.max=100;bar.value=0;bar.setAttribute('aria-label',v[1]);n.append(bar);n.dataset.need=k;$('.p4-needs').append(n)}
const actions=[['food','kitchen','🛒','Comprar comida',()=>openPanel('shop')],['bath','bathroom','🛁','Dar banho',()=>action('bath')],['pet','living','💕','Carinho',()=>action('pet')],['toy','living','⚽','Brincar',()=>action('toy')],['sleep','bedroom','🌙','Dormir',()=>action('sleep')],['garden','garden','🌱','Regar',()=>action('garden')]];
for(const [k,r,icon,label,fn] of actions){const b=button('',fn);b.dataset.action=k;b.dataset.careRoom=r;b.append(e('span','',icon),e('strong','',label));$('.p4-actions').append(b)}
function render(){
 const oldRoomKey=stage.dataset.furnitureKey;
 $('.p4-kicker').textContent=c.modo==='solo'?'Meu pet':'Nosso pet';
 $('#p4-name').textContent=state?.name||'Poupy';
 $('#p4-coins').textContent=state?.coins??'—';
 const lv=Number(state?.level||1),xp=Number(state?.xp||0);$('#p4-level-number').textContent='Nível '+lv;$('#p4-level-age').textContent=' · '+age(lv)[0];$('#p4-level').title=age(lv)[0];const avatar=$('.p4-avatar'),outfit=state?.outfit||'none',avatarKey=age(lv)[1]+':'+outfit;if(window.PoupyArt&&avatar.dataset.avatarKey!==avatarKey){avatar.dataset.avatarKey=avatarKey;avatar.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(window.PoupyArt.svg(age(lv)[1],'idle',0,['bow','cap','glasses','crown','tie'].includes(outfit)?outfit:'none'));avatar.hidden=false;}$('#p4-xp').max=lv*20;$('#p4-xp').value=xp;$('#p4-xp-text').textContent=state?Math.floor(xp)+' / '+lv*20+' XP':'';
 for(const n of $('.p4-needs').children){const val=Math.max(0,Math.min(100,Number(state?.[n.dataset.need]||0)));n.querySelector('b').textContent=state?Math.round(val)+'%':'—';n.querySelector('progress').value=val;n.dataset.low=String(!!state&&val<30)}
 $('.p4-actions').querySelector('[data-action="sleep"] strong').textContent=state?.sleeping?'Acordar':'Dormir';
 for(const b of $('.p4-actions').children){b.hidden=b.dataset.careRoom!==room||(state?.sleeping&&b.dataset.action!=='sleep'&&b.dataset.action!=='food');b.disabled=!state}
 $('.p4-actions').hidden=[...$('.p4-actions').children].every(b=>b.hidden);
 const gameButton=$('[data-p4-panel="games"]');gameButton.hidden=!root.classList.contains('p4-compact')&&(room!=='living'||!!state?.sleeping);gameButton.title=state?.sleeping?'O Poupy está dormindo':room!=='living'?'Jogar na sala':'';
 pet.setAttribute('aria-label',room==='living'?'Dar carinho ao Poupy':'Poupy');pet.tabIndex=room==='living'&&!state?.sleeping?0:-1;
 $('.p4-away').hidden=!(state?.sleeping&&room!=='bedroom');
 let label=!state?(!navigator.onLine?'Sem internet':busy?'Preparando o cantinho…':'Poupy indisponível'):state.sick?'Precisa de cuidados':state.sleeping?'Dormindo tranquilamente':state.hunger<30?'Está com fome':state.clean<30?'Quer tomar banho':state.energy<25?'Está cansado':state.happy<35?'Quer companhia':state.happy>80?'Está feliz com vocês':'Explorando a casa';
 const date=typeof historiaAtual!=='undefined'?historiaAtual?.data_inicio:null,nowDate=new Date();const md=String(nowDate.getMonth()+1).padStart(2,'0')+'-'+String(nowDate.getDate()).padStart(2,'0'); if(state&&c.modo==='casal'&&date&&String(date).slice(5,10)===md&&!state?.sick)label='💖 Hoje é uma data especial do casal!';if(state?.sleeping&&room!=='bedroom')label='Descansando no quarto';else if(room==='kitchen'&&state&&!state.sleeping)label='Toque ou arraste uma comida até o Poupy';else if(room==='bedroom'&&state&&!state.sleeping)label='Toque na cama para descansar';else if(room==='bathroom'&&state&&!state.sleeping)label='Toque na banheira para dar banho';$('#p4-mood').textContent=label;$('.p4-night').hidden=!(state?.sleeping&&room==='bedroom');
 $('#p4-status').textContent=!state&&busy?'Carregando o pet…':status;
 $('.p4-retry').hidden=!!ready&&navigator.onLine&&!queued().length;
 $('.p4-retry').disabled=busy||!navigator.onLine;
 $('.p4-retry').textContent=!navigator.onLine?'Aguardando internet':busy?'Sincronizando…':'Sincronizar agora';
 root.querySelectorAll('.p4-actions button,.p4-menu button,.p4-textbtn').forEach(b=>b.disabled=!state);gameButton.disabled=!state||!!state?.sleeping;
 const newRoomKey=JSON.stringify([state?.owned,state?.decor,state?.inventory,state?.sick,state?.sleeping,room]);if(oldRoomKey!==newRoomKey){stage.dataset.furnitureKey=newRoomKey;renderRoom()}
 if(notify&&state&&(state.hunger<25||state.clean<25||state.sick)&&document.visibilityState==='visible'){try{if(!sessionStorage.getItem('p4-care:'+id)){sessionStorage.setItem('p4-care:'+id,'1');window.nhQuality?.toast?.('O Poupy precisa de cuidados!');if(typeof Notification!=='undefined'&&Notification.permission==='granted')navigator.serviceWorker?.ready?.then(reg=>reg.showNotification('Nossa História',{body:'O Poupy precisa de cuidados!',tag:'poupy-care'})).catch(()=>{})}}catch{}}
}
function drawPet(){
 if(!isVisible()||!state)return;
 const now=Date.now(),wrap=$('.p4-petwrap'),a=activityNow(),elapsed=a?now-a.start:0;
 if(activity&&!a){activity=null;stage.dataset.activity='';$('.p4-scene-fx').replaceChildren();paintKey='';if((room==='bedroom'||room==='bathroom')&&!state.sleeping){petX=floorLane(room);lastMove=now}}
 wrap.hidden=!!state.sleeping&&room!=='bedroom';
 let pose='idle',position='floor';
 const settling=a?.kind==='sleep'&&elapsed<550,waking=a?.kind==='wake'&&elapsed<440;
 if(room==='bedroom'&&((state.sleeping&&!settling)||waking)){position='bed';pose='sleep';petX=scenePosition('bed').x-13}
 else if(a?.kind==='bath'&&elapsed>480){position='tub';pose=elapsed<2650?'scrub':'pet';petX=scenePosition('bath').x}
 else if(a){
  if(a.kind==='sleep'||a.kind==='bath'){pose='walk';petX=scenePosition(a.kind==='sleep'?'bed':'bath').x}
  else if(a.kind==='wake'){pose='walk';petX=floorLane('bedroom')}
  else if(a.kind==='feed'||a.kind==='medicine'){pose=elapsed<350?'idle':elapsed<1950?'eat':'pet'}
  else pose=a.kind==='pet'||a.kind==='finish_game'?'pet':'walk';
 }else if(room==='kitchen'){petX=50;position='table';pose=state.sick?'sad':frame%40===0?'blink':'idle'}
 else if(room==='bedroom'||room==='bathroom'){
  const lane=floorLane(room);if(Math.abs(petX-lane)>5)petX=lane;
  if(!state.sleeping&&!placement&&now-lastMove>7000){petX=lane+(Math.random()-.5)*6;lastMove=now;mood='walk'}
  pose=state.sick?'sad':now-lastMove<1100&&mood==='walk'?'walk':frame%40===0?'blink':'idle';
 }
 else{
  if(!state.sleeping&&!placement&&now-lastMove>7000){const target=room==='garden'?'plant':room==='living'&&state.happy<55?'sofa':null;petX=target?clamp(fixturePosition(target).x+8,27,73):30+Math.random()*40;lastMove=now;mood='walk'}
  pose=state.sick||state.hunger<30||state.clean<30?'sad':now-lastMove<1900&&mood==='walk'?'walk':frame%40===0?'blink':'idle';
 }
 if(room==='kitchen')position='table';
 if(position==='bed'||position==='tub'){
  const pos=scenePosition(position==='bed'?'bed':'bath');wrap.style.top=(pos.y+(position==='tub'?-9:0))+'%';
 }else wrap.style.removeProperty('top');
 wrap.style.left=petX+'%';wrap.dataset.pose=position;wrap.dataset.motion=pose;wrap.classList.toggle('p4-moving',pose==='walk');
 stage.dataset.relax=position==='bed'?'sleeping':position==='tub'?'bathing':'';
 $('.p4-petbubble').textContent=position==='bed'?'Zzz':'';
 const index=age(state.level)[1],outfit=state.outfit||'none',anim=['idle','sleep','sad','blink'].includes(pose)?0:frame%12;
 const key=[index,pose,anim,outfit].join(':');if(key!==paintKey){
  paintKey=key;let url=animationCache.get(key);
  if(!url&&window.PoupyArt){const known=['bow','cap','glasses','crown','tie'].includes(outfit)?outfit:'none';url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(window.PoupyArt.svg(index,pose==='eat'?'chew':pose==='sleep'?'sleepbed':pose,anim,known));if(animationCache.size>=160)animationCache.clear();animationCache.set(key,url)}
  if(url)petImg.src=url;else petImg.alt='🐾 Poupy';
  $('.p4-extra-outfit').textContent=['scarf','flower','star'].includes(outfit)?clothes[outfit][1]:'';
 }
 frame++;
}
function playEffect(){if(!effects||!audioCtx||audioCtx.state!=='running')return;try{const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sine';o.frequency.setValueAtTime(620,audioCtx.currentTime);o.frequency.exponentialRampToValueAtTime(420,audioCtx.currentTime+.07);g.gain.setValueAtTime(.05,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+.085);o.connect(g).connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+.09)}catch{}}
function enableEffects(){effects=!effects;write('p4-effects',effects);if(effects){try{const Audio=window.AudioContext||window.webkitAudioContext;audioCtx=audioCtx||new Audio();audioCtx.resume().then(playEffect).catch(()=>{})}catch{}}renderPanel()}
function openPanel(which){if(which==='food'){if(room==='kitchen')say('Escolha uma comida sobre a mesa.');return}if(which==='games'&&room!=='living')return;if(!state){say('Aguarde o carregamento.');return}if(panel==='game')stopGame();panel=which;renderPanel();if(!dlg.open)dlg.showModal()}
function line(title,desc,btn){const a=e('article','p4-row'),t=e('div');t.append(e('strong','',title),e('small','',desc));a.append(t);if(btn)a.append(btn);return a}
function title(text){$('#p4-panel-title').textContent=text}
function renderPanel(){
 if(!state||!panel||panel==='game')return;
 content.replaceChildren();
 const bag=$('.p4-bag');if(bag){bag.hidden=panel!=='shop';bag.querySelector('b').textContent=Object.values(state.inventory||{}).reduce((n,v)=>n+(Number(v)||0),0)+(state.owned||[]).length}
 const section=(name)=>content.append(e('h4','p4-subtitle',name));
 const note=t=>content.append(e('p','p4-note',t));
 const shop=(k,d)=>{let owned=state.owned?.includes(k),b=button(owned?'Comprado':d[2]+' ✦',ev=>action('buy',k,{}, {purchase:{from:ev.currentTarget.getBoundingClientRect(),icon:d[1]}}));b.disabled=!!owned||state.coins<d[2];content.append(line(d[1]+' '+d[0],owned?'Disponível na personalização':'Comprar uma vez',b))};
 switch(panel){
 case 'shop':
  title('Loja do Poupy');note('Saldo: '+state.coins+' moedas exclusivas do pet. Não usa as moedas de outros jogos.');
  section('Alimentos e saúde');for(const [k,d] of Object.entries(food)){let b=button(d[2]+' ✦',ev=>action('buy',k,{}, {purchase:{from:ev.currentTarget.getBoundingClientRect(),icon:d[1]}}));b.disabled=state.coins<d[2];content.append(line(d[1]+' '+d[0],(state.inventory?.[k]||0)+' no inventário',b))}
  section('Acessórios');for(const [k,d] of Object.entries(clothes))if(d[2])shop(k,d);
  section('Decoração');for(const [k,d] of Object.entries(decor))if(d[2])shop(k,d);break;
 case 'decor':
  title('Sua casa');note('Escolha um móvel e toque em uma posição no chão. Você também pode tocar nos móveis para interagir.');
  section('Itens do quarto atual');
  for(const [k,d] of Object.entries(decor))if(d[3]===room&&state.owned?.includes(k))content.append(line(d[1]+' '+d[0],'Posicionar no '+rooms[room][0].toLowerCase(),button('Mover',()=>{closePanel();placement=k;renderRoom()})));
  content.append(button('Comprar móveis',()=>openPanel('shop'),'p4-primary'));break;
 case 'settings':{
  title('Perfil e aparência');let f=e('form','p4-rename'),input=e('input');input.maxLength=24;input.value=state.name;input.setAttribute('aria-label','Nome do pet');let b=e('button','p4-primary','Salvar nome');b.type='submit';f.append(input,b);f.onsubmit=ev=>{ev.preventDefault();action('rename',input.value.trim())};content.append(f);
  section('Acessórios');for(const [k,d] of Object.entries(clothes))if(k==='none'||state.owned?.includes(k)){let b=button(state.outfit===k?'Usando':'Vestir',()=>action('equip',k));b.disabled=state.outfit===k;content.append(line(d[1]+' '+d[0],'Disponível em todas as idades',b))}
  section('Preferências deste aparelho');content.append(button(sound?'Vibração ligada':'Ativar vibração',()=>{sound=!sound;write('p4-vibration',sound);renderPanel()}),button(effects?'Efeitos sonoros ligados':'Ativar efeitos sonoros',enableEffects),button(notify?'Avisos de cuidado ligados':'Ativar avisos de cuidado',async()=>{notify=!notify;write('p4-notify',notify);if(notify&&typeof Notification!=='undefined'&&Notification.permission==='default'){try{await Notification.requestPermission()}catch{}}renderPanel()}));break}
 case 'missions':{
  title('Missões e recompensas');const day=e('progress');day.max=5;day.value=Math.min(5,state.daily||0);const week=e('progress');week.max=25;week.value=Math.min(25,state.weekly||0);
  let daily=button(state.claimed?'Recebido':'Receber',()=>action('claim','daily'));daily.disabled=state.claimed||state.daily<5;content.append(line('Cuide 5 vezes hoje',Math.min(5,state.daily)+' / 5 · 15 moedas',daily),day);
  let weekly=button(state.weeklyClaimed?'Recebido':'Receber',()=>action('claim','weekly'));weekly.disabled=state.weeklyClaimed||state.weekly<25;content.append(line('Cuide 25 vezes na semana',Math.min(25,state.weekly)+' / 25 · 40 moedas',weekly),week);
  content.append(line('🎁 Presente do dia','12 moedas',button('Receber',()=>action('daily'))));
  if(c.modo==='casal'){section('Desafio do casal');let mine=state.coop?.[c.userId]||0,other=Object.entries(state.coop||{}).filter(([k])=>k!==c.userId).reduce((n,[,v])=>Math.max(n,v),0);let b=button('Contribuir',()=>action('coop'));b.disabled=mine>=5;content.append(line('Cuidem juntos','Você '+mine+'/5 · Parceiro '+other+'/5 · 20 moedas ao concluir',b),line('💝 Presente para vocês','5 moedas por duas maçãs',button('Presentear',()=>action('gift'))))}
  break}
 case 'history':
  title('Atividade e vínculos');note('Cuidados registrados para este pet.');for(const a of state.activity||[]){let name=a.actor===c.userId?'Você':a.name||'Seu amor';content.append(line(name+' · '+a.text,new Date(a.time).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})))}
  if(!state.activity?.length)note('Nenhum cuidado registrado ainda.');
  section('Vínculo');content.append(line('Seus cuidados',String(state.bonds?.[c.userId]||0)));if(c.modo==='casal')content.append(line('Cuidados do parceiro',String(Object.entries(state.bonds||{}).filter(([k])=>k!==c.userId).reduce((n,[,v])=>n+v,0))));break;
 case 'progress':
  title('Evolução e conquistas');note('Nível '+state.level+' · '+age(state.level)[0]+' · '+Math.floor(state.xp)+' / '+state.level*20+' XP');
  for(const [lv,n] of [[1,'Bebê'],[4,'Criança'],[9,'Jovem'],[15,'Adolescente'],[23,'Adulto'],[50,'Especial']])content.append(line((state.level>=lv?'✓ ':'◇ ')+n,'Nível '+lv));
  section('Personalidade e hábitos');const top=Object.entries(state.careKinds||{}).sort((a,b)=>b[1]-a[1])[0];const traits={pet:'Carinhoso',bath:'Vaidoso',feed:'Guloso',toy:'Brincalhão',garden:'Curioso',medicine:'Resiliente',coop:'Companheiro'};content.append(line('Personalidade',traits[top?.[0]]||'Descobrindo o mundo'));const favorite=Object.entries(state.foodCounts||{}).sort((a,b)=>b[1]-a[1])[0];if(favorite&&food[favorite[0]])content.append(line('Comida favorita',food[favorite[0]][1]+' '+food[favorite[0]][0]));section('Conquistas');for(const [n,count,target] of [['Primeiros cuidados',state.careTotal,5],['Cuidador dedicado',state.careTotal,100],['Brincalhão',state.gamesTotal,10],['Colecionador',state.owned?.length,20]])content.append(line((count>=target?'🏆 ':'◇ ')+n,Math.min(count||0,target)+' / '+target));break;
 case 'games':
  title('Minijogos');note('Jogar consome 8 de energia. As recompensas dependem da pontuação. Conexão necessária.');
  for(const [key,d] of Object.entries(games))content.append(line(d[1]+' '+d[0],d[2]+' Recorde: '+(state.best?.[key]||0),button('Jogar',()=>startGame(key))));break;
 }
}
root.querySelectorAll('[data-p4-panel]').forEach(b=>b.onclick=()=>{if(b.dataset.p4Panel==='games'&&room!=='living'&&root.classList.contains('p4-compact')&&!state?.sleeping)setRoom('living');openPanel(b.dataset.p4Panel)});$('.p4-close').onclick=closePanel;dlg.addEventListener('close',()=>{stopGame();panel=''});$('.p4-retry').onclick=()=>sync(true);
// Fit the compact pet to the usable phone viewport without scaling text or clipping controls.
const phoneQuery=matchMedia('(max-width:600px)');
let layoutFrame=0;
function layoutPet(){
 layoutFrame=0;
 const html=document.documentElement,phone=phoneQuery.matches||['nh-phone-device','nh-phone-wide','nh-mobile-ux'].some(k=>html.classList.contains(k));
 const changed=root.classList.contains('p4-compact')!==phone;
 root.classList.toggle('p4-compact',phone);
 if(changed)render();
 if(!phone||!root.getClientRects().length||!stage.offsetHeight)return;
 const scale=html.classList.contains('nh-phone-wide')?Number(html.style.getPropertyValue('--nh-phone-scale'))||1:1;
 const vh=(window.visualViewport?.height||innerHeight)/scale;
 const nav=Number.parseFloat(getComputedStyle(html).getPropertyValue('--nh-sticky-nav-height'))||0;
 const top=Math.max(nav,root.getBoundingClientRect().top/scale);
 const shell=$('.p4'),nonStage=shell.offsetHeight-stage.offsetHeight;
 // Leave room below the shortcuts for the two fixed corner buttons.
 const clear=Number.parseFloat(getComputedStyle(html).getPropertyValue('--nh-float-clearance'))||76;
 const h=Math.max(218,Math.min(440,Math.floor(vh-top-nonStage-clear)));
 if(Math.abs((Number.parseFloat(root.style.getPropertyValue('--p4-stage-h'))||0)-h)>2)root.style.setProperty('--p4-stage-h',h+'px');
}
function queueLayout(){if(!layoutFrame)layoutFrame=requestAnimationFrame(layoutPet)}
phoneQuery.addEventListener('change',queueLayout);
new MutationObserver(queueLayout).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
new MutationObserver(queueLayout).observe(document.body,{attributes:true,attributeFilter:['data-nh-workspace','data-aba']});
if('ResizeObserver' in window)new ResizeObserver(queueLayout).observe($('.p4'));
window.addEventListener('resize',queueLayout,{passive:true});
window.visualViewport?.addEventListener('resize',queueLayout,{passive:true});
queueLayout();
sound=!!read('p4-vibration');notify=!!read('p4-notify');effects=!!read('p4-effects');if(effects)root.addEventListener('pointerdown',()=>{try{const Audio=window.AudioContext||window.webkitAudioContext;audioCtx=audioCtx||new Audio();audioCtx.resume().catch(()=>{})}catch{}},{once:true});
// Mini-game engine: timed, bounded score and server ticket. Each game has its own controls.
function stopGame(){if(session){clearInterval(session.timer);clearTimeout(session.delay);session=null}}
async function startGame(key){
 if(busy||session)return;const ek=epoch;const r=await action('start_game',key);if(!r||ek!==epoch||!dlg.open)return;
 const ticket=r.state.tickets?.[c.userId];if(!ticket)return;
 panel='game';content.replaceChildren();title(games[key][1]+' '+games[key][0]);
 const g={key,ticket:ticket.id,ek,score:0,left:30,started:Date.now(),activeMs:0,lastTick:Date.now(),finished:false,timer:null,delay:null,round:0,level:Math.min(5,Math.floor((state.best?.[key]||0)/6)),finishNonce:uuid()};
 session=g;const hud=e('div','p4-game-hud'),score=e('strong','','0 pontos'),timer=e('span','','30 s'),hint=e('p','p4-note',games[key][2]),field=e('div','p4-game-field');hud.append(score,timer);content.append(hud,hint,field);
 const alive=()=>session===g&&g.ek===epoch&&!g.finished;
 const points=(n=1)=>{if(!alive())return;g.score=Math.min(30,g.score+n);score.textContent=g.score+' pontos'};
 const later=(fn,ms)=>{g.delay=setTimeout(()=>{if(alive())fn()},ms)};
 function finish(){
  if(!alive())return;g.finished=true;clearInterval(g.timer);clearTimeout(g.delay);field.replaceChildren();field.append(e('h4','','Pontuação: '+g.score));
  const send=button('Salvar resultado',async()=>{if(session!==g||g.submitting)return;g.submitting=true;send.disabled=true;const result=await action('finish_game',g.ticket,{score:g.score},{nonce:g.finishNonce});if(session!==g)return;if(result){stopGame();panel='games';renderPanel()}else{g.submitting=false;send.disabled=false}},'p4-primary');
  field.append(send);if(Date.now()-g.started<6500){send.disabled=true;g.delay=setTimeout(()=>{if(session===g)send.disabled=false},6500-(Date.now()-g.started))}
 }
 const emoji=['🍎','🌙','🌸','⭐','🐾','🧸','🎀','🍓'];
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const cells=(items,fn)=>{field.replaceChildren();let grid=e('div','p4-minigrid');items.forEach((item,i)=>grid.append(button(item,()=>fn(i,grid.children[i]),'p4-game-cell')));field.append(grid);return grid};
 let tick=()=>{};
 if(key==='hearts'||key==='garden'){
  let target=0;const icons=key==='hearts'?['💗','♡']:['💧','🌱'];let grid=cells(Array(9).fill(icons[1]),i=>{if(i===target){points(2);move()}});
  function move(){target=Math.floor(Math.random()*9);[...grid.children].forEach((b,i)=>{b.textContent=i===target?icons[0]:icons[1];b.classList.toggle('p4-hit',i===target)});g.next=Date.now()+Math.max(500,1200-g.level*100)}move();tick=()=>{if(Date.now()>g.next)move()};
 }else if(key==='memory'){
  const pairs=shuffle([...emoji.slice(0,6),...emoji.slice(0,6)]);let first=-1,locked=false,matched=new Set();
  let grid=cells(Array(pairs.length).fill('♡'),(i,b)=>{if(locked||matched.has(i)||first===i)return;b.textContent=pairs[i];if(first<0){first=i;return}let j=first;first=-1;if(pairs[i]===pairs[j]){matched.add(i);matched.add(j);b.disabled=true;grid.children[j].disabled=true;points(5);if(matched.size===pairs.length)finish()}else{locked=true;later(()=>{b.textContent='♡';grid.children[j].textContent='♡';locked=false},650)}});
 }else if(key==='sequence'||key==='cook'){
  const opts=key==='cook'?['🍞','🧀','🍅','🥬']:['🔴','🔵','🟢','🟡'];let seq=[],idx=0,showing=true;const display=e('div','p4-order');field.append(display);const grid=e('div','p4-minigrid');field.append(grid);
  function next(){if(!alive())return;idx=0;showing=true;seq=Array.from({length:Math.min(7,2+Math.floor(g.round/2)+g.level)},()=>Math.floor(Math.random()*4));display.textContent=seq.map(i=>opts[i]).join(' ');later(()=>{if(key==='sequence')display.textContent='Sua vez!';showing=false},1400+seq.length*200)}
  opts.forEach((v,i)=>grid.append(button(v,()=>{if(!alive()||showing)return;if(i!==seq[idx]){display.textContent='Tente outro pedido';showing=true;later(next,700);return}idx++;if(key==='cook')display.textContent=seq.slice(idx).map(k=>opts[k]).join(' ');if(idx===seq.length){points(seq.length*2);g.round++;next()}},'p4-game-cell')));next();
 }else if(key==='race'||key==='platform'){
  let lane=1,obstacle=0,nextAt=Date.now()+1800,jumpUntil=0,passed=0;const track=e('div','p4-track'),marker=e('div','p4-track-pet','🐾'),rock=e('div','p4-rock','🪨');track.append(rock,marker);field.append(track);const controls=e('div','p4-game-controls');field.append(controls);
  if(key==='race'){controls.append(button('← Esquerda',()=>lane=Math.max(0,lane-1)),button('Direita →',()=>lane=Math.min(2,lane+1)))}else{lane=1;controls.append(button('Pular',()=>{jumpUntil=Date.now()+700}))}
  const duration=Math.max(850,1800-g.level*160);function newObstacle(){obstacle=key==='race'?Math.floor(Math.random()*3):1;nextAt=Date.now()+duration;rock.style.left=(15+obstacle*35)+'%'}newObstacle();
  tick=()=>{let now=Date.now();marker.style.left=(15+lane*35)+'%';marker.style.bottom=now<jumpUntil?'32%':'7%';rock.style.top=Math.min(78,Math.max(0,100*(1-(nextAt-now)/duration)))+'%';if(now>=nextAt){if(key==='race'?lane!==obstacle:now<jumpUntil){passed++;points(2)}else hint.textContent='Opa! Continue tentando.';newObstacle()}};
 }else{
  const meter=e('div','p4-timing'),zone=e('span','p4-zone'),needle=e('span','p4-needle');meter.append(zone,needle);field.append(meter);let pos=0,dir=1,last=0;zone.style.left='42%';zone.style.width=Math.max(10,18-g.level)+'%';let end=42+Math.max(10,18-g.level);
  field.append(button(key==='fishing'?'Fisgar!':'Tocar!',()=>{if(!alive()||Date.now()-last<450)return;last=Date.now();if(pos>=42&&pos<=end){points(3);hint.textContent='Acertou!'}else hint.textContent='Quase! Espere a faixa verde.'},'p4-primary'));
  tick=()=>{pos+=dir*(3+g.level*.4);if(pos>=100||pos<=0){pos=Math.max(0,Math.min(100,pos));dir*=-1}needle.style.left=pos+'%'};
 }
 g.timer=setInterval(()=>{if(!alive())return;const now=Date.now(),delta=Math.min(250,now-g.lastTick);g.lastTick=now;if(document.hidden){timer.textContent='Pausado';return}g.activeMs+=delta;g.left=Math.max(0,30-Math.floor(g.activeMs/1000));timer.textContent=g.left+' s';if(!g.left||g.score>=30){finish();return}tick()},65);
}
window.addEventListener('nh-pet-context',switchScope);window.addEventListener('nh-context',switchScope);
window.addEventListener('online',()=>sync(true));window.addEventListener('offline',()=>{ready=false;say(state?'Sem internet · ações serão guardadas':'Sem internet')});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){switchScope();sync()}});
setInterval(()=>{switchScope();if(isVisible()&&id&&Date.now()-lastSync>20000)sync()},2500);
setInterval(drawPet,80);
renderRoom();switchScope();render();
})();
