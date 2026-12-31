/* Interaction refinements: reuse the authorized navigation, gallery and account context. */
(()=>{
'use strict';
const by=id=>document.getElementById(id),root=document.documentElement,body=document.body;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const ctx=()=>window.nhQuality?.context()||{};
const scope=()=>window.nhUX?.scope()||'';
const el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n};
const btn=(t,fn,cls)=>{const b=el('button',t,cls);b.type='button';b.addEventListener('click',fn);return b};
const toast=t=>window.nhQuality?.toast(t);
const nav=by('nh-clean-nav'),more=by('nh-clean-more'),menu=more?.querySelector('.nh-clean-menu'),summary=more?.querySelector('summary');
if(nav&&menu&&summary){
 const icon=el('span',undefined,'nh-polish-menu-icon');icon.setAttribute('aria-hidden','true');for(let i=0;i<3;i++)icon.append(el('i'));summary.append(icon);
 const pages=el('div',undefined,'nh-polish-menu-pages');
 for(const source of nav.querySelectorAll('nav button[data-nh-go]')){
  const clone=source.cloneNode(true);clone.removeAttribute('aria-current');clone.classList.add('nh-polish-menu-page');pages.append(clone);
 }
 menu.prepend(pages);
 function menuSync(){summary.setAttribute('aria-expanded',String(more.open));summary.setAttribute('aria-label',more.open?'Fechar menu':'Abrir menu');for(const clone of pages.children){const original=nav.querySelector('nav [data-nh-go="'+clone.dataset.nhGo+'"]');clone.setAttribute('aria-current',original?.getAttribute('aria-current')==='true'?'true':'false')}}
 more.addEventListener('toggle',menuSync);new MutationObserver(menuSync).observe(body,{attributes:true,attributeFilter:['data-aba','data-nh-workspace']});
 document.addEventListener('click',e=>{if(more.open&&!more.contains(e.target))more.open=false});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&more.open){more.open=false;summary.focus({preventScroll:true})}});
 window.addEventListener('nh-sessao',()=>{more.open=false});menuSync();
}
/* A visible connection status. No retrying writes or pretending that a disconnected request succeeded. */
const network=el('div',undefined,'nh-polish-network');network.hidden=true;network.setAttribute('role','status');body.append(network);
let onlineTimer;
function connection(){clearTimeout(onlineTimer);if(!navigator.onLine){network.textContent='Sem internet. Seus rascunhos continuam nesta aba.';network.hidden=false;network.classList.remove('nh-online')}else if(!network.hidden){network.textContent='Conexão de internet restabelecida';network.classList.add('nh-online');onlineTimer=setTimeout(()=>network.hidden=true,3500)}}
window.addEventListener('online',connection);window.addEventListener('offline',connection);connection();
/* Existing busy state now has an accessible, real label. */
const busyLabels={'salvar-nome':'Salvando nome…','enviar-pedido':'Enviando solicitação…','salvar-inicio':'Salvando data…','login-google':'Conectando…','chat-salvar-perfil':'Salvando perfil…','cinema-carregar':'Carregando vídeo…','memorias-gerar':'Gerando imagem…','quiz-enviar':'Salvando respostas…','compat-enviar':'Salvando respostas…'};
for(const [id,label] of Object.entries(busyLabels)){
 const b=by(id);if(!b)continue;let previous=null;
 const update=()=>{const busy=b.getAttribute('aria-busy')==='true'||b.disabled;
  if(busy&&previous===null){previous=b.textContent;b.textContent=label;b.classList.add('nh-polish-busy')}
  else if(!busy&&previous!==null){b.textContent=previous;previous=null;b.classList.remove('nh-polish-busy')}
 };
 new MutationObserver(update).observe(b,{attributes:true,attributeFilter:['disabled','aria-busy']});update();
}
/* Context-scoped gallery selection. Export a single ZIP instead of triggering many downloads. */
const gallery=by('galeria');
if(gallery){
 const toolbar=el('div',undefined,'nh-polish-selection'),toggle=btn('Selecionar fotos',()=>{enabled=!enabled;selected.clear();render()}),actions=el('div',undefined,'nh-polish-selection-actions'),count=el('span','0 selecionadas'),all=btn('Selecionar visíveis',()=>{for(const card of cards().filter(c=>!c.classList.contains('nh-ux-filtered'))){if(selected.size>=20)break;selected.add(idOf(card))}render()}),clear=btn('Limpar',()=>{selected.clear();render()}),download=btn('Baixar ZIP',exportSelected,'nh-polish-download');
 count.setAttribute('role','status');actions.append(count,all,clear,download);toolbar.append(toggle,actions);gallery.before(toolbar);
 let enabled=false,inProgress=false,selected=new Set(),lastScope='',generation=0;
 const cards=()=>[...gallery.querySelectorAll('.item-foto')];
 const idOf=card=>card.querySelector('img[data-photo-id]')?.dataset.photoId;
 function render(){
  const s=scope();if(s!==lastScope){lastScope=s;enabled=false;selected.clear();generation++;inProgress=false}
  const list=cards(),valid=new Set(list.map(idOf));for(const id of selected)if(!valid.has(id))selected.delete(id);
  toolbar.hidden=!s||!list.length;toggle.textContent=enabled?'Concluir seleção':'Selecionar fotos';toggle.setAttribute('aria-pressed',String(enabled));toggle.disabled=inProgress;actions.hidden=!enabled;
  for(const card of list){
   const id=idOf(card);if(!id)continue;let label=card.querySelector('.nh-polish-photo-check');
   if(!label){label=el('label',undefined,'nh-polish-photo-check');const input=el('input');input.type='checkbox';input.setAttribute('aria-label','Selecionar lembrança '+(list.indexOf(card)+1));input.addEventListener('change',()=>{if(input.checked&&selected.size>=20){input.checked=false;toast('Selecione até 20 fotos por pacote.');return}input.checked?selected.add(id):selected.delete(id);render()});label.append(input,el('span','Selecionar'));card.append(label)}
   label.hidden=!enabled;const checkbox=label.querySelector('input');checkbox.checked=selected.has(id);checkbox.disabled=inProgress;card.classList.toggle('nh-polish-selected',enabled&&selected.has(id));
  }
  if(!inProgress){count.textContent=selected.size+' selecionada'+(selected.size===1?'':'s');download.textContent='Baixar ZIP'}
  all.disabled=inProgress||selected.size>=20;clear.disabled=inProgress||!selected.size;download.disabled=inProgress||!selected.size;
 }
 new MutationObserver(render).observe(gallery,{childList:true,attributes:true,attributeFilter:['data-tree-story']});window.addEventListener('nh-context',render);window.addEventListener('nh-sessao',()=>{enabled=false;selected.clear();generation++;inProgress=false;render()});
 const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0});
 function crc32(bytes){let c=0xffffffff;for(const v of bytes)c=crcTable[(c^v)&255]^(c>>>8);return(c^0xffffffff)>>>0}
 function zip(files){let offset=0,centralSize=0;const parts=[],central=[];const enc=new TextEncoder();
  for(const f of files){const name=enc.encode(f.name),crc=crc32(f.bytes),local=new Uint8Array(30+name.length),l=new DataView(local.buffer);l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint32(14,crc,true);l.setUint32(18,f.bytes.length,true);l.setUint32(22,f.bytes.length,true);l.setUint16(26,name.length,true);local.set(name,30);parts.push(local,f.bytes);
   const c=new Uint8Array(46+name.length),v=new DataView(c.buffer);v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint32(16,crc,true);v.setUint32(20,f.bytes.length,true);v.setUint32(24,f.bytes.length,true);v.setUint16(28,name.length,true);v.setUint32(42,offset,true);c.set(name,46);central.push(c);offset+=local.length+f.bytes.length;centralSize+=c.length;
  }const end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);v.setUint32(12,centralSize,true);v.setUint32(16,offset,true);return new Blob([...parts,...central,end],{type:'application/zip'})
 }
 async function exportSelected(){
  if(inProgress||!selected.size||!scope())return;const token=++generation,s=scope(),story=ctx().storyId;const chosen=cards().filter(c=>selected.has(idOf(c))).map(c=>c.querySelector('img'));if(!story||gallery.dataset.treeStory!==story)return;
  inProgress=true;render();download.textContent='Preparando…';let total=0,files=[];
  try{for(const [i,img] of chosen.entries()){
   if(token!==generation||s!==scope())return;count.textContent='Baixando '+(i+1)+' de '+chosen.length+' fotos…';
   const path=img.dataset.fotoPath;if(!path||!path.startsWith(story+'/'))throw Error('Foto indisponível nesta história.');
   const {data,error}=await nhBaixarFoto(path);if(error||!data)throw Error('Não foi possível baixar uma das fotos.');
   total+=data.size;if(total>80*1024*1024)throw Error('O pacote ficou muito grande. Selecione menos fotos.');
   const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'}[data.type]||'imagem';files.push({name:'lembranca-'+String(i+1).padStart(2,'0')+'.'+ext,bytes:new Uint8Array(await data.arrayBuffer())});
  }
   if(token!==generation||s!==scope())return;
   count.textContent='Preparando arquivo…';await new Promise(r=>setTimeout(r,0));if(token!==generation||s!==scope())return;
   const url=URL.createObjectURL(zip(files)),a=el('a');a.href=url;a.download='nossas-lembrancas.zip';body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);toast('Pacote pronto para baixar.');
  }catch(e){if(token===generation&&s===scope())toast(e.message||'Não foi possível exportar as fotos.')}
  finally{if(token===generation){inProgress=false;render()}}
 }
 render();
}
/* Reduce jumps as media arrives: preserve a placeholder until the actual image has loaded. */
if(gallery){
 const watch=()=>{for(const img of gallery.querySelectorAll('img[data-photo-id]')){if(img.dataset.nhPolishImage)continue;img.dataset.nhPolishImage='1';const card=img.closest('.item-foto');const done=()=>{card.classList.remove('nh-polish-image-pending');card.classList.add('nh-polish-image-ready')};card.classList.toggle('nh-polish-image-pending',!img.complete||!img.naturalWidth);if(img.complete&&img.naturalWidth)done();else img.addEventListener('load',done,{once:true});img.addEventListener('error',()=>card.classList.remove('nh-polish-image-pending'))}};
 new MutationObserver(watch).observe(gallery,{childList:true});watch();
}
/* Immediate validation after the first meaningful input, without marking untouched fields. */
for(const id of ['nome-usuario','codigo-outra-pessoa','cinema-link','data-inicio','chat-apelido']){
 const f=by(id);if(!f)continue;
 f.addEventListener('input',()=>{const v=f.value.trim();if(id==='codigo-outra-pessoa'&&v.length>128)f.setCustomValidity('Código muito longo.');else f.setCustomValidity('');});
 if(id==='codigo-outra-pessoa'){f.maxLength=128;f.autocapitalize='none';f.spellcheck=false;f.autocomplete='off'}
}
/* Real load indication in the top border, not a made-up percentage. */
const start=by('login-google'),loading=el('div',undefined,'nh-polish-load-edge');loading.setAttribute('aria-hidden','true');loading.hidden=true;body.append(loading);
if(start){const sync=()=>loading.hidden=start.getAttribute('aria-busy')!=='true';new MutationObserver(sync).observe(start,{attributes:true,attributeFilter:['aria-busy']});sync()}
})();
