/* Nossa História — interaction layer. No new private-data storage or backend schema. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),body=document.body;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,fn,cls)=>{const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const ctx=()=>window.nhQuality?.context()||{};
const scope=()=>{const c=ctx();return c.userId?c.userId+'|'+(c.storyId||'')+'|'+(c.modo||''):''};
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const toast=t=>window.nhQuality?.toast(t);
const easeOut='cubic-bezier(0.23, 1, 0.32, 1)';
function pulse(node,frames,options={}){if(node?.animate&&!reduced.matches)node.animate(frames,{duration:200,easing:easeOut,...options})}
// Only explicit success/target feedback. Normal buttons use CSS :active;
// do not animate every click, keyboard action or call overlay.
function feedback(node){if(node?.animate&&!reduced.matches)pulse(node,[{opacity:.78},{opacity:1}],{duration:160})}
function skeleton(label='Carregando…'){const box=el('div',undefined,'nh-ux-skeleton');box.setAttribute('role','status');box.append(el('span',label,'nh-ux-sr'),...Array.from({length:3},()=>el('i')));return box}
function dialog(title){const d=el('dialog',undefined,'nh-quality-dialog nh-ux-dialog'),h=el('header',undefined,'nh-ux-dialog-top'),t=el('h2',title);t.id='nh-ux-title-'+(++dialog.n);d.setAttribute('aria-labelledby',t.id);const x=button('×',()=>closeAnimated(d),'nh-ux-close');x.setAttribute('aria-label','Fechar');h.append(t,x);const content=el('div',undefined,'nh-ux-dialog-body');d.append(h,content);body.append(d);return {d,content}}
dialog.n=0;
function show(d,from){
 if(d.open)return;
 d._nhFrom=from?.getClientRects().length?from:null;
 d.showModal();
}
function closeAnimated(d){
 if(!d.open||d._nhClosing)return;
 if(reduced.matches||!d.animate||d.classList.contains('nh-ux-search-dialog')){d.close();return;}
 d._nhClosing=true;
 const animation=d.animate([{opacity:1,scale:'1'},{opacity:0,scale:'.96'}],{duration:180,easing:easeOut,fill:'forwards'});
 const finish=()=>{if(d.open)d.close();animation.cancel();d._nhClosing=false;};
 animation.finished.then(finish,finish);
}
const lookup=dialog('Buscar'),input=el('input'),results=el('div',undefined,'nh-ux-search-results'),searchStatus=el('p',undefined,'nh-ux-status');
lookup.d.classList.add('nh-ux-search-dialog');input.type='search';input.placeholder='Função ou lembrança…';input.setAttribute('aria-label','Buscar no site');input.autocomplete='off';searchStatus.setAttribute('role','status');lookup.content.append(input,searchStatus,results);
const nav=$('nh-clean-nav'),navList=nav?.querySelector('nav'),searchBtn=button('⌕',()=>openSearch(searchBtn),'nh-ux-search-trigger');searchBtn.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>';searchBtn.setAttribute('aria-label','Buscar em todo o site');searchBtn.title='Buscar · Ctrl+K';navList?.prepend(searchBtn);
const soloSearch=button('⌕ Buscar',()=>openSearch(soloSearch),'nh-ux-solo-search');$('abas-nav')?.before(soloSearch);
const menu=nav?.querySelector('.nh-clean-menu');menu?.prepend(button('Buscar no site',()=>{if($('nh-clean-more'))$('nh-clean-more').open=false;openSearch(searchBtn)}));
const sections=[
 ['Início','inicio','painel resumo começo home nosso dia'],['Memórias','memorias','linha do tempo datas lembranças fotos'],['Galeria','galeria','fotos imagens álbuns'],['Cartas','mensagem','carta recado mensagem do dia'],['Árvore do amor','arvore','lembranças árvore'],['Nosso pet','pet','poupy bichinho alimentar banho dormir'],['Jogos','jogos','quiz compatibilidade cassino'],['Cineminha','cinema','filme youtube vídeo'],['Chat','chat','conversa mensagem ligação chamada'],['Playlist','musica','música som áudio'],['Planejamento','planner','calendário metas diário cápsula encontro'],['Datas especiais','datas','aniversário tempo juntos'],['Meu perfil','perfil','conta nome preferências configurações'],['Plano e armazenamento','plan','assinatura fotos limite cobrança'],['Convites','invite','indicar compartilhar conexão código parceiro'],['Escolher modo','modo','solo individual casal']
];
const soloAllowed=new Set(['inicio','pet','jogos','musica','perfil','invite','modo']);
function go(key,term){if(key==='plan'){openPlan();return}if(key==='invite'){openInvite();return}if(key==='planner'){window.nhQuality?.openPlanner(term);return}if(key==='chat'){if(!window.nhMobileUX?.openChat?.()&&$('janela-chat')?.hidden)$('abrir-chat')?.click();if(term)window.nhChat?.search(term);return}const c=ctx();if(c.modo==='casal'&&c.storyId){const b=[...document.querySelectorAll('[data-nh-go]')].find(x=>x.dataset.nhGo===key&&x!==searchBtn);if(b){b.click();return}}if(key==='perfil')$('botao-configuracoes')?.click();else if(key==='musica')$('botao-musica')?.click();else if(key==='modo'){$('modo-seletor').hidden=false;$('modo-seletor').scrollIntoView({block:'start'})}else if(key==='pet'){$('aba-btn-inicio')?.click();setTimeout(()=>$('mascote-juntos')?.scrollIntoView({block:'start'}),50)}else $('aba-btn-'+key)?.click()}
let timer=0,serial=0,searchScope='',pendingSearch;
const descriptions={
 inicio:'Visão geral',memorias:'Linha do tempo',galeria:'Fotos e álbuns',
 mensagem:'Mensagem do dia',arvore:'Lembranças do casal',pet:'Cuidados e brincadeiras',
 jogos:'Quiz e compatibilidade',cinema:'Assistir juntos',chat:'Mensagens e chamadas',
 musica:'Ouvir música',planner:'Metas, diário e encontros',datas:'Aniversário e início do namoro',
 perfil:'Conta e preferências',plan:'Espaço para fotos',invite:'Compartilhar convite',modo:'Individual ou casal'
};
function result(title,desc,action,key='inicio'){const b=button('',()=>{lookup.d.close();action()},'nh-ux-result'),icon=el('span',undefined,'nh-ui-icon nh-ux-result-icon'),copy=el('span',undefined,'nh-ux-result-copy'),arrow=el('span','›','nh-ux-result-arrow');icon.dataset.icon=key;icon.setAttribute('aria-hidden','true');arrow.setAttribute('aria-hidden','true');copy.append(el('strong',title),el('small',desc));b.append(icon,copy,arrow);results.append(b)}
async function runSearch(){const id=++serial,c=ctx(),s=scope(),term=input.value.trim(),q=norm(term);results.replaceChildren();searchStatus.textContent='';const allowed=sections.filter(x=>c.modo==='casal'&&c.storyId||soloAllowed.has(x[1]));for(const [title,key,keywords] of allowed.filter(x=>!q||norm(x[0]+' '+x[2]).includes(q)))result(title,descriptions[key],()=>go(key),key);if(!q){searchStatus.textContent='Acesso rápido';return}if(c.storyId&&c.modo==='casal'){
 const imgs=$('galeria')?.dataset.treeStory===c.storyId?[...$('galeria').querySelectorAll('img[data-photo-id]')]:[];
 imgs.forEach((im,i)=>{const date=(im.dataset.memoryDate||im.dataset.treeDate||'').slice(0,10),formatted=date.split('-').reverse().join('/'),title='Lembrança '+(i+1);if(norm(title+' '+formatted+' '+date).includes(q))result(title,'Foto · '+formatted,()=>{go('galeria');setTimeout(()=>{const target=[...$('galeria').querySelectorAll('img[data-photo-id]')].find(x=>x.dataset.photoId===im.dataset.photoId);target?.scrollIntoView({block:'center',behavior:reduced.matches?'auto':'smooth'});feedback(target)},180)},'galeria')});
 if(q.length>=2){const hint=el('p','Buscando planos…','nh-ux-status');results.append(hint);try{const {data,error}=await db.from('nh_shared_plans').select('id,title,kind,due_on').eq('story_id',c.storyId).ilike('title','%'+term.replace(/[%_]/g,' ')+'%').limit(20);if(error)throw error;if(id!==serial||s!==scope()||!lookup.d.open)return;hint.remove();for(const p of data||[])result(p.title,'Planejamento · '+({event:'calendário',goal:'meta',diary:'diário',capsule:'cápsula'}[p.kind]||'item'),()=>window.nhQuality?.openPlanner(p.title,p.kind),'planner');}catch{if(id===serial&&s===scope())hint.textContent='Não foi possível buscar os planos. Tente novamente.'}}
 if(id!==serial||s!==scope()||!lookup.d.open)return;
 result('Buscar “'+term+'” na conversa','Pesquisa nas mensagens',()=>go('chat',term),'chat');
 }
 if(id===serial&&s===scope()&&!results.children.length)searchStatus.textContent='Nenhum resultado. Tente outras palavras.';
}
function openSearch(from){if(!ctx().userId)return;searchScope=scope();input.value='';show(lookup.d,from);pendingSearch=runSearch();input.focus()}
function flushSearch(){
 clearTimeout(timer);timer=0;pendingSearch=runSearch();
}
input.addEventListener('input',()=>{
 serial++;clearTimeout(timer);results.replaceChildren();
 searchStatus.textContent='Buscando…';timer=setTimeout(flushSearch,180);
});
input.addEventListener('keydown',async e=>{
 if(e.isComposing||e.repeat||!['Enter','ArrowDown'].includes(e.key))return;
 e.preventDefault();
 if(timer)flushSearch();
 const request=serial;
 if(!results.querySelector('button'))await pendingSearch;
 if(request!==serial||!lookup.d.open||document.activeElement!==input)return;
 const first=results.querySelector('button');
 if(e.key==='Enter')first?.click();else first?.focus();
});
results.addEventListener('keydown',e=>{if(!['ArrowDown','ArrowUp'].includes(e.key))return;const arr=[...results.querySelectorAll('button')],i=arr.indexOf(document.activeElement);if(i<0)return;e.preventDefault();if(i===0&&e.key==='ArrowUp')input.focus();else arr[(i+(e.key==='ArrowDown'?1:-1)+arr.length)%arr.length]?.focus()});
lookup.d.addEventListener('close',()=>{if(lookup.d.open)return;serial++;clearTimeout(timer);input.value='';results.replaceChildren()});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&ctx().userId){e.preventDefault();if(lookup.d.open)lookup.d.close();else if(!document.querySelector('dialog[open]'))openSearch(searchBtn);return}if(e.altKey&&!e.ctrlKey&&!e.metaKey&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&!e.target.isContentEditable&&!document.querySelector('dialog[open]')&&ctx().userId){const key=({'1':'inicio','2':'galeria','3':'pet','4':'chat'})[e.key];if(key&&(ctx().modo==='casal'||soloAllowed.has(key))){e.preventDefault();go(key)}}});
/* A real plan read, using the existing member-scoped RPC; no payment changes. */
const plan=dialog('Seu plano'),invite=dialog('Convidar e compartilhar');let planToken=0;
async function openPlan(from){if($('nh-clean-more'))$('nh-clean-more').open=false;const c=ctx(),s=scope(),token=++planToken;plan.content.replaceChildren();show(plan.d,from);if(!c.storyId||c.modo!=='casal'){plan.content.append(el('p','Conecte-se a uma história do casal para consultar seu plano.'));return}plan.content.append(skeleton('Consultando seu plano…'));try{const {data,error}=await db.rpc('consultar_plano_casal',{p_historia_id:c.storyId});if(error)throw error;if(token!==planToken||s!==scope()||!plan.d.open)return;const p=Array.isArray(data)?data[0]:data;if(!p)throw Error('Plano indisponível');const name=p.ilimitado_ativo?'Amor Sem Limites':({gratuito:'Gratuito',essencial:'Amor Essencial',memorias:'Mais Memórias'}[p.plano_permanente]||p.plano_permanente);const card=el('div',undefined,'nh-ux-plan-card'),count=Number(p.fotos_utilizadas),limit=p.ilimitado_ativo?null:p.plano_permanente==='gratuito'?3:p.limite_fotos;card.append(el('small','Plano ativo do casal'),el('h3',name),el('p',limit===null?count+' fotos guardadas · sem limite':count+' de '+limit+' fotos utilizadas'));if(limit!==null){const progress=el('progress');progress.max=Math.max(1,Number(limit));progress.value=count;progress.setAttribute('aria-label','Fotos utilizadas');card.append(progress)}plan.content.replaceChildren(card,button('Ver opções de plano',()=>{plan.d.close();go('galeria');if($('conteudo-planos')?.hidden)$('abrir-planos')?.click();setTimeout(()=>$('planos-casal')?.scrollIntoView({block:'start'}),120)}));}catch{if(token===planToken&&s===scope()&&plan.d.open)plan.content.replaceChildren(el('p','Não foi possível consultar o plano agora.'),button('Tentar novamente',()=>openPlan()))}}
function openInvite(from){if($('nh-clean-more'))$('nh-clean-more').open=false;const c=ctx();invite.content.replaceChildren();const code=c.userId&&typeof perfil!=='undefined'?perfil?.connection_code:null;const base=new URL(location.pathname,location.origin);const url=new URL(base);if(code)url.searchParams.set('convite',code);const makeShare=(title,url,description)=>{const box=el('section',undefined,'nh-ux-invite-card'),field=el('input');field.readOnly=true;field.value=url.href;field.setAttribute('aria-label',title+' — link');box.append(el('h3',title),el('p',description),field,button('Copiar link',async e=>{const target=e.currentTarget;try{await navigator.clipboard.writeText(url.href);toast('Link copiado');feedback(target)}catch{field.focus();field.select();toast('Selecione e copie o link.')}}));if(navigator.share)box.append(button('Compartilhar',async()=>{try{await navigator.share({title:'Nossa História',url:url.href})}catch(e){if(e.name!=='AbortError')toast('Não foi possível compartilhar.')}}));return box};if(code)invite.content.append(makeShare('Convidar meu amor',url,'Seu convite pede que a outra pessoa confirme a conexão.'));invite.content.append(makeShare('Indicar o site',base,'Compartilhe o site com amigos, sem seu código pessoal.'));show(invite.d,from)}
const planBtn=button('Meu plano',e=>openPlan(e.currentTarget)),inviteBtn=button('Convites e indicações',e=>openInvite(e.currentTarget));
menu?.append(planBtn,inviteBtn);const config=$('conteudo-configuracoes');if(config){const bar=el('div',undefined,'nh-ux-config-links');bar.append(button('Meu plano',e=>openPlan(e.currentTarget)),button('Convites e indicações',e=>openInvite(e.currentTarget)));$('barra-conta')?.after(bar)}
$('planos-casal')?.prepend(button('Consultar meu plano atual',e=>openPlan(e.currentTarget),'nh-ux-plan-link'));
/* Quick actions in an original circular layout; existing controls do the actual work. */
const quick=dialog('Ações rápidas'),quickGrid=el('div',undefined,'nh-ux-quick-grid');quick.content.append(quickGrid);
const quickBtn=button('+',()=>{quickGrid.replaceChildren();const act=(label,fn)=>button(label,()=>{quick.d.close();fn()});quickGrid.append(act('📷 Foto',()=>{go('galeria');$('adicionar-foto')?.click()}),act('💬 Chat',()=>go('chat')),act('× Fechar',()=>{}),act('♡ Plano',()=>go('planner')),act('💌 Convite',()=>go('invite')));show(quick.d,quickBtn)},'nh-ux-quick-btn');
quickBtn.setAttribute('aria-label','Abrir ações rápidas');navList?.insertBefore(quickBtn,searchBtn.nextSibling);
const quickMenu=button('Ações rápidas',()=>{if($('nh-clean-more'))$('nh-clean-more').open=false;quickBtn.click()});menu?.prepend(quickMenu);
const gallery=$('galeria');let galleryScope='';
if(gallery){
 const filters=el('div',undefined,'nh-ux-gallery-controls'),month=el('input'),sort=el('select'),feedbackLabel=el('p');month.type='month';month.setAttribute('aria-label','Filtrar memórias por mês');
 for(const [value,text] of [['old','Mais antigas primeiro'],['new','Mais recentes primeiro']]){const o=el('option',text);o.value=value;sort.append(o)}sort.setAttribute('aria-label','Ordenar memórias');feedbackLabel.setAttribute('role','status');
 const label=(t,n)=>{const l=el('label',t);l.append(n);return l};filters.append(label('Mês da lembrança',month),label('Ordenar',sort),button('Limpar filtro',()=>{month.value='';sort.value='old';refresh()}),feedbackLabel);gallery.before(filters);
 function refresh(){
  const s=scope();
  if(s!==galleryScope){galleryScope=s;month.value='';sort.value='old'}
  const cards=[...gallery.querySelectorAll('.item-foto')].map(card=>{
   const img=card.querySelector('img');
   return {card,date:(img?.dataset.memoryDate||img?.dataset.treeDate||'').slice(0,10)};
  });
  cards.sort((a,b)=>{
   if(!a.date||!b.date)return Number(!!b.date)-Number(!!a.date);
   return (sort.value==='new'?-1:1)*a.date.localeCompare(b.date);
  });
  let visible=0;
  cards.forEach(({card,date},i)=>{
   const yes=!month.value||date.startsWith(month.value);
   card.classList.toggle('nh-ux-filtered',!yes);
   card.style.order=i;
   if(yes)visible++;
  });
  filters.querySelector('button').hidden=!month.value&&sort.value==='old';
  feedbackLabel.textContent=!cards.length?'':!visible?'Nenhuma foto neste mês.':visible===cards.length?
    visible+(visible===1?' lembrança':' lembranças'):visible+' de '+cards.length+' lembranças';
 }
 month.addEventListener('input',refresh);sort.addEventListener('change',refresh);new MutationObserver(refresh).observe(gallery,{childList:true,subtree:true,attributes:true,attributeFilter:['data-tree-story','data-memory-date','data-tree-date']});window.addEventListener('nh-context',refresh);refresh();
}
/* Keep onboarding lightweight: the existing name and mode controls remain the source of truth. */
const onboard=el('div',undefined,'nh-ux-onboard');onboard.hidden=true;onboard.append(el('strong','Vamos começar?'),el('p','1. Confira como você quer ser chamado. 2. Escolha modo solo ou casal. 3. Se quiser, envie o convite.'));
$('barra-conta')?.after(onboard);
/* Save only drafts in this browser tab, isolated by account and story. Never auto-send. */
const draftMap=new Map();let draftScope='',draftTimer=0;const chat=$('chat-texto-enviar'),draftLabel=el('small',undefined,'nh-ux-draft');draftLabel.setAttribute('role','status');$('chat-rodape')?.after(draftLabel);
function draftKey(k){return 'nhUXdraft:'+k}
function readDraft(k){if(!k)return '';try{return sessionStorage.getItem(draftKey(k))||draftMap.get(k)||''}catch{return draftMap.get(k)||''}}
function writeDraft(k,value){if(!k)return;try{if(value)sessionStorage.setItem(draftKey(k),value);else sessionStorage.removeItem(draftKey(k));}catch{}if(value)draftMap.set(k,value);else draftMap.delete(k)}
function switchDraft(){const c=ctx(),next=c.userId&&c.storyId?c.userId+'|'+c.storyId+'|chat':'';if(next===draftScope)return;clearTimeout(draftTimer);draftScope=next;if(chat)chat.value=readDraft(next);draftLabel.textContent=chat?.value?'Rascunho recuperado nesta aba':''}
chat?.addEventListener('input',()=>{const k=draftScope,v=chat.value;writeDraft(k,v);clearTimeout(draftTimer);draftTimer=setTimeout(()=>{if(k===draftScope)draftLabel.textContent=v?'Rascunho guardado nesta aba':''},350)});
window.addEventListener('nh-chat-sent',e=>{if(e.detail?.scope!==draftScope)return;writeDraft(draftScope,chat?.value||'');draftLabel.textContent=chat?.value?'Rascunho guardado nesta aba':'Mensagem enviada ✓'});
/* Inline validation on the existing non-form settings and on forms. */
const validators=[['nome-usuario','salvar-nome',v=>!v.trim()?'Digite seu nome.':v.trim().length>40?'Use até 40 caracteres.':''],['codigo-outra-pessoa','enviar-pedido',v=>!v.trim()?'Cole o código de conexão.':v.trim()===perfil?.connection_code?'Este é seu próprio código.':''],['cinema-link','cinema-carregar',v=>!v.trim()?'Cole o link do vídeo.':!cinemaIdYoutube(v)?'Use um link válido do YouTube.':''],['data-inicio','salvar-inicio',v=>!v?'Escolha uma data e horário.':isNaN(new Date(v))||new Date(v)>new Date()?'Escolha uma data válida, sem ser futura.':'']];
for(const [id,bid,fn] of validators){const f=$(id),b=$(bid);if(!f||!b)continue;const msg=el('small',undefined,'nh-ux-field-error');msg.id='nh-ux-error-'+id;msg.setAttribute('aria-live','polite');f.after(msg);const desc=f.getAttribute('aria-describedby');f.setAttribute('aria-describedby',[desc,msg.id].filter(Boolean).join(' '));function check(){let t='';try{t=fn(f.value)}catch{}msg.textContent=t;f.setAttribute('aria-invalid',String(!!t));return !t}f.addEventListener('input',()=>{if(msg.textContent)check()});f.addEventListener('blur',()=>{if(f.value)check()});b.addEventListener('click',e=>{if(!check()){e.preventDefault();e.stopImmediatePropagation();f.focus()}},true)}
document.addEventListener('invalid',e=>{const f=e.target;if(f instanceof HTMLInputElement||f instanceof HTMLTextAreaElement)f.setAttribute('aria-invalid','true')},true);
document.addEventListener('input',e=>{if(e.target.validity?.valid&&e.target.getAttribute('aria-invalid')==='true'&&!validators.some(x=>x[0]===e.target.id))e.target.removeAttribute('aria-invalid')});
/* Navigation and constantly changing counters should not animate.
   Preserve focus, scroll position, drafts and native modal behavior. */
let lastScope='';
function sync(){
 const s=scope();
 if(s!==lastScope){lastScope=s;if(lookup.d.open&&searchScope!==s)lookup.d.close();if(plan.d.open)plan.d.close();if(invite.d.open)invite.d.close();if(quick.d.open)quick.d.close();switchDraft()}
 soloSearch.hidden=!ctx().userId||body.classList.contains('nh-clean-active');
 quickBtn.hidden=ctx().modo!=='casal'||!ctx().storyId;
 onboard.hidden=!ctx().userId||!!ctx().modo&&!!ctx().storyId;
}
new MutationObserver(sync).observe(body,{attributes:true,attributeFilter:['data-aba','data-nh-workspace','data-nh-mobile-screen','class']});
window.addEventListener('nh-context',sync);window.addEventListener('nh-sessao',e=>{if(!e.detail){draftMap.clear();try{for(let i=sessionStorage.length-1;i>=0;i--){const k=sessionStorage.key(i);if(k?.startsWith('nhUXdraft:'))sessionStorage.removeItem(k)}}catch{}}sync();setTimeout(sync,100);setTimeout(sync,600)});window.addEventListener('pagehide',()=>{if(draftScope)writeDraft(draftScope,chat?.value||'')});
function number(n,value){
 if(!n)return;
 const str=String(value);
 if(n.textContent!==str||n.children.length)n.textContent=str;
}
function flyTo(from,to,icon,container){if(!to||!container?.open||reduced.matches||!from)return;const b=to.getBoundingClientRect(),d=container.getBoundingClientRect(),scale=container.offsetWidth?d.width/container.offsetWidth:1;if(!scale)return;const x=(from.left+from.width/2-d.left)/scale+container.scrollLeft,y=(from.top+from.height/2-d.top)/scale+container.scrollTop,dx=(b.left+b.width/2-from.left-from.width/2)/scale,dy=(b.top+b.height/2-from.top-from.height/2)/scale;const chip=el('span',icon,'nh-ux-fly');chip.style.left=x+'px';chip.style.top=y+'px';container.append(chip);const anim=chip.animate([{transform:'translate(-50%,-50%) scale(.9)',opacity:1},{transform:'translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px)) scale(.4)',opacity:.15}],{duration:440,easing:'cubic-bezier(.15,.8,.35,1)',fill:'forwards'});anim.finished.then(()=>{chip.remove();feedback(to)},()=>chip.remove())}
window.nhUX={skeleton,feedback,search:openSearch,plan:openPlan,invite:openInvite,scope,number,flyTo};
sync();
})();
