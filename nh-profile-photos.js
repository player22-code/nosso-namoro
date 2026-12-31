(()=>{'use strict';
const by=id=>document.getElementById(id),preview=by('nh-profile-photo-preview'),input=by('nh-profile-photo-file'),choose=by('nh-profile-choose'),remove=by('nh-profile-remove'),save=by('nh-profile-save'),cancel=by('nh-profile-cancel'),confirm=by('nh-profile-photo-confirm'),status=by('nh-profile-photo-status');
if(!preview||!input)return;
const rows=new Map();
let key='',generation=0,lastFetch=0,request=0,channel=null,queued=0,activeUser='',pickerUser='',draft=undefined,draftUrl='',saving=false,processing=false,selection=0;
const uid=()=>usuario?.id||'';
const partner=()=>modoAtual==='casal'?historiaAtual?.parceiro_id||'':'';
const ids=()=>[...new Set([uid(),partner()].filter(Boolean))];
const nameFor=id=>id===uid()?(perfil?.username||historiaAtual?.meu_nome||'Você'):id===partner()?(historiaAtual?.parceiro_nome||'Seu amor'):'';
const initial=name=>Array.from(String(name||'♡').trim())[0]?.toLocaleUpperCase('pt-BR')||'♡';
const url=id=>ids().includes(id)?rows.get(id)?.url||'':'';
const revoke=u=>{if(u)URL.revokeObjectURL(u)};
function photoUrl(b64){if(!b64||b64.length>96000||!b64.startsWith('/9j/'))return '';try{const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));return URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}))}catch{return ''}}
function paint(el,src,name){
 const sig=(src||'')+'|'+String(name||'');if(el.dataset.nhProfilePaint===sig)return;
 el.dataset.nhProfilePaint=sig;el.replaceChildren();
 if(src){const img=document.createElement('img');img.alt='';img.decoding='async';img.src=src;img.onerror=()=>{if(el.dataset.nhProfilePaint===sig){el.replaceChildren(document.createTextNode(initial(name)));el.classList.remove('nh-profile-has-photo')}};el.append(img);el.classList.add('nh-profile-has-photo')}
 else{el.textContent=initial(name);el.classList.remove('nh-profile-has-photo')}
}
function avatar(id,name,extra=''){
 const el=document.createElement('span');el.className=['nh-profile-avatar',extra].filter(Boolean).join(' ');el.dataset.nhProfileUser=id||'';el.dataset.nhProfileName=name||'';el.setAttribute('aria-hidden','true');paint(el,url(id),name);return el
}
function couple(el,h){
 if(!el||!h)return;
 const own=uid(),other=h.parceiro_id||'',ownName=h.meu_nome||perfil?.username||'Você',otherName=h.parceiro_nome||'Seu amor',sig=JSON.stringify([own,other,ownName,otherName]);
 if(el.dataset.nhProfileCouple===sig)return;
 el.dataset.nhProfileCouple=sig;el.classList.add('nh-profile-couple');
 function person(id,name){const node=document.createElement('span');node.className='nh-profile-person';const title=document.createElement('span');title.textContent=name;node.append(avatar(id,name),title);return node}
 const plus=document.createElement('span');plus.className='nh-profile-plus';plus.textContent='+';
 el.replaceChildren(person(own,ownName),plus,person(other,otherName));
}
function refreshUI(){
 for(const el of document.querySelectorAll('[data-nh-profile-user]')){const id=el.dataset.nhProfileUser;paint(el,url(id),nameFor(id)||el.dataset.nhProfileName)}
 for(const el of document.querySelectorAll('[data-nh-profile-chat-name]')){const name=nameFor(el.dataset.nhProfileChatName);if(name&&el.textContent!==name)el.textContent=name}
 if(uid()&&historiaAtual&&modoAtual==='casal')couple(by('nh-clean-couple'),historiaAtual);
 if(typeof vozParceiro==='function'&&by('voz-tela')&&!by('voz-tela').hidden)vozParceiro();
 renderEditor()
}
function apply(id,b64){
 if(!ids().includes(id))return;
 const old=rows.get(id);if(old&&old.b64===b64)return;
 revoke(old?.url);rows.set(id,{b64:b64||null,url:photoUrl(b64)});
}
function renderEditor(){
 const own=uid(),name=nameFor(own);
 paint(preview,draft!==undefined?draftUrl:url(own),name);
 preview.setAttribute('aria-label',draft!==undefined?'Prévia da foto de perfil':'Sua foto de perfil');
 choose.disabled=!own||saving||processing;remove.disabled=!own||saving||processing;remove.hidden=!url(own)&&!draftUrl;
 confirm.hidden=draft===undefined;save.disabled=saving||processing||!own;cancel.disabled=saving;save.textContent=saving?'Salvando…':'Salvar foto';
}
function say(t){status.textContent=t||''}
function clearDraft(){selection++;draft=undefined;revoke(draftUrl);draftUrl='';processing=false;input.value=''}
function clear(){
 generation++;request++;clearTimeout(queued);lastFetch=0;key='';pickerUser='';saving=false;clearDraft();if(channel){db.removeChannel(channel);channel=null}
 for(const row of rows.values())revoke(row.url);rows.clear();say('');refreshUI();
}
function schedule(){clearTimeout(queued);queued=setTimeout(()=>sync(true),160)}
function subscribe(wanted,g){
 if(channel){db.removeChannel(channel);channel=null}if(!wanted.length)return;
 const live=db.channel('nh-profile-photo-'+crypto.randomUUID());
 for(const id of wanted)for(const event of ['INSERT','UPDATE'])live.on('postgres_changes',{event,schema:'public',table:'nh_profile_photos',filter:'user_id=eq.'+id},()=>{if(g===generation)schedule()});
 channel=live;live.subscribe(state=>{if(g===generation&&state==='SUBSCRIBED')schedule()});
}
async function sync(force=false){
 const current=uid(),wanted=ids(),next=wanted.join('|');if(!current)return;
 if(current!==activeUser){clear();activeUser=current}
 if(next!==key){key=next;generation++;request++;lastFetch=0;for(const [id,r] of rows){if(!wanted.includes(id)){revoke(r.url);rows.delete(id)}}subscribe(wanted,generation);refreshUI()}
 refreshUI();if(!force&&Date.now()-lastFetch<20000)return;
 lastFetch=Date.now();const g=generation,token=++request;
 try{const {data,error}=await db.from('nh_profile_photos').select('user_id,photo_b64').in('user_id',wanted);if(error)throw error;if(g!==generation||token!==request||uid()!==current)return;const found=new Map((data||[]).map(r=>[r.user_id,r.photo_b64]));for(const id of wanted)apply(id,found.get(id)||null);refreshUI()}
 catch{if(g===generation&&token===request)lastFetch=0}
}
async function compress(file){
 if(!file||file.size>35*1024*1024)throw Error('Escolha uma foto de até 35 MB.');
 let image,object;try{
  if(typeof createImageBitmap==='function')try{image=await createImageBitmap(file)}catch{}
  if(!image){object=URL.createObjectURL(file);image=await new Promise((resolve,reject)=>{const img=new Image;img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Não foi possível abrir esta imagem.'));img.src=object})}
  const w=image.width,h=image.height,size=Math.min(w,h);if(!size)throw Error('Imagem inválida.');
  const canvas=document.createElement('canvas');const dim=Math.min(320,size);canvas.width=canvas.height=dim;
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Não foi possível preparar a foto.');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,dim,dim);ctx.drawImage(image,(w-size)/2,(h-size)/2,size,size,0,0,dim,dim);
  for(const quality of [.86,.72,.58,.42]){const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',quality));if(blob&&blob.size>0&&blob.size<=72000){const bytes=new Uint8Array(await blob.arrayBuffer());let out='';for(let i=0;i<bytes.length;i+=8192)out+=String.fromCharCode(...bytes.subarray(i,i+8192));const b64=btoa(out);if(b64.startsWith('/9j/'))return {b64,blob}}}
  throw Error('Não foi possível reduzir a foto.');
 }finally{image?.close?.();revoke(object)}
}
choose.onclick=()=>{if(!uid()||saving||processing)return;pickerUser=uid();input.click()};
input.addEventListener('change',async()=>{
 const file=input.files?.[0],owner=pickerUser;pickerUser='';input.value='';if(!file||!owner||uid()!==owner||saving)return;
 const token=++selection;processing=true;say('Preparando prévia…');renderEditor();
 try{const result=await compress(file);if(uid()!==owner||token!==selection)return;revoke(draftUrl);draft=result.b64;draftUrl=URL.createObjectURL(result.blob);say('Confira a prévia e toque em Salvar foto.')}
 catch(e){if(token===selection)say(e.message||'Não foi possível preparar a foto.')}
 finally{if(token===selection){processing=false;renderEditor()}}
});
remove.onclick=()=>{if(!uid()||saving||processing)return;clearDraft();draft=null;say('Toque em Salvar foto para remover a foto atual.');renderEditor()};
cancel.onclick=()=>{if(saving)return;clearDraft();say('');renderEditor()};
save.onclick=async()=>{
 const owner=uid(),photo=draft;if(!owner||photo===undefined||saving||processing)return;
 const token=++selection;saving=true;say('Salvando foto…');renderEditor();
 try{const {error}=await db.from('nh_profile_photos').upsert({user_id:owner,photo_b64:photo},{onConflict:'user_id'});if(error)throw error;
  if(uid()!==owner||token!==selection)return;request++;apply(owner,photo);clearDraft();saving=false;say(photo?'Foto de perfil atualizada ✓':'Foto de perfil removida ✓');refreshUI();sync(true);
 }catch{if(uid()===owner&&token===selection){saving=false;say('Não foi possível salvar a foto. Tente novamente.');renderEditor()}}
};
window.addEventListener('nh-sessao',e=>{const next=e.detail?.id||'';if(next!==activeUser){activeUser=next;clear();if(next)sync(true)}});
window.addEventListener('nh-context',()=>sync());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
window.addEventListener('online',()=>sync(true));
setInterval(()=>{if(!document.hidden&&uid())sync()},45000);
window.nhProfilePhotos={avatar,couple,url,sync};renderEditor();
if(uid())sync(true);
})();
