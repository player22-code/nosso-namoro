/* Nossa História 2.0 — presentation only. Existing handlers own navigation, media and state. */
(()=>{
'use strict';
const $=id=>document.getElementById(id), body=document.body;
const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const paths={
 inicio:'<path d="m3 10 9-7 9 7v10h-6v-7H9v7H3z"/>',
 memorias:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="2"/><path d="m3 17 6-6 4 4 3-3 5 5"/>',
 galeria:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m3 17 6-6 4 4 3-3 5 5"/><circle cx="16" cy="8" r="2"/>',
 mensagem:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
 arvore:'<path d="M12 22v-7m0 4-5-5m5 3 5-5"/><path d="M6 15a4 4 0 0 1-2-7 4 4 0 0 1 7-4 4 4 0 0 1 7 3 4 4 0 0 1 0 8"/>',
 pet:'<ellipse cx="6" cy="8" rx="2" ry="3"/><ellipse cx="11" cy="5" rx="2" ry="3"/><ellipse cx="17" cy="6" rx="2" ry="3"/><ellipse cx="20" cy="11" rx="2" ry="3"/><path d="M6 19c-2-4 4-8 6-8s8 4 6 8c-2 3-4 0-6 0s-4 3-6 0Z"/>',
 jogos:'<path d="M6 7h12c2 0 3 2 4 8 1 4-2 5-5 1H7c-3 4-6 3-5-1 1-6 2-8 4-8Z"/><path d="M6 10v5m-2.5-2.5h5M16 11h.01M19 14h.01"/>',
 cinema:'<rect x="3" y="8" width="18" height="13" rx="2"/><path d="m3 8 16-5 1 4-16 5M7 5l4 3m3-5 4 3m-8 10 4 2-4 2z"/>',
 chat:'<path d="M21 11a9 9 0 0 1-9 9H4l2-4a9 9 0 1 1 15-5Z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/>',
 musica:'<path d="M9 18V5l11-2v13M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="16" rx="3" ry="2"/>',
 planner:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-14 5 3 3 6-6"/>',
 datas:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m9 8c-5-3-5-7-2-6 1 0 2 1 2 1 2-3 6 0 3 3z"/>',
 perfil:'<circle cx="12" cy="12" r="3"/><path d="M10 3h4l1 3 3 1 3 2v4l-3 1-1 3-3 3h-4l-1-3-3-1-3-2v-4l3-1 1-3z"/>',
 conexao:'<path d="M9 15l6-6M7 17l-2 2a4 4 0 0 1-6-6l6-6a4 4 0 0 1 6 0m2 0 2-2a4 4 0 0 1 6 6l-6 6a4 4 0 0 1-6 0" transform="translate(2 0)"/>',
 modo:'<circle cx="8" cy="7" r="3"/><circle cx="17" cy="9" r="2"/><path d="M2 20v-2a6 6 0 0 1 12 0v2m2-5a5 5 0 0 1 6 5"/>',
 tema:'<path d="M21 14A9 9 0 0 1 10 3 9 9 0 1 0 21 14Z"/>', cenario:'<path d="m2 19 6-10 4 6 4-9 6 13z"/><circle cx="7" cy="5" r="2"/>',
 plan:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-14 5h4"/>',
 invite:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3m4-13v6m-3-3h6"/>',
 quick:'<path d="m13 2-8 12h6l-1 8 9-12h-6z"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 5 5"/>',
 living:'<path d="M4 12V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5M3 11h3v5h12v-5h3v7H3zM5 18v2m14-2v2"/>',
 bedroom:'<path d="M3 5v15m0-6h18v6m0-6v-3a2 2 0 0 0-2-2h-7v5m-9 0V9h5a2 2 0 0 1 2 2v3"/>',
 kitchen:'<path d="M3 10h16a7 7 0 0 1-7 7H9a6 6 0 0 1-6-7Zm16 1h1a2 2 0 1 1 0 4h-2M6 21h11M8 3c-3 2 3 3 0 5m5-5c-3 2 3 3 0 5"/>',
 bathroom:'<path d="M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zm3 7-1 2m13-2 1 2M5 12V5a2 2 0 0 1 4 0v1m-2 2 2 1m2-1 1 2"/>',
 garden:'<path d="M5 21c1-8 6-14 15-17 1 10-5 16-13 15M7 18l10-10"/>',
 hunger:'<path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v19m12-19c-4 0-5 5-5 10h5m0-10v19"/>',
 clean:'<path d="M6 2h9v4h-3m-6 0h12m-10 3-1 2m5-2v2m5-2 1 2m-9 3-1 2m5-2v2m5-2 1 2"/>',
 happy:'<circle cx="12" cy="12" r="9"/><path d="M8 10h.01M16 10h.01M8 14q4 5 8 0"/>',
 energy:'<path d="m13 2-8 12h7l-1 8 9-12h-7z"/>',
 shop:'<path d="M3 3h18l1 6H2zM4 9v12h16V9M9 21v-8h6v8"/>',
 games:'<path d="M6 7h12c2 0 3 2 4 8 1 4-2 5-5 1H7c-3 4-6 3-5-1 1-6 2-8 4-8Z"/><path d="M6 10v5m-2.5-2.5h5M16 11h.01M19 14h.01"/>',
 missions:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>',
 activity:'<path d="M4 20V9h4v11m3 0V4h4v16m3 0v-7h4v7M2 20h20"/>',
 heart:'<path d="M20 5a5 5 0 0 0-8 2 5 5 0 0 0-8-2c-5 4 1 11 8 15 7-4 13-11 8-15z"/>',
 play:'<path d="m6 3 15 9-15 9z"/>', hourglass:'<path d="M5 3h14M5 21h14m-2-18v4l-5 5 5 5v4M7 3v4l5 5-5 5v4"/>'
};
function icon(key){const s=node('span','nh-v2-line');s.setAttribute('aria-hidden','true');s.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(paths[key]||paths.quick)+'</svg>';return s}
const nav=$('nh-clean-nav'),more=$('nh-clean-more'),menu=more?.querySelector('.nh-clean-menu'),pages=menu?.querySelector('.nh-polish-menu-pages');
if(menu&&pages){
 const buttons=[...menu.querySelectorAll('button')];
 const find=(key,label)=>buttons.find(b=>key?b.dataset.nhGo===key&&(!pages.contains(b)):b.textContent.trim()===label);
 const addIcon=(b,key)=>{if(!b.querySelector('svg,.nh-v2-line'))b.prepend(icon(key));if(!b.querySelector('.nh-v2-chevron')){const arrow=node('span','nh-v2-chevron','›');arrow.setAttribute('aria-hidden','true');b.append(arrow)}};
 const group=(title,items)=>{const section=node('section','nh-v2-menu-section'),heading=node('h3','nh-v2-menu-title',title),rows=node('div','nh-v2-menu-rows');section.append(heading,rows);for(const [b,key] of items){if(b){addIcon(b,key);rows.append(b)}}return section};
 const search=find(null,'Buscar no site');if(search){search.classList.add('nh-v2-menu-search');search.prepend(icon('search'));menu.prepend(search)}
 pages.querySelector('[data-nh-go="perfil"]')?.remove();
 for(const b of pages.querySelectorAll('button'))addIcon(b,b.dataset.nhGo);
 const title=node('h3','nh-v2-menu-title nh-v2-mobile-only','Nossa história');pages.before(title);
 const planner=node('button',null,'Nossos planos');planner.type='button';planner.addEventListener('click',()=>{more.open=false;window.nhQuality?.openPlanner()});
 const dates=node('button',null,'Datas especiais');dates.type='button';dates.dataset.nhGo='datas';
 const entertainment=group('A dois',[[find('pet'),'pet'],[find('jogos'),'jogos'],[find('cinema'),'cinema'],[find('musica'),'musica'],[planner,'planner'],[dates,'datas'],[find('chat'),'chat']]);
 const account=group('Conta',[[find('perfil'),'perfil'],[find('conexao'),'conexao'],[find(null,'Meu plano'),'plan'],[find(null,'Convites e indicações'),'invite']]);
 const advanced=node('details','nh-v2-menu-extras');const summary=node('summary',null,'Mais opções');advanced.append(summary,group('',[[find('modo'),'modo'],[find('tema'),'tema'],[find('cenario'),'cenario'],[find(null,'Ações rápidas'),'quick']]));
 menu.append(entertainment,account,advanced);
 function syncMenu(){const active=body.dataset.nhWorkspace==='externo'?body.dataset.aba:body.dataset.nhWorkspace;for(const b of menu.querySelectorAll('[data-nh-go]'))b.setAttribute('aria-current',String(b.dataset.nhGo===active));}
 new MutationObserver(syncMenu).observe(body,{attributes:true,attributeFilter:['data-aba','data-nh-workspace']});more.addEventListener('toggle',()=>{if(more.open){advanced.open=false;syncMenu();menu.scrollTop=0}});
}
const home=$('nh-home-preview'),grid=home?.querySelector('.nh-hp-grid');
if(grid){
 const descriptions={photo:'Nossas lembranças',letter:'Recados cheios de amor',pet:'Cuide do nosso amiguinho',plan:'Sonhos e próximos passos',cinema:'Filmes para vermos juntos',tree:'Nossas memórias e conquistas',chat:'Nossa conversa',game:'Desafios a dois'};
 for(const [key,desc] of Object.entries(descriptions)){const card=grid.querySelector('.nh-hp-'+key);if(card)card.querySelector('.nh-hp-cardhead').append(node('span','nh-v2-preview-copy',desc))}
 const cardOrder=['photo','letter','pet','plan','cinema','tree','chat','game'];for(const k of cardOrder){const c=grid.querySelector('.nh-hp-'+k);if(c)grid.append(c)}
 // Keep the data-rich previews on desktop and the concise version on small screens.
 const time=document.querySelector('.nh-clean-time');if(time){const b=node('button','nh-v2-time-more','Detalhes');b.type='button';b.setAttribute('aria-expanded','false');b.addEventListener('click',()=>{const open=time.classList.toggle('nh-v2-time-expanded');b.setAttribute('aria-expanded',String(open));b.textContent=open?'Recolher':'Detalhes'});time.querySelector('.nh-clean-time-top')?.append(b);const ring=time.querySelector('.nh-clean-ring');if(ring){ring.replaceChildren(icon('hourglass'))}}
 const couple=$('nh-clean-couple');if(couple){const update=()=>{const plus=couple.querySelector('.nh-profile-plus');if(plus&&plus.textContent!=='♡')plus.textContent='♡'};new MutationObserver(update).observe(couple,{childList:true,subtree:true});update()}
}
const pet=$('poupy-web');
if(pet){
 function paintPetIcons(){
  for(const b of pet.querySelectorAll('.p4-rooms button[data-room]')){const slot=b.querySelector('.p4-room-icon');if(slot&&!slot.querySelector('.nh-v2-line'))slot.replaceChildren(icon(b.dataset.room))}
  for(const n of pet.querySelectorAll('.p4-need')){const slot=n.querySelector('.p4-need-icon');if(slot&&!slot.querySelector('.nh-v2-line'))slot.replaceChildren(icon(n.dataset.need))}
  for(const b of pet.querySelectorAll('.p4-menu button[data-p4-panel]')){const slot=b.querySelector('.p4-menu-icon');if(slot&&!slot.querySelector('.nh-v2-line'))slot.replaceChildren(icon(b.dataset.p4Panel))}
 }
 const obs=new MutationObserver(()=>{paintPetIcons();if(pet.querySelectorAll('.p4-rooms .nh-v2-line').length===5)obs.disconnect()});if(!pet.querySelector('.p4-rooms button'))obs.observe(pet,{childList:true,subtree:true});paintPetIcons();
}
const miniSources={photo:'nh-hp-photo-count',pet:'nh-hp-pet-name',plan:'nh-hp-plan-title',cinema:'nh-hp-cinema-text',tree:'nh-hp-tree-count'};
for(const [k,id] of Object.entries(miniSources)){const source=$(id),target=grid?.querySelector('.nh-hp-'+k+' .nh-v2-preview-copy');if(source&&target){const fallback=target.textContent;function sync(){const value=source.textContent?.trim();target.textContent=value&&value.length<75?value:fallback}new MutationObserver(sync).observe(source,{childList:true,characterData:true,subtree:true});sync()}}
const planner=document.querySelector('.nh-ux-planner'),planForm=planner?.querySelector('.nh-plan-form');
if(planner&&planForm){const toggle=node('button','nh-v2-new-plan','＋ Novo item');toggle.type='button';toggle.setAttribute('aria-expanded','false');toggle.addEventListener('click',()=>{const open=planner.classList.toggle('nh-v2-plan-compose');toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'Recolher formulário':'＋ Novo item';if(open)planForm.querySelector('input')?.focus({preventScroll:true})});planForm.before(toggle);
 const syncPlan=()=>{toggle.hidden=planForm.hidden;planner.classList.remove('nh-v2-plan-compose');toggle.setAttribute('aria-expanded','false');toggle.textContent='＋ Novo item'};
 new MutationObserver(syncPlan).observe(planForm,{attributes:true,attributeFilter:['hidden']});planner.querySelector('.nh-plan-tabs')?.addEventListener('click',syncPlan);planner.addEventListener('close',syncPlan);
}
const upload=$('adicionar-foto'),gallery=$('galeria');if(upload&&gallery){const section=gallery.closest('section');if(section){section.classList.add('nh-v2-gallery-section');const heading=section.querySelector('h2');heading?.after(upload)}}
})();
