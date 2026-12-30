/* Mobile presentation layer. Existing authentication, history, game and chat
   handlers remain the source of truth. Desktop does not mount this interface. */
(() => {
  'use strict';
  const drawerCSS = "\n/* A single, phone-only navigation drawer. The desktop interface is untouched. */\nbody.nh-mobile-app,body[data-interface=\"vidro\"].nh-mobile-app {--mob-nav-height:0px!important;--mob-top-height:64px!important}\nbody.nh-mobile-app #nh-mobile-dock,body.nh-mobile-app #nh-mobile-tiles,body.nh-mobile-app[data-nh-mobile-screen] #nh-mobile-tiles,body.nh-mobile-app #nh-mobile-dock:not([hidden]){display:none!important}\nbody[data-interface=\"vidro\"].nh-mobile-app #nh-mobile-top:not([hidden]){\n position:sticky!important;inset:0 0 auto!important;top:0!important;left:0!important;right:0!important;width:100%!important;max-width:none!important;min-height:64px!important;\n display:flex!important;justify-content:space-between;align-items:center;gap:12px;\n padding:8px max(13px,env(safe-area-inset-right,0px)) 8px max(15px,env(safe-area-inset-left,0px))!important;\n background:var(--mob-card)!important;color:var(--mob-ink)!important;border-bottom:1px solid var(--mob-line)!important;box-shadow:0 3px 14px #29142b12!important;z-index:1040;\n}\nbody[data-interface=\"vidro\"].nh-mobile-app #nh-mobile-top .nh-mob-brand{display:flex!important;align-items:center;gap:9px;font-size:clamp(20px,5.5vw,27px)!important;min-width:0;flex:1}\nbody[data-interface=\"vidro\"].nh-mobile-app #nh-mobile-top .nh-mob-brand svg{width:25px;height:25px;flex:none}\nbody[data-interface=\"vidro\"].nh-mobile-app #nh-mobile-top .nh-mob-icon-btn{width:48px!important;height:48px!important;min-height:48px!important;border-radius:12px!important;background:var(--mob-tint)!important;color:var(--mob-ink)!important;border:1px solid var(--mob-line)!important;padding:10px!important;flex:none}\nbody[data-interface=\"vidro\"].nh-mobile-app #nh-mobile-top .nh-mob-icon-btn svg{width:27px!important;height:27px!important;stroke-width:2}\nbody[data-interface=\"vidro\"].nh-mobile-app:has(#historia-painel:not([hidden])):has(#login-painel[hidden]) #conteudo-privado{padding-bottom:max(14px,env(safe-area-inset-bottom,0px))!important}\nbody.nh-mobile-app #nh-mobile-sheet[open]{\n position:fixed!important;inset:0 0 0 auto!important;display:block!important;width:min(88vw,380px)!important;max-width:none!important;height:100dvh!important;max-height:100dvh!important;\n margin:0!important;border:0!important;border-radius:20px 0 0 20px!important;overflow-y:auto!important;overscroll-behavior:contain;\n background:var(--mob-card)!important;color:var(--mob-ink)!important;box-shadow:-16px 0 60px #1e102b45!important;padding:0!important;\n}\nbody.nh-mobile-app #nh-mobile-sheet::backdrop{background:#2013259c;backdrop-filter:blur(3px)}\nbody.nh-mobile-app:has(#nh-mobile-sheet[open]){overflow:hidden}\nbody.nh-mobile-app #nh-mobile-sheet .nh-mobile-sheet-inner{padding:0 12px max(18px,env(safe-area-inset-bottom,0px))!important}\nbody.nh-mobile-app #nh-mobile-sheet .nh-mob-sheet-heading{position:sticky;top:0;z-index:1;margin:0 -12px 8px;padding:12px 14px;background:var(--mob-card);border-bottom:1px solid var(--mob-line)}\nbody.nh-mobile-app #nh-mobile-sheet .nh-mob-sheet-heading h2{font-size:27px!important;color:var(--mob-ink)!important}\nbody.nh-mobile-app #nh-mobile-sheet .nh-mob-sheet-heading button{width:44px;height:44px;border-radius:12px;color:var(--mob-ink);background:var(--mob-tint);border:1px solid var(--mob-line)}\nbody.nh-mobile-app #nh-mobile-sheet .nh-mob-sheet-grid{grid-template-columns:minmax(0,1fr)!important;gap:3px!important}\nbody.nh-mobile-app #nh-mobile-sheet .nh-menu-group-label{padding:13px 10px 6px;font:700 12px/1.3 system-ui,sans-serif;text-transform:uppercase;letter-spacing:.08em;color:var(--mob-muted)}\nbody.nh-mobile-app #nh-mobile-sheet .nh-mob-sheet-btn{width:100%;min-height:54px!important;display:flex;align-items:center;gap:13px!important;border-radius:12px!important;border:1px solid transparent!important;background:transparent!important;padding:12px 11px!important;color:var(--mob-ink)!important;font:600 16px/1.25 system-ui,sans-serif!important;text-align:left}\nbody.nh-mobile-app #nh-mobile-sheet .nh-mob-sheet-btn span{flex:1;min-width:0}\nbody.nh-mobile-app #nh-mobile-sheet .nh-mob-sheet-btn svg{width:23px!important;height:23px!important;flex:none;color:var(--mob-accent)}\nbody.nh-mobile-app #nh-mobile-sheet .nh-mob-sheet-btn::after{content:'›';font-size:23px;line-height:1;opacity:.58}\nbody.nh-mobile-app #nh-mobile-sheet .nh-mob-sheet-btn[aria-current=\"page\"]{background:var(--mob-tint)!important;color:var(--mob-accent)!important;border-color:var(--mob-line)!important;font-weight:750!important}\nbody.nh-mobile-app #nh-mobile-sheet .nh-mob-sheet-btn:active{background:var(--mob-tint)!important}\n@media(prefers-reduced-motion:no-preference){body.nh-mobile-app #nh-mobile-sheet[open]{animation:nhMenuOpen .23s cubic-bezier(.22,.8,.25,1)}@keyframes nhMenuOpen{from{transform:translateX(100%)}to{transform:translateX(0)}}}\nbody.nh-mobile-app[data-nh-mobile-screen=\"diary\"] .nh-diary-grid{display:none!important}\nbody.nh-mobile-app:is([data-nh-mobile-screen=\"romantic\"],[data-nh-mobile-screen=\"night\"]) #nh-clean-dashboard :is(.nh-clean-feature,.nh-clean-timeline,.nh-clean-textbtn){display:none!important}\nbody.nh-mobile-app[data-nh-mobile-screen=\"romantic\"] #nh-design-hero:not([hidden]){min-height:clamp(300px,49dvh,440px);aspect-ratio:auto}\nbody.nh-mobile-app[data-nh-mobile-screen=\"romantic\"] #nh-clean-since{display:block!important}\nbody.nh-mobile-app[data-nh-mobile-screen=\"romantic\"] #nh-clean-dashboard .nh-clean-time{margin:-24px 8px 12px!important}\nbody.nh-mobile-app[data-nh-mobile-screen=\"night\"] #nh-clean-dashboard:not([hidden]){min-height:calc(100dvh - 84px)!important;justify-content:space-between;gap:12px!important;padding-bottom:14px!important}\nbody.nh-mobile-app[data-nh-mobile-screen=\"night\"] #nh-design-hero:not([hidden]){height:clamp(190px,32dvh,340px)}\nbody.nh-mobile-app[data-nh-mobile-screen=\"night\"] #nh-clean-dashboard .nh-clean-time{margin:0 4px 0!important}\nbody.nh-mobile-app[data-nh-mobile-screen=\"timeline\"] #nh-clean-dashboard .nh-clean-time{display:none!important}\nbody.nh-mobile-app[data-nh-mobile-screen=\"timeline\"] #nh-clean-dashboard .nh-clean-feature{display:block!important;order:0;margin:0;min-height:200px}\nbody.nh-mobile-app[data-nh-mobile-screen=\"timeline\"] #nh-clean-dashboard .nh-clean-timeline{display:block!important;order:1}\nbody[data-interface=\"vidro\"].nh-mobile-app #nh-atalhos-inicio{display:none!important}\nbody[data-interface=\"vidro\"].nh-mobile-solo[data-nh-mobile-screen=\"solo-home\"] #aba-inicio :is(#mascote-juntos,#nh-cassinos-inicio,#nh-love-tree,#nosso-cineminha){display:none!important}\nbody[data-interface=\"vidro\"].nh-mobile-solo:is([data-nh-mobile-screen=\"pet\"],[data-nh-mobile-screen=\"solo-casino\"]) #aba-inicio .nh-contador-card{display:none!important}\nbody[data-interface=\"vidro\"].nh-mobile-solo[data-nh-mobile-screen=\"pet\"] #aba-inicio :is(#nh-cassinos-inicio,#nh-love-tree,#nosso-cineminha){display:none!important}\nbody[data-interface=\"vidro\"].nh-mobile-solo[data-nh-mobile-screen=\"solo-casino\"] #aba-inicio :is(#mascote-juntos,#nh-love-tree,#nosso-cineminha){display:none!important}\nbody[data-interface=\"vidro\"].nh-mobile-solo[data-nh-mobile-screen=\"solo-casino\"]>header.nh-hero-referencia{display:none!important}\n\n/* Remove the obsolete pink bedroom banner (both day/night artwork) on the phone.\n   The desktop banner and the new approved home art remain unchanged. */\nbody[data-interface=\"vidro\"].nh-mobile-view:not(.nh-mobile-app)>header.nh-hero-referencia,\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app:is(.nh-mobile-couple,.nh-mobile-solo)[data-aba][data-nh-mobile-screen]>header.nh-hero-referencia {\n  display:none!important;\n  background-image:none!important;\n}\nbody[data-interface=\"vidro\"].nh-mobile-view>header.nh-hero-referencia :is(.nh-scene-photo,.nh-theme-film,.nh-theme-reverse){display:none!important}\n/* The same preference now controls only the new mobile illustration, never the old header. */\nbody[data-interface=\"vidro\"].nh-mobile-app.nh-mobile-scene-off[data-nh-mobile-screen=\"romantic\"] #nh-design-hero:not([hidden]){\n  background:none!important;min-height:210px!important;\n}\nbody[data-interface=\"vidro\"].nh-mobile-app.nh-mobile-scene-off[data-nh-mobile-screen=\"night\"]::before{background:#240a26!important}\n/* Comfortable, native-sized typography and touch targets — no transform/zoom. */\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app{\n  --mob-top-height:72px!important;font-size:19px!important;line-height:1.48;\n}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app #nh-mobile-top:not([hidden]){\n  min-height:72px!important;padding-block:9px!important;\n}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app #nh-mobile-top .nh-mob-brand{\n  font-size:clamp(24px,6.5vw,31px)!important;gap:10px;line-height:1.12!important;\n}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app #nh-mobile-top .nh-mob-brand svg{width:29px;height:29px}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app #nh-mobile-top .nh-mob-icon-btn{\n  width:54px!important;height:54px!important;min-height:54px!important;\n}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app #nh-mobile-top .nh-mob-icon-btn svg{width:31px!important;height:31px!important}\nbody.nh-mobile-view.nh-mobile-app #nh-mobile-sheet[open]{width:min(90vw,400px)!important}\nbody.nh-mobile-view.nh-mobile-app #nh-mobile-sheet .nh-mob-sheet-heading h2{font-size:30px!important}\nbody.nh-mobile-view.nh-mobile-app #nh-mobile-sheet .nh-mob-sheet-heading button{width:50px;height:50px}\nbody.nh-mobile-view.nh-mobile-app #nh-mobile-sheet .nh-menu-group-label{font-size:14px!important;padding-block:15px 8px}\nbody.nh-mobile-view.nh-mobile-app #nh-mobile-sheet .nh-mob-sheet-btn{\n  min-height:61px!important;font-size:18px!important;gap:14px!important;padding:13px 11px!important;\n}\nbody.nh-mobile-view.nh-mobile-app #nh-mobile-sheet .nh-mob-sheet-btn svg{width:27px!important;height:27px!important}\nbody.nh-mobile-view.nh-mobile-app #nh-mobile-sheet .nh-mob-sheet-btn::after{font-size:25px}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app #conteudo-privado{\n  font-size:19px!important;line-height:1.5!important;\n}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app #historia-painel>.aba-painel>section h2{\n  font-size:29px!important;line-height:1.18!important;overflow-wrap:anywhere;\n}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app #historia-painel>.aba-painel>section :is(p,label,.muted,.subtitulo){\n  font-size:18px!important;line-height:1.48!important;\n}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app #historia-painel>.aba-painel>section .mensagem{font-size:20px!important}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app #conteudo-privado :is(.primary,.secondary,.actions>button){\n  min-height:58px!important;font-size:18px!important;padding:13px 16px!important;line-height:1.25!important;white-space:normal;\n}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app #conteudo-privado :is(input:not([type=\"range\"]):not([type=\"checkbox\"]):not([type=\"radio\"]):not([type=\"file\"]):not([type=\"hidden\"]),select,textarea){\n  font-size:19px!important;max-width:100%;min-width:0;\n}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app #conteudo-privado :is(input:not([type=\"range\"]):not([type=\"checkbox\"]):not([type=\"radio\"]):not([type=\"file\"]):not([type=\"hidden\"]),select){min-height:54px}\nbody.nh-mobile-view.nh-mobile-app #nh-design-hero h1{font-size:clamp(34px,9.4vw,53px)!important}\nbody.nh-mobile-view.nh-mobile-app #nh-design-hero p{font-size:clamp(16px,4.6vw,21px)!important}\nbody.nh-mobile-view.nh-mobile-app #nh-clean-dashboard .nh-clean-time{padding:18px 15px!important}\nbody.nh-mobile-view.nh-mobile-app #nh-clean-dashboard .nh-clean-time h2{font-size:18px!important}\nbody.nh-mobile-view.nh-mobile-app #nh-clean-duration{font-size:clamp(25px,7vw,32px)!important;line-height:1.16!important;overflow-wrap:anywhere}\nbody.nh-mobile-view.nh-mobile-app #nh-clean-since{font-size:16px!important;line-height:1.35!important}\nbody.nh-mobile-view.nh-mobile-app #nh-clean-dashboard .nh-clean-timeline-head h2{font-size:27px!important}\nbody.nh-mobile-view.nh-mobile-app #nh-clean-dashboard .nh-clean-memory strong{font-size:21px!important}\nbody.nh-mobile-view.nh-mobile-app #nh-clean-dashboard .nh-clean-memory :is(span,small){font-size:16px!important}\nbody.nh-mobile-view.nh-mobile-app[data-nh-mobile-screen=\"diary\"] .nh-diary-heading p{font-size:21px!important}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app #adicionar-foto{min-height:64px!important;font-size:19px!important}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app #galeria .botao-excluir{font-size:15px!important;min-height:48px}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app #nh-work-chat #chat-mensagens,\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app #chat-texto-enviar{font-size:19px!important}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app #chat-rodape button{min-height:49px}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app[data-nh-mobile-screen=\"pet\"] #poupy-web>.pou-top h2 .pou-name{font-size:17px!important}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app[data-nh-mobile-screen=\"pet\"] #poupy-web>.pou-top button{font-size:13px!important;min-height:36px!important}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app[data-nh-mobile-screen=\"pet\"] #poupy-web>.pou-stats>div{font-size:clamp(12px,3.6vw,15px)!important;overflow-wrap:anywhere}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app[data-nh-mobile-screen=\"pet\"] #poupy-web>.pou-stats b{font-size:14px!important}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app[data-nh-mobile-screen=\"pet\"] #poupy-web>.pou-controls button{font-size:16px!important;min-height:50px!important}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app[data-nh-mobile-screen=\"pet\"] #poupy-web>.pou-controls :is([data-pou-action=\"food-menu\"],[data-pou-action=\"bath\"],[data-pou-action=\"sleep\"],[data-pou-action=\"play\"]){\n  font-size:clamp(22px,6vw,29px)!important;min-height:clamp(76px,21vw,100px)!important;gap:7px;\n}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app[data-nh-mobile-screen=\"pet\"] #poupy-web>.pou-controls :is([data-pou-action=\"food-menu\"],[data-pou-action=\"bath\"],[data-pou-action=\"sleep\"],[data-pou-action=\"play\"])::before{font-size:clamp(31px,8.8vw,43px)}\nbody[data-interface=\"vidro\"].nh-mobile-view.nh-mobile-app #poupy-web>.pou-message{font-size:18px!important}\nbody[data-interface=\"vidro\"].nh-mobile-view #login-painel{font-size:19px!important}\nbody[data-interface=\"vidro\"].nh-mobile-view #login-painel h2{font-size:31px!important;line-height:1.18}\nbody[data-interface=\"vidro\"].nh-mobile-view #login-google{font-size:19px!important;min-height:64px!important}\n@media(max-width:360px){\n  body.nh-mobile-view.nh-mobile-app #nh-mobile-sheet .nh-mob-sheet-btn{font-size:17px!important;gap:11px!important}\n  body.nh-mobile-view.nh-mobile-app #nh-mobile-top .nh-mob-brand{font-size:23px!important}\n  body.nh-mobile-view.nh-mobile-app #nh-clean-dashboard .nh-clean-time{padding:15px 10px!important}\n  body.nh-mobile-view.nh-mobile-app #nh-clean-duration{font-size:24px!important}\n}\n";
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
    menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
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
  let activeMode='', lastTab='', lastFocus=null, sceneHidden=false, frame=0, timelineOpen=false, soloCasino=false;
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
    const style=document.createElement('style');style.id='nh-mobile-drawer-styles';style.textContent=drawerCSS;document.body.append(style);
    top=document.createElement('div');top.id='nh-mobile-top';top.hidden=true;
    top.innerHTML='<button type="button" class="nh-mob-brand" data-mobile-action="inicio" aria-label="Ir para o início">'+icon('heart')+'<span id="nh-mobile-page-title">Nossa História</span></button><div class="nh-mob-top-actions"><button type="button" class="nh-mob-icon-btn nh-design-more" data-mobile-action="mais" aria-label="Abrir menu de navegação" aria-haspopup="dialog" aria-controls="nh-mobile-sheet" aria-expanded="false">'+icon('menu')+'</button></div>';
    body.prepend(top);
    dock=document.createElement('nav');dock.id='nh-mobile-dock';dock.hidden=true;dock.setAttribute('aria-label','Navegação do celular');
    body.append(dock);
    tiles=document.createElement('div');tiles.id='nh-mobile-tiles';tiles.className='nh-mobile-only';tiles.hidden=true;
    // The old shortcut grid is retired; existing actions live in the drawer.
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
    const petTop=by('poupy-web')?.querySelector('.pou-top');
    if(petTop&&!petTop.querySelector('.nh-pet-title-board')){const nameBoard=document.createElement('div');nameBoard.className='nh-pet-title-board';nameBoard.setAttribute('aria-hidden','true');nameBoard.textContent='♥ Nosso Pet ♥';petTop.prepend(nameBoard)}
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
  const pageNames={inicio:'Nossa História',galeria:'Galeria',memorias:'Linha do tempo',chat:'Chat',pet:'Nosso pet',arvore:'Árvore do amor',mensagem:'Cartas',musica:'Playlist',jogos:'Jogos',cinema:'Cineminha',datas:'Datas especiais','editar-data':'Data do casal',conexao:'Conexão',cassinos:'Cassinos'};
  function currentPage(){
    const tab=body.dataset.aba||'inicio',ws=body.dataset.nhWorkspace||'inicio';
    if(activeMode==='solo')return tab==='inicio'?(soloPet?'pet':soloCasino?'cassinos':'inicio'):tab;
    if(tab!=='inicio')return tab;
    if(ws==='inicio'&&timelineOpen)return 'memorias';
    return ws==='data'?'editar-data':ws==='externo'?'inicio':ws;
  }
  function openSheet(){
    if(!activeMode||sheet.open)return;
    const isCouple=activeMode==='casal';
    const groups=isCouple?[
      ['Nosso relacionamento',[['inicio','home','Início'],['chat','chat','Chat'],['mensagem','letter','Cartas'],['planner','calendar','Planejamento'],['datas','calendar','Datas especiais']]],
      ['Memórias',[['memorias','heart','Linha do tempo'],['galeria','gallery','Galeria de fotos'],['arvore','tree','Árvore do amor']]],
      ['Diversão',[['pet','pet','Nosso pet'],['jogos','games','Jogos'],['cinema','cinema','Cineminha'],['musica','music','Playlist']]],
      ['Conta e conexão',[['editar-data','calendar','Data do casal'],['conexao','link','Conexão']]]
    ]:[['Meu espaço',[['inicio','home','Início'],['pet','pet','Meu pet'],['jogos','games','Jogos'],['cassinos','games','Cassinos'],['musica','music','Playlist'],...(!by('aba-btn-mensagem').hidden?[['mensagem','letter','Mensagens']]:[])]]];
    const prefs=[['notificacoes','bell','Notificações'],['perfil','settings','Configurações'],['tema',body.classList.contains('tema-escuro')?'sun':'moon','Alternar tema'],['modo','mode','Alterar modo']];
    const rows=items=>items.map(([key,glyph,label])=>button(key,glyph,label,'nh-mob-sheet-btn')).join('');
    sheet.innerHTML='<div class="nh-mobile-sheet-inner"><div class="nh-mob-sheet-heading"><div><h2 id="nh-mobile-sheet-title">Menu</h2></div><button class="nh-mob-icon-btn" type="button" data-mobile-action="fechar" aria-label="Fechar menu">'+icon('close')+'</button></div><nav aria-label="Páginas do site">'+groups.map(([label,items])=>'<div class="nh-menu-group-label">'+label+'</div><div class="nh-mob-sheet-grid">'+rows(items)+'</div>').join('')+'</nav><div class="nh-menu-group-label">Preferências</div><div class="nh-mob-sheet-grid">'+rows(prefs)+'</div></div>';
    const selected=currentPage();sheet.querySelectorAll('nav [data-mobile-action]').forEach(b=>{if(b.dataset.mobileAction===selected)b.setAttribute('aria-current','page')});
    lastFocus=document.activeElement;
    sheet.showModal();top.querySelector('[data-mobile-action="mais"]').setAttribute('aria-expanded','true');
  }
  let restoring=false;
  window.addEventListener('popstate',e=>{if(!activeMode||!e.state?.nhPage)return;if(sheet?.open)sheet.close();restoring=true;try{const page=e.state.nhPage;if(activeMode==='casal'){timelineOpen=page==='memorias';nativeGo(timelineOpen?'inicio':page);queue();requestAnimationFrame(()=>window.scrollTo({top:e.state.nhScroll||0,behavior:'auto'}))}}finally{restoring=false}});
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
    if(key==='planner'){window.nhQuality?.openPlanner();return}
    if(key==='perfil'){by('botao-configuracoes')?.click();return}
    if(key==='tema'){by('botao-tema')?.click();queue();return}
    if(key==='musica'){if(by('janela-musicas').hidden)by('botao-musica')?.click();return}
    if(key==='modo'){
      body.classList.add('nh-mobile-mode-open');by('modo-seletor').hidden=false;
      requestAnimationFrame(()=>by('modo-seletor').scrollIntoView({block:'start',behavior:'auto'}));return;
    }
    if(key==='cenario'&&isCouple){timelineOpen=false;sceneHidden=!sceneHidden;body.classList.toggle('nh-mobile-scene-off',sceneHidden);nativeGo('inicio');queue();return}
    if(isCouple){
      if(['inicio','memorias','galeria','mensagem','chat','pet','arvore','jogos','cinema','editar-data','conexao'].includes(key)&&key!==currentPage()&&!restoring){history.replaceState({...history.state,nhPage:currentPage(),nhScroll:window.scrollY},'');history.pushState({nhPage:key,nhScroll:0},'')}
      if(key==='datas'){nativeGo(key);return}
      timelineOpen=key==='memorias';nativeGo(timelineOpen?'inicio':key);queue();return;
    }
    // The individual space keeps the original actions and restrictions.
    soloPet=key==='pet';soloCasino=key==='cassinos';
    if(soloPet||soloCasino){by('aba-btn-inicio').click();window.scrollTo({top:0,behavior:'auto'})}
    else if(['inicio','jogos','mensagem'].includes(key)){by('aba-btn-'+key)?.click();window.scrollTo({top:0,behavior:'auto'})}
    queue();
  }
  function queue(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;sync()})}
  function sync(){
    const onPhone=mobileRequested();
    body.classList.toggle('nh-mobile-view',onPhone);
    if(!onPhone&&!mounted)return;
    if(onPhone)build();
    if(!mounted)return;
    const mode=onPhone?(couple()?'casal':solo()?'solo':''):'';
    const enteringMobile=!!mode&&mode!==activeMode;
    if(mode!==activeMode){
      if(sheet.open)sheet.close();
      rubberReset();
      activeMode=mode;soloPet=false;soloCasino=false;timelineOpen=false;lastTab='';body.classList.remove('nh-mobile-mode-open');
      dockSignature='';
    }
    body.classList.toggle('nh-mobile-app',!!mode);
    body.classList.toggle('nh-mobile-couple',mode==='casal');
    body.classList.toggle('nh-mobile-solo',mode==='solo');
    body.classList.toggle('nh-mobile-scene-off',!!mode&&sceneHidden);
    top.hidden=!mode;dock.hidden=true;tiles.hidden=true;
    if(!mode){body.classList.remove('nh-mobile-keyboard');body.style.removeProperty('--nh-mobile-vh');delete body.dataset.nhMobileScreen;const hero=by('nh-design-hero');if(hero)hero.hidden=true;if(diaryCover)diaryCover.hidden=true;return}
    if(enteringMobile){
      history.replaceState({...history.state,nhPage:'inicio',nhScroll:0},'');
      if(mode==='casal')nativeGo('inicio');else by('aba-btn-inicio')?.click();
    }
    const tab=body.dataset.aba||'inicio';const ws=body.dataset.nhWorkspace||'inicio';
    if(mode==='solo'&&tab!==lastTab&&tab!=='inicio'){soloPet=false;soloCasino=false;}
    if(mode==='casal'&&(tab!=='inicio'||ws!=='inicio'))timelineOpen=false;
    lastTab=tab;
    const dark=body.classList.contains('tema-escuro');
    const screen=mode==='casal'?(tab==='galeria'?'diary':tab==='inicio'&&ws==='pet'?'pet':tab==='inicio'&&ws==='inicio'?(timelineOpen?'timeline':dark?'night':'romantic'):'other'):(tab==='inicio'?(soloPet?'pet':soloCasino?'solo-casino':'solo-home'):'other');
    if(body.dataset.nhMobileScreen!==screen)body.dataset.nhMobileScreen=screen;
    const hero=by('nh-design-hero');if(hero)hero.hidden=!['romantic','night'].includes(screen);
    if(diaryCover)diaryCover.hidden=screen!=='diary';
    const title=by('nh-mobile-page-title'),page=currentPage(),label=activeMode==='solo'&&page==='pet'?'Meu pet':pageNames[page]||'Nossa História';
    if(title.textContent!==label)title.textContent=label;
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



