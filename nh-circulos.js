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
let channel,sequence=0,user,room,state={},tab='Início',version=0,epoch=0,tick,pending=false,recording,stream,call,movie,reply,backlog=[],muted=false;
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
 sheet.replaceChildren(line(heading(t),button('Fechar',()=>sheet.close())),...nodes,msg);
 if(!sheet.open)sheet.showModal();
}
function confirmDo(t,desc,fn){modal(t,el('p',desc),button('Confirmar',async()=>{await fn();sheet.close()},'primary'))}
function clean(){
 for(const u of urls)URL.revokeObjectURL(u);urls.clear();
}
function cancelMic(){if(recording){recording.onstop=null;if(recording.state!=='inactive')recording.stop()}stream?.getTracks().forEach(t=>t.stop());stream=recording=null}
function stop(){
 epoch++;version++;if(channel){db.removeChannel(channel);channel=null}clearInterval(tick);pending=false;stopCall();cancelMic();destroyMovie();clean();room=null;state={};reply=null;backlog=[];shown.clear();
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
dlg.addEventListener('close',()=>{stop();user=null});
window.addEventListener('nh-sessao',()=>{if(user&&uid()!==user){stop();dlg.close()}syncLaunch()});
window.addEventListener('pagehide',()=>{if(dlg.open){stop();dlg.close()}});
const launch=()=>{user=uid();if(!user)return;if(!dlg.open)dlg.showModal();return list()};
const menuBtn=button('Círculos',()=>{$('nh-clean-more').open=false;return launch()});
document.querySelector('#nh-clean-more .nh-clean-menu')?.prepend(menuBtn);
const chatBtn=button('Círculos',launch,'cc-launch');
const strip=line(el('strong','Conversa privada'),chatBtn);strip.id='cc-strip';$('chat-cabecalho').after(strip);
const solo=button('Círculos · Grupos e amigos',launch,'cc-launch');solo.id='cc-solo';$('modo-seletor').after(solo);
const home=button('Círculos',launch,'cc-launch');home.id='cc-home';document.querySelector('.nh-hp-heading')?.append(home);
function syncLaunch(){solo.hidden=!uid()||document.body.classList.contains('nh-clean-active')}
new MutationObserver(syncLaunch).observe(document.body,{attributes:true,attributeFilter:['class']});syncLaunch();
window.addEventListener('nh-sessao',e=>{if(e.detail&&inviteLink)setTimeout(()=>{if(uid()&&!dlg.open)launch().catch(error)},500)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&dlg.open&&room)refresh()});
const get=id=>state.members?.find(m=>m.id===id),name=id=>get(id)?.nick||'Ex-participante',self=()=>get(user),admin=()=>['owner','admin'].includes(self()?.role);
const paired=(m,key='pair')=>m?.[key]&&get(m[key])?.[key]===m.id?get(m[key]):null;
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
 stop();title.textContent='Círculos';back.hidden=true;dlg.dataset.theme='rosa';
 main.append(el('h3','Seus grupos'),label('Participe por conta própria ou forme uma dupla lá dentro.'),line(button('+ Criar círculo',create,'primary'),button('Usar convite',join)));
 const holder=box(label('Carregando grupos…'));main.append(holder);
 const groups=await api('list');holder.replaceChildren();
 if(!groups?.length)holder.append(heading('Quem vem com você?'),el('p','Crie um grupo para combinar encontros, jogar ou trocar fotos com amigos.'));
 for(const g of groups||[]){
  const card=button('',()=>enter(g.id),'cc-group');card.dataset.theme=g.theme;
  if(g.cover)card.append(media(g.cover,'photo'));
  card.append(el('strong',g.title),label(g.count+(g.count===1?' participante':' participantes')),el('span',g.last||'Comece uma conversa'),label(g.next?'Próximo encontro · '+fmt(g.next):'Abrir círculo ›'));holder.append(card);
 }
 if(inviteLink){join();sessionStorage.removeItem('nhPendingCircle');inviteLink=''}
}
const sections=['Início','Chat','Álbum','Agenda','Enquetes','Gastos','Jogos','Vila','Cinema','Playlist','Pessoas','Ajustes'];
async function enter(id){
 stop();room=id;title.textContent='Abrindo…';back.hidden=false;muted=localStorage.getItem('cc-muted:'+user+id)==='1';
 for(const t of sections)nav.append(button(t,()=>navigate(t)));
 tab='Início';await refresh(true);if(room===id){
  channel=db.channel('cc-'+id).on('postgres_changes',{event:'UPDATE',schema:'public',table:'nh_circulos_rev',filter:'room=eq.'+id},()=>{if(room===id)refresh()}).subscribe();
  tick=setInterval(()=>{if(!document.hidden)refresh()},4500);
 }
}
function navigate(t){
 if(!state.group)return;
 chatLimit=30;cancelMic();if(tab==='Cinema')destroyMovie();tab=t;version++;reply=null;backlog=[];clean();foot.replaceChildren();main.replaceChildren();note('');
 nav.querySelector('[aria-current=page]')?.removeAttribute('aria-current');
 const active=nav.children[sections.indexOf(t)];
 active.setAttribute('aria-current','page');
 active.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
 draw();main.scrollTop=t==='Chat'?main.scrollHeight:0;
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
async function refresh(first=false){
 if(!room||pending&&!first)return;
 const id=room,v=epoch,seq=++sequence;pending=true;
 try{
  const next=await api('read',{rev:first?null:state.rev});
  if(id!==room||v!==epoch||seq!==sequence)return;
  const old=state,initial=!old.group;
  state={...old,...next};
  if(!self())throw Error('Sem acesso a este círculo.');
  if(title.textContent!==state.group.title)title.textContent=state.group.title;
  if(dlg.dataset.theme!==state.group.theme)dlg.dataset.theme=state.group.theme;
  const last=state.posts.filter(p=>['msg','photo','audio','video'].includes(p.kind)).at(-1);
  if(last&&!shown.has(last.id)&&last.author!==user&&!muted&&!initial&&tab!=='Chat')note('Nova mensagem de '+last.nick+' · Abra o chat');
  if(last)shown.add(last.id);
  if(initial){navigate('Início');return}
  if(tab==='Cinema'){syncMovie();return}
  if(tab==='Chat'){if(next.group&&viewKey(old)!==viewKey(state))chatFeed();return}
  if(tab==='Ajustes'||(tab==='Jogos'&&main.querySelector('canvas')&&!state.group.game?.closed&&old.group.game?.id===state.group.game?.id))return;
  if(viewKey(old)!==viewKey(state)){
   const y=main.scrollTop;clean();draw();main.scrollTop=y;
  }else if(tab==='Vila')updatePins();
 }catch(e){
  if(v!==epoch)return;
  if(/Sessão encerrada|segundo fator/.test(e.message)){stop();title.textContent='Círculos';back.hidden=true;note(e.message+' Entre novamente.')}
  else if(/Sem acesso/.test(e.message)){try{await list();note('Você não participa mais desse círculo.')}catch(err){error(err)}}
  else{note('Não foi possível atualizar. '+e.message);if(first)main.append(button('Tentar novamente',()=>enter(id)))}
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
  main.append(hero,callButtons(),grid);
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
function attach(){
 const f=file('image/*,video/mp4,video/webm'),caption=field('Legenda opcional');
 modal('Enviar ao grupo',label('Fotos e vídeos também aparecem no álbum. Até 8 MB.'),f,caption,button('Compartilhar',async()=>{
  const item=f.files[0];if(!item)throw Error('Escolha uma foto ou um vídeo.');
  const video=item.type.startsWith('video/');
  await act('post',{kind:video?'video':'photo',file:video?await upload(item):await imageFile(f),text:caption.value,target:reply});reply=null;resetReply()
 },'primary'));
}
async function mic(_,b){
 if(recording){recording.stop();return}
 if(!window.MediaRecorder||!navigator.mediaDevices)throw Error('Gravação indisponível neste navegador.');
 const v=version,s=await navigator.mediaDevices.getUserMedia({audio:true});
 if(v!==version){s.getTracks().forEach(t=>t.stop());return}
 stream=s;const chunks=[];let rec;
 try{rec=recording=new MediaRecorder(s,{audioBitsPerSecond:48000})}catch(e){cancelMic();throw e}
 rec.ondataavailable=e=>chunks.push(e.data);
 rec.onstop=()=>{
  cancelMic();b.textContent='Áudio';if(version!==v)return;
  const blob=new Blob(chunks,{type:rec.mimeType.split(';')[0]}),audio=el('audio');audio.controls=true;
  const url=URL.createObjectURL(blob);audio.src=url;
  sheet.addEventListener('close',()=>{audio.pause();URL.revokeObjectURL(url)},{once:true});
  modal('Ouvir antes de enviar',audio,line(button('Descartar',()=>sheet.close()),button('Enviar áudio',async()=>{await act('post',{kind:'audio',file:await upload(blob),target:reply});reply=null;resetReply()},'primary')));
 };
 rec.start();b.textContent='Parar';setTimeout(()=>{if(recording===rec&&rec.state==='recording')rec.stop()},90000);
}
function resetReply(){
 const n=foot.querySelector('.cc-reply');if(!n)return;n.replaceChildren();n.hidden=!reply;
 if(reply)n.append(label('Respondendo a '+posts(['msg','photo','audio','video']).find(p=>p.id===reply)?.nick),button('Cancelar',()=>{reply=null;resetReply()}));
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
  await act('post',{text,kind:'msg',target:reply});if(input.value.trim()===text)input.value='';
  reply=null;resetReply();main.scrollTop=main.scrollHeight;input.focus();
 },'primary');
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();send.click()}};
 const ref=line();ref.classList.add('cc-reply');ref.hidden=true;
 foot.append(ref,line(button('Foto ou vídeo',attach),button('Áudio',mic),button('Chamada',()=>modal('Chamada em grupo',callButtons()))),line(input,send));
 chatFeed();main.scrollTop=main.scrollHeight;
}
function chatFeed(){
 const bottom=main.scrollHeight-main.scrollTop-main.clientHeight<90,oldY=main.scrollTop;
 const all=posts(['msg','audio','video','photo']),rows=all.slice(-chatLimit),existing=new Map([...main.querySelectorAll('[data-post]')].map(n=>[n.dataset.post,n]));
 const nodes=[all.length>rows.length?button('Mostrar mensagens anteriores',()=>{
  const anchor=main.querySelector('[data-post]'),top=anchor.getBoundingClientRect().top;
  chatLimit+=30;chatFeed();main.scrollTop+=anchor.getBoundingClientRect().top-top;
 }):line(...['msg','audio','photo','video'].map(older))];
 if(!rows.length)nodes.push(label('Comece a conversa. Só participantes deste círculo podem ler.'));
 for(const p of rows){
  const quote=p.extra.reply&&all.find(x=>x.id===p.extra.reply);
  const id=JSON.stringify([p.id,p.reactions,admin(),quote?.id]),old=existing.get(id);if(old){nodes.push(old);continue}
  const b=box(line(el('strong',p.nick),label(fmt(p.created))));b.dataset.post=id;b.className='cc-bubble';if(p.author===user)b.classList.add('mine');
  if(p.extra.reply){const q=quote;b.append(el('blockquote',q?q.nick+' · '+(q.body||'Mídia').slice(0,90):'Mensagem fora da conversa atual'))}
  if(p.extra.file)b.append(media(p.extra.file,p.kind));if(p.body)b.append(el('p',p.body));
  const actions=line(button('Responder',()=>{reply=p.id;resetReply();foot.querySelector('textarea').focus()}),button('Reagir',()=>modal('Reações',line(...['❤️','😂','👏',''].map(text=>button(text||'Remover',()=>act('react',{target:p.id,text})))))));
  if(admin()||p.author===user)actions.append(deleteButton(p));
  b.append(label(Object.values(p.reactions).join(' ')),actions);nodes.push(b);
 }
 for(const old of existing.values())if(!nodes.includes(old))for(const file of old.querySelectorAll('img,audio,video'))if(urls.delete(file.src))URL.revokeObjectURL(file.src);
 // Keep unchanged messages mounted so scrolling and playback survive updates.
 const keep=new Set(nodes);
 for(const child of [...main.children])if(!keep.has(child))child.remove();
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
 const v=epoch;sheet.close();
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
