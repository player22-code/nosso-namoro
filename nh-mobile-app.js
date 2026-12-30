/* Mobile presentation layer. Existing authentication, history, game and chat
   handlers remain the source of truth. Desktop does not mount this interface. */
(() => {
  'use strict';
  const media = matchMedia('(max-width: 760px), (max-width: 950px) and (max-height: 600px) and (hover: none) and (pointer: coarse)');
  // Use the physical device as well as the viewport: Android browsers can
  // report a desktop-sized layout viewport even on a phone.
  const mobileRequested = () => typeof window.nhMobileLayout === 'function'
    ? window.nhMobileLayout() : media.matches;
  const by = id => document.getElementById(id);
  const body = document.body;
  const originalNav = by('nh-clean-nav'), dashboard = by('nh-clean-dashboard'), panel = by('historia-painel');
  if (!originalNav || !dashboard || !panel) return;
  const icons = {
    home:'<path d="m3 10 9-7 9 7v10h-6v-7H9v7H3Z"/>',
    gallery:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1.6"/><path d="m3 17 6-5 4 4 4-4 4 4"/>',
    chat:'<path d="M21 11a9 9 0 0 1-9 9 9.6 9.6 0 0 1-4-.8L3 21l1.8-5A9 9 0 1 1 21 11Z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/>',
    more:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    letter:'<rect x="2" y="5" width="20" height="15" rx="3"/><path d="m3 7 9 7 9-7"/>',
    pet:'<ellipse cx="6" cy="7" rx="2.4" ry="3"/><ellipse cx="12" cy="5" rx="2.4" ry="3"/><ellipse cx="18" cy="7" rx="2.4" ry="3"/><ellipse cx="21" cy="12" rx="1.8" ry="2.5"/><path d="M6 18c0-3 3-7 6-7s6 4 6 7c0 4-4 3-6 2-2 1-6 2-6-2Z"/>',
    tree:'<path d="M12 22v-9m0 5-6-4m6 2 6-5M12 8 9 5 12 2l3 3-3 3ZM6 14 2 10l4-4 4 4-4 4Zm12-3-4-4 4-4 4 4-4 4Z"/>',
    games:'<path d="M7 7h10a4 4 0 0 1 4 3l1 7a3 3 0 0 1-5 2l-3-3h-4l-3 3a3 3 0 0 1-5-2l1-7a4 4 0 0 1 4-3Z"/><path d="M7 10v5m-2-2h4m7-2h.01m3 3h.01"/>',
    cinema:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="m10 9 5 3.5-5 3.5Z"/>',
    music:'<path d="M9 18V5l12-2v13M9 9l12-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="18" cy="16" rx="3" ry="2"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6m10-6v6M3 11h18m-12 5h6"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
    bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M9 21h6"/>',
    moon:'<path d="M20 15a8.5 8.5 0 0 1-11-11 9 9 0 1 0 11 11Z"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    link:'<path d="m10 13 4-4m-6 6-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m2 3 2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0" transform="translate(1 0)"/>',
    mode:'<circle cx="9" cy="7" r="3"/><path d="M2 20v-2a7 7 0 0 1 14 0v2M17 4a3 3 0 0 1 0 6m5 10v-2a7 7 0 0 0-4-6"/>',
    scene:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 16l6-6 4 4 3-3 5 5"/>',
    heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 1 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>',
    arrow:'<path d="m9 5 7 7-7 7"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>'
  };
  const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';
  const features = [
    ['galeria','gallery','Memórias','Nossas fotos','memory'],
    ['chat','chat','Chat','Conversa a dois','chat'],
    ['pet','pet','Nosso pet','Cuidar e evoluir','pet'],
    ['arvore','tree','Árvore do amor','Nosso jardim','tree'],
    ['mensagem','letter','Cartas','Mensagens especiais','letter'],
    ['musica','music','Playlist','Nossas músicas','music'],
    ['jogos','games','Jogos','Diversão juntos','games'],
    ['cinema','cinema','Cineminha','Assistir juntos','cinema']
  ];
  const button = (key, glyph, label, cls='') => '<button type="button" class="'+cls+'" data-mobile-action="'+key+'">'+icon(glyph)+'<span>'+label+'</span></button>';
  const tile = ([key,glyph,label,caption,art]) => '<button type="button" class="nh-mob-tile nh-mob-'+art+'" data-mobile-action="'+key+'"><span class="nh-mob-art" aria-hidden="true">'+icon(glyph)+'</span><span class="nh-mob-tile-body"><span class="nh-mob-tile-icon">'+icon(glyph)+'</span><strong>'+label+'</strong><small>'+caption+'</small></span><span class="nh-mob-arrow">'+icon('arrow')+'</span></button>';
  let top, dock, sheet, tiles, mounted=false, observer, artObserver, soloPet=false, dockSignature='', diaryCover=null;
  let activeMode='', lastTab='', lastFocus=null, sceneHidden=false, frame=0;
  const couple = () => body.classList.contains('nh-clean-active') && !panel.hidden && by('login-painel').hidden;
  const solo = () => typeof usuario!=='undefined' && !!usuario && typeof modoAtual!=='undefined' && modoAtual==='solo' && !!historiaAtual?.historia_id && !panel.hidden && by('login-painel').hidden;
  // Native scrolling remains passive. Only the visual content stretches at
  // the document edges, and then springs back; controls and navigation stay put.
  const rubberReduced=matchMedia('(prefers-reduced-motion: reduce)');
  let rubberGesture=null,rubberFrame=0,rubberTimer=0,rubberValue=0;
  const rubberDistance=pull=>Math.sign(pull)*Math.min(78,96*(1-Math.exp(-Math.abs(pull)/155)));
  function rubberPull(previous,delta,atTop,atBottom){
    if(!previous)return (delta>0&&atTop||delta<0&&atBottom)?delta:0;
    const next=previous+delta;
    return Math.sign(next)===Math.sign(previous)?next:0;
  }
  function rubberReset(){
    if(rubberFrame)cancelAnimationFrame(rubberFrame);
    if(rubberTimer)clearTimeout(rubberTimer);
    rubberFrame=rubberTimer=0;rubberValue=0;rubberGesture=null;
    body.classList.remove('nh-rubber-active','nh-rubber-spring');
    body.style.removeProperty('--nh-mobile-rubber-y');
  }
  function rubberPaint(value){
    if(Math.abs(rubberValue-value)<.2)return;
    rubberValue=value;
    if(!rubberFrame)rubberFrame=requestAnimationFrame(()=>{rubberFrame=0;body.classList.toggle('nh-rubber-active',!!rubberValue);body.style.setProperty('--nh-mobile-rubber-y',rubberValue.toFixed(2)+'px')});
  }
  function rubberRelease(){
    rubberGesture=null;
    if(rubberFrame){cancelAnimationFrame(rubberFrame);rubberFrame=0}
    if(!rubberValue){rubberReset();return}
    body.classList.add('nh-rubber-active');
    body.style.setProperty('--nh-mobile-rubber-y',rubberValue.toFixed(2)+'px');
    // Commit the stretched pose before enabling the spring transition.
    const content=by('conteudo-privado');
    if(content)content.getBoundingClientRect();
    body.classList.add('nh-rubber-spring');rubberValue=0;
    rubberFrame=requestAnimationFrame(()=>{rubberFrame=0;body.style.setProperty('--nh-mobile-rubber-y','0px');rubberTimer=setTimeout(rubberReset,470)});
  }
  function rubberIgnored(target){
    if(!target?.closest)return true;
    if(target.closest('canvas,video,audio,iframe,dialog,input,select,textarea,[contenteditable],#nh-mobile-top,#nh-mobile-dock,#janela-chat,#janela-musicas,#janela-configuracoes,#nh-clean-modal'))return true;
    if(document.querySelector('dialog[open]'))return true;
    // Never stretch the page when swiping a nested scrolling list or panel.
    for(let el=target;el&&el!==body&&el!==document.documentElement;el=el.parentElement){
      const css=getComputedStyle(el);
      if((/auto|scroll/.test(css.overflowY)&&el.scrollHeight>el.clientHeight+3)||(/auto|scroll/.test(css.overflowX)&&el.scrollWidth>el.clientWidth+3))return true;
    }
    return false;
  }
  function rubberStart(e){
    if(!body.classList.contains('nh-mobile-app')||rubberReduced.matches||e.touches.length!==1||rubberIgnored(e.target)){rubberReset();return}
    rubberReset();
    const t=e.touches[0];
    rubberGesture={id:t.identifier,x:t.clientX,y:t.clientY,lastY:t.clientY,axis:'',pull:0};
  }
  function rubberMove(e){
    if(!rubberGesture)return;
    if(e.touches.length!==1||!body.classList.contains('nh-mobile-app')||rubberReduced.matches){rubberRelease();return}
    const t=e.touches[0],g=rubberGesture;
    if(t.identifier!==g.id){rubberRelease();return}
    const dx=t.clientX-g.x,dy=t.clientY-g.y,delta=t.clientY-g.lastY;
    g.lastY=t.clientY;
    if(!g.axis){
      if(Math.max(Math.abs(dx),Math.abs(dy))<9)return;
      g.axis=Math.abs(dy)>Math.abs(dx)*1.15?'y':'x';
    }
    if(g.axis!=='y')return;
    const scroller=document.scrollingElement||document.documentElement;
    const top=scroller.scrollTop<=2;
    const bottom=scroller.scrollTop+scroller.clientHeight>=scroller.scrollHeight-2;
    g.pull=rubberPull(g.pull,delta,top,bottom);
    rubberPaint(rubberDistance(g.pull));
  }
  function installRubberScroll(){
    const passive={passive:true};
    document.addEventListener('touchstart',rubberStart,passive);
    document.addEventListener('touchmove',rubberMove,passive);
    document.addEventListener('touchend',rubberRelease,passive);
    document.addEventListener('touchcancel',rubberRelease,passive);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)rubberReset()});
    window.addEventListener('orientationchange',rubberReset,passive);
    rubberReduced.addEventListener('change',rubberReset);
  }

  function build() {
    if (mounted) return;
    mounted=true;
    installRubberScroll();
    top=document.createElement('div');top.id='nh-mobile-top';top.hidden=true;
    top.innerHTML='<button type="button" class="nh-mob-brand" data-mobile-action="inicio">'+icon('heart')+'<span>Nossa História</span></button><div class="nh-mob-top-actions"><button type="button" class="nh-mob-icon-btn" data-mobile-action="tema" aria-label="Alternar tema">'+icon('moon')+'</button><button type="button" class="nh-mob-icon-btn" data-mobile-action="notificacoes" aria-label="Solicitações de conexão">'+icon('bell')+'</button><button type="button" class="nh-mob-icon-btn nh-design-more" data-mobile-action="mais" aria-label="Mais espaços" aria-haspopup="dialog" aria-controls="nh-mobile-sheet" aria-expanded="false">'+icon('more')+'</button></div>';
    body.prepend(top);
    dock=document.createElement('nav');dock.id='nh-mobile-dock';dock.hidden=true;dock.setAttribute('aria-label','Navegação do celular');
    body.append(dock);
    tiles=document.createElement('div');tiles.id='nh-mobile-tiles';tiles.className='nh-mobile-only';tiles.hidden=true;
    tiles.innerHTML='<div class="nh-mob-grid-heading"><h2>Nossos espaços</h2><button type="button" data-mobile-action="mais">Ver tudo '+icon('arrow')+'</button></div><div class="nh-mob-grid">'+features.map(tile).join('')+'</div>';
    dashboard.querySelector('.nh-clean-hero').after(tiles);
    const romanticHero=document.createElement('div');romanticHero.id='nh-design-hero';romanticHero.className='nh-mobile-only';romanticHero.hidden=true;
    romanticHero.innerHTML='<div class="nh-design-romance-title"><span class="nh-design-heart" aria-hidden="true">♡</span><h1>Nossa História</h1><p class="nh-design-day-copy">♥ O nosso cantinho a dois ♥</p><p class="nh-design-night-copy">O nosso universo a dois</p></div>';
    dashboard.prepend(romanticHero);
    const galleryView=by('aba-galeria'),gallery=by('galeria');
    if(galleryView&&gallery){
      diaryCover=document.createElement('div');diaryCover.id='nh-diary-cover';diaryCover.hidden=true;
      diaryCover.innerHTML='<div class="nh-diary-heading"><span aria-hidden="true" class="nh-design-heart">♡</span><h1>Nossa História</h1><p>Diário do nosso amor</p><span class="nh-diary-bookmark" aria-hidden="true">♡</span></div><div class="nh-diary-collage" aria-label="Lembranças do casal"><button type="button" class="nh-diary-photo" data-mobile-action="diario-fotos"><span class="nh-diary-photo-inner"></span><span aria-hidden="true">♡</span></button><button type="button" class="nh-diary-photo" data-mobile-action="diario-fotos"><span class="nh-diary-photo-inner"></span><span aria-hidden="true">♡</span></button></div><div class="nh-diary-grid">'+button('diario-fotos','gallery','Nossas memórias','nh-diary-tile')+button('arvore','tree','Árvore do amor','nh-diary-tile')+button('mensagem','letter','Cartas','nh-diary-tile')+button('pet','pet','Nosso pet','nh-diary-tile')+'</div>';
      galleryView.prepend(diaryCover);
      let lastSources='';
      const syncDiary=()=>{
        const photos=[...gallery.querySelectorAll('img.foto, .item-foto img')].filter(img=>img.getAttribute('src')).map(img=>img.getAttribute('src'));
        const selected=photos.slice(0,2);
        const signature=selected.join('|');if(signature===lastSources&&diaryCover.dataset.ready==='yes')return;
        lastSources=signature;diaryCover.dataset.ready='yes';
        diaryCover.querySelectorAll('.nh-diary-photo-inner').forEach((slot,i)=>{
          if(selected[i]){const img=document.createElement('img');img.alt='Lembrança do casal';img.src=selected[i];img.decoding='async';slot.replaceChildren(img)}
          else{slot.innerHTML=icon('gallery')+'<span>Adicionar foto</span>'}
        });
      };
      new MutationObserver(syncDiary).observe(gallery,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
      syncDiary();
    }
    sheet=document.createElement('dialog');sheet.id='nh-mobile-sheet';sheet.setAttribute('aria-labelledby','nh-mobile-sheet-title');
    body.append(sheet);
    sheet.addEventListener('click',e=>{if(e.target===sheet)sheet.close()});
    sheet.addEventListener('close',()=>{[...dock.querySelectorAll('[data-mobile-action="mais"]'),...top.querySelectorAll('[data-mobile-action="mais"]')].forEach(b=>b.setAttribute('aria-expanded','false'));if(lastFocus?.isConnected&&lastFocus.getClientRects().length)lastFocus.focus({preventScroll:true});lastFocus=null;sync()});
    // A screenshot-free preview of existing vector artwork; the source SVGs
    // are serialized into local data URLs and are not cloned into the DOM.
    const setArt=(kind,source) => {
      const target=tiles.querySelector('.nh-mob-'+kind+' .nh-mob-art');if(!target||!source)return;
      const img=document.createElement('img');img.alt='';img.decoding='async';img.loading='lazy';img.src=source;
      target.replaceChildren(img);
    };
    const svgURI=svg=>svg?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg):null;
    for(const [kind,index] of [['letter',0],['music',1]]) {
      const svg=dashboard.querySelectorAll('.nh-clean-art > svg')[index];
      if(svg){const copy=svg.cloneNode(true);copy.setAttribute('xmlns','http://www.w3.org/2000/svg');setArt(kind,svgURI(new XMLSerializer().serializeToString(copy)))}
    }
    const tree=by('nh-tree-scene')?.querySelector('svg');
    if(tree){const copy=tree.cloneNode(true);copy.setAttribute('xmlns','http://www.w3.org/2000/svg');setArt('tree',svgURI(new XMLSerializer().serializeToString(copy)))}
    try{if(window.PoupyArt?.svg)setArt('pet',svgURI(window.PoupyArt.svg(0,'idle',0)))}catch{}
    const petTop=by('poupy-web')?.querySelector('.pou-top');
    if(petTop&&!petTop.querySelector('.nh-pet-title-board')){const nameBoard=document.createElement('div');nameBoard.className='nh-pet-title-board';nameBoard.setAttribute('aria-hidden','true');nameBoard.textContent='♥ Nosso Pet ♥';petTop.prepend(nameBoard)}
    const art=by('nh-clean-feature-art');
    function updateMemory(){
      const target=tiles.querySelector('.nh-mob-memory .nh-mob-art'), src=art?.querySelector('img')?.getAttribute('src');
      if(!src){if(target.querySelector('img'))target.innerHTML=icon('gallery');target.classList.remove('nh-mob-real-photo');return}
      if(target.querySelector('img')?.getAttribute('src')!==src){const img=document.createElement('img');img.alt='';img.decoding='async';img.loading='lazy';img.src=src;target.replaceChildren(img)}
      target.classList.add('nh-mob-real-photo');
    }
    if(art){artObserver=new MutationObserver(updateMemory);artObserver.observe(art,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});updateMemory()}
    document.addEventListener('click',handle);
    observer=new MutationObserver(queue);
    observer.observe(body,{attributes:true,attributeFilter:['class','data-aba','data-nh-workspace','data-interface']});
    for(const id of ['historia-painel','login-painel','modo-btn-solo','modo-btn-casal','aba-btn-mensagem','janela-chat']){
      const el=by(id);if(el)observer.observe(el,{attributes:true,attributeFilter:['hidden','class','disabled']});
    }
    window.visualViewport?.addEventListener('resize',queue,{passive:true});
    window.addEventListener('resize',queue,{passive:true});
    document.addEventListener('focusin',queue);document.addEventListener('focusout',queue);
  }
  function nativeGo(key){
    const btn=originalNav.querySelector('[data-nh-go="'+key+'"]')||by('nh-work-tabs')?.querySelector('[data-nh-go="'+key+'"]')||dashboard.querySelector('[data-nh-go="'+key+'"]');
    if(btn)btn.click();
  }
  function openSheet(){
    if(!activeMode||sheet.open)return;
    const isCouple=activeMode==='casal';
    const menu=isCouple?features:[['pet','pet','Meu pet'],['jogos','games','Jogos'],['musica','music','Playlist']];
    const extra=isCouple?[['datas','calendar','Datas especiais'],['conexao','link','Conexão']]:(!by('aba-btn-mensagem').hidden?[['mensagem','letter','Mensagens']]:[]);
    const tools=[['modo','mode','Alterar modo'],['tema',body.classList.contains('tema-escuro')?'sun':'moon','Alternar tema'],...(isCouple?[['cenario','scene',sceneHidden?'Mostrar cenário':'Ocultar cenário']]:[]),['perfil','settings','Configurações']];
    sheet.innerHTML='<div class="nh-mobile-sheet-inner"><div class="nh-mob-grabber"></div><div class="nh-mob-sheet-heading"><h2 id="nh-mobile-sheet-title">Mais espaços</h2><button class="nh-mob-icon-btn" type="button" data-mobile-action="fechar" aria-label="Fechar menu">'+icon('close')+'</button></div><div class="nh-mob-sheet-grid">'+[...menu,...extra,...tools].map(([key,glyph,label])=>button(key,glyph,label,'nh-mob-sheet-btn')).join('')+'</div></div>';
    lastFocus=document.activeElement;
    sheet.showModal();[...dock.querySelectorAll('[data-mobile-action="mais"]'),...top.querySelectorAll('[data-mobile-action="mais"]')].forEach(b=>b.setAttribute('aria-expanded','true'));
  }
  function handle(e){
    const control=e.target.closest('[data-mobile-action]');if(!control||!activeMode||!mobileRequested())return;
    e.preventDefault();
    const key=control.dataset.mobileAction;const isCouple=activeMode==='casal';
    if(key==='mais'){openSheet();return}
    if(key==='diario-fotos'){
      if(!by('galeria')?.querySelector('img.foto, .item-foto img')){by('adicionar-foto')?.click();return}
      by('galeria')?.scrollIntoView({behavior:rubberReduced.matches?'auto':'smooth',block:'start'});
      return;
    }
    if(key==='fechar'){sheet.close();return}
    if(sheet.open)sheet.close();
    if(key!=='modo')body.classList.remove('nh-mobile-mode-open');
    if(key==='notificacoes'){by('nh-notificacoes')?.click();return}
    if(key==='perfil'){by('botao-configuracoes')?.click();return}
    if(key==='tema'){by('botao-tema')?.click();queue();return}
    if(key==='musica'){if(by('janela-musicas').hidden)by('botao-musica')?.click();return}
    if(key==='modo'){
      body.classList.add('nh-mobile-mode-open');by('modo-seletor').hidden=false;
      requestAnimationFrame(()=>by('modo-seletor').scrollIntoView({block:'start',behavior:'auto'}));return;
    }
    if(key==='cenario'&&isCouple){sceneHidden=!sceneHidden;body.classList.toggle('nh-mobile-scene-off',sceneHidden);nativeGo('inicio');return}
    if(isCouple){nativeGo(key);queue();return}
    // The individual space keeps the original actions and restrictions.
    if(key==='pet'){soloPet=true;by('aba-btn-inicio').click();requestAnimationFrame(()=>by('mascote-juntos')?.scrollIntoView({block:'start',behavior:'auto'}))}
    else if(['inicio','jogos','mensagem'].includes(key)){soloPet=false;by('aba-btn-'+key)?.click();window.scrollTo({top:0,behavior:'auto'})}
    queue();
  }
  function setDock(mode,screen){
    const currentSignature=mode+':'+screen;
    if(dockSignature===currentSignature)return;
    dockSignature=currentSignature;
    let items;
    if(mode==='solo')items=[['inicio','home','Início'],['pet','pet','Pet'],['jogos','games','Jogos'],['mais','heart','Nós']];
    else if(screen==='romantic')items=[['inicio','home','Início'],['galeria','gallery','Memórias'],['pet','pet','Pet'],['chat','chat','Chat']];
    else if(screen==='diary')items=[['inicio','home','Início'],['galeria','gallery','Diário'],['pet','pet','Pet'],['mais','heart','Nós']];
    else if(screen==='pet')items=[['inicio','home','Início'],['pet','pet','Pet'],['galeria','gallery','Memórias'],['mais','heart','Nós']];
    else if(screen==='night')items=[['inicio','home','Início'],['galeria','heart','Memórias'],['pet','pet','Pet'],['chat','chat','Chat'],['cinema','cinema','Cinema']];
    else items=[['inicio','home','Início'],['galeria','gallery','Memórias'],['pet','pet','Pet'],['chat','chat','Chat'],['mais','heart','Nós']];
    dock.dataset.items=String(items.length);
    dock.innerHTML=items.map(([key,glyph,label])=>button(key,glyph,label,'nh-mob-dock-btn')).join('');
    const more=dock.querySelector('[data-mobile-action="mais"]');if(more){more.setAttribute('aria-haspopup','dialog');more.setAttribute('aria-controls','nh-mobile-sheet');more.setAttribute('aria-expanded',String(!!sheet.open));}
  }
  function queue(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;sync()})}
  function sync(){
    const onPhone=mobileRequested();
    body.classList.toggle('nh-mobile-view',onPhone);
    if(!onPhone&&!mounted)return;
    if(onPhone)build();
    if(!mounted)return;
    const mode=onPhone?(couple()?'casal':solo()?'solo':''):'';
    if(mode!==activeMode){
      if(sheet.open)sheet.close();
      rubberReset();
      activeMode=mode;soloPet=false;lastTab='';body.classList.remove('nh-mobile-mode-open');
      dockSignature='';
    }
    body.classList.toggle('nh-mobile-app',!!mode);
    body.classList.toggle('nh-mobile-couple',mode==='casal');
    body.classList.toggle('nh-mobile-solo',mode==='solo');
    body.classList.toggle('nh-mobile-scene-off',!!mode&&sceneHidden);
    top.hidden=dock.hidden=!mode;tiles.hidden=mode!=='casal';
    if(!mode){body.classList.remove('nh-mobile-keyboard');body.style.removeProperty('--nh-mobile-vh');delete body.dataset.nhMobileScreen;const hero=by('nh-design-hero');if(hero)hero.hidden=true;if(diaryCover)diaryCover.hidden=true;return}
    const tab=body.dataset.aba||'inicio';const ws=body.dataset.nhWorkspace||'inicio';
    if(mode==='solo'&&tab!==lastTab&&tab!=='inicio')soloPet=false;
    lastTab=tab;
    const dark=body.classList.contains('tema-escuro');
    const screen=mode==='casal'?(tab==='galeria'?'diary':tab==='inicio'&&ws==='pet'?'pet':tab==='inicio'&&ws==='inicio'?(dark?'night':'romantic'):'other'):(tab==='inicio'&&soloPet?'pet':'other');
    if(body.dataset.nhMobileScreen!==screen)body.dataset.nhMobileScreen=screen;
    const hero=by('nh-design-hero');if(hero)hero.hidden=!['romantic','night'].includes(screen);
    if(diaryCover)diaryCover.hidden=screen!=='diary';
    setDock(mode,screen);
    const petTile=tiles.querySelector('[data-mobile-action="pet"] strong'),cinemaTile=tiles.querySelector('[data-mobile-action="cinema"] strong');
    if(petTile)petTile.textContent=screen==='night'?'Pet':'Nosso pet';
    if(cinemaTile)cinemaTile.textContent=screen==='night'?'Cinema':'Cineminha';
    const selected=mode==='casal'?(ws==='chat'?'chat':ws==='pet'?'pet':ws==='cinema'?'cinema':tab==='galeria'?'galeria':tab==='inicio'&&(ws==='inicio'||ws==='data')?'inicio':'mais'):(tab==='jogos'?'jogos':tab==='inicio'?(soloPet?'pet':'inicio'):'mais');
    dock.querySelectorAll('button').forEach(b=>{const on=b.dataset.mobileAction===selected;if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
    const theme=top.querySelector('[data-mobile-action="tema"]');const themeName=dark?'sun':'moon';if(theme.dataset.themeIcon!==themeName){theme.dataset.themeIcon=themeName;theme.innerHTML=icon(themeName)}
    const vv=window.visualViewport;const active=document.activeElement;
    const keyboard=!!vv&&window.innerHeight-vv.height>110&&!!active?.matches('input,textarea,[contenteditable="true"]');
    body.classList.toggle('nh-mobile-keyboard',keyboard);
    body.style.setProperty('--nh-mobile-vh',Math.round(vv?.height||window.innerHeight)+'px');
  }
  media.addEventListener('change',queue);
  window.addEventListener('orientationchange',queue,{passive:true});
  window.addEventListener('pageshow',queue);
  sync();
})();



