/* Mobile polish: one full-screen chat over the existing app, safer navigation,
   and lightweight transitions. No new data, channels or authentication. */
(()=>{
'use strict';
const root=document.documentElement,body=document.body,by=id=>document.getElementById(id);
const chat=by('janela-chat'),launcher=by('abrir-chat'),close=by('chat-fechar');
if(!chat||!launcher||!close)return;
const mq=matchMedia('(max-width:600px)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const active=()=>root.classList.contains('nh-phone-device')||mq.matches;
const context=()=>window.nhQuality?.context()||{};
const storyKey=()=>{const c=context();return c.storyId&&c.userId&&by('login-painel')?.hidden&&!by('historia-painel')?.hidden?c.userId+'|'+c.storyId:''};
const originalClose=close.onclick;
let frame=0,oldPhone=null,oldScope='',open=false,closing=false,closeTimer=0,priorFocus=null,lastView='',animation=null;
const inactive=new Map();
function setClass(node,name,yes){if(node.classList.contains(name)!==yes)node.classList.toggle(name,yes)}
function setInert(yes){
 if(yes){for(const node of [by('nh-clean-nav'),by('conteudo-privado'),document.querySelector('body>header.nh-hero-referencia')])if(node&&!inactive.has(node)&&!node.contains(chat)){inactive.set(node,node.inert);node.inert=true}}
 else{for(const [node,value] of inactive)node.inert=value;inactive.clear()}
}
function visibleSize(){
 const scale=root.classList.contains('nh-phone-wide')?Number(root.style.getPropertyValue('--nh-phone-scale'))||1:1;
 const vv=window.visualViewport;
 root.style.setProperty('--nh-chat-height',Math.max(180,Math.floor((vv?.height||innerHeight)/scale))+'px');
 root.style.setProperty('--nh-chat-top',Math.max(0,(vv?.offsetTop||0)/scale)+'px');
}
/* The sticky navigation's actual height changes with zoom, labels and viewport.
   Give native focus/scroll targets room instead of letting them disappear behind it. */
const mainNav=by('nh-clean-nav');
function updateNavInset(){const height=active()&&mainNav&&!mainNav.hidden?Math.ceil(mainNav.offsetHeight):0;root.style.setProperty('--nh-sticky-nav-height',height+'px')}
if(mainNav&&'ResizeObserver' in window)new ResizeObserver(updateNavInset).observe(mainNav);
const groups=[];
function wrap(id,selector,label){
 const node=selector?document.querySelector(selector):by(id);if(!node)return;
 const anchor=document.createComment('original '+label),details=document.createElement('details'),summary=document.createElement('summary');
 node.before(anchor);details.className='nh-mobile-chat-fold';summary.textContent=label;details.append(summary);groups.push({node,anchor,details});
}
wrap('chat-config',null,'Perfil no chat');
wrap(null,'#janela-chat .nh-chat-tools','Buscar e opções');
function groupMode(phone){
 for(const g of groups){
  if(phone&&!g.details.isConnected){g.anchor.after(g.details);g.details.append(g.node);g.details.open=false}
  else if(!phone&&g.details.isConnected){g.anchor.after(g.node);g.details.remove()}
 }
}
function hideNow(){
 clearTimeout(closeTimer);closing=false;chat.classList.remove('nh-chat-closing');
 if(!chat.hidden){if(originalClose)originalClose.call(close);else chat.hidden=true}
}
function setOpen(value){
 if(value===open)return;open=value;setClass(root,'nh-chat-open',value);
 if(value){
  priorFocus=document.activeElement;setInert(true);chat.setAttribute('aria-modal','true');
  for(const g of groups)g.details.open=false;
  requestAnimationFrame(()=>{close.focus({preventScroll:true});const area=by('chat-mensagens');if(area)area.scrollTop=area.scrollHeight});
 }else{
  setInert(false);chat.removeAttribute('aria-modal');
  if(priorFocus?.isConnected&&priorFocus.getClientRects().length)priorFocus.focus({preventScroll:true});
  else if(!launcher.hidden&&launcher.getClientRects().length)launcher.focus({preventScroll:true});
  priorFocus=null;
 }
}
function openChat(){
 const c=context();if(!active()||!storyKey()||c.modo!=='casal')return false;
 if(chat.hidden)launcher.click();queue();return true;
}
close.onclick=function(ev){
 if(!active()||chat.hidden){if(originalClose)return originalClose.call(close,ev);chat.hidden=true;return}
 if(closing)return;closing=true;chat.classList.add('nh-chat-closing');
 const finish=()=>{hideNow();sync()};
 if(reduced.matches)finish();else closeTimer=setTimeout(finish,170);
};
function scrollActive(container,selected){
 if(!container||!selected||!container.getClientRects().length)return;
 const a=container.getBoundingClientRect(),b=selected.getBoundingClientRect();
 if(b.left<a.left+4||b.right>a.right-4){
  const scale=root.classList.contains('nh-phone-wide')?Number(root.style.getPropertyValue('--nh-phone-scale'))||1:1;
  const offset=(b.left-a.left)/scale+container.scrollLeft-(container.clientWidth-selected.offsetWidth)/2;
  container.scrollTo({left:Math.max(0,offset),behavior:reduced.matches?'auto':'smooth'});
 }
}
function viewAnimation(phone,key){
 const tab=body.dataset.aba||'inicio',ws=body.dataset.nhWorkspace||'',next=key+'|'+tab+'|'+ws;
 if(next===lastView)return;lastView=next;
 if(!phone||!key)return;
 const target=tab==='inicio'?by(({inicio:'nh-clean-dashboard',arvore:'nh-love-tree',pet:'mascote-juntos',cinema:'nosso-cineminha',data:'contador'})[ws]||'aba-inicio'):by('aba-'+tab);
 if(animation)animation.classList.remove('nh-mobile-view-enter');
 if(target&&!target.hidden&&!reduced.matches){animation=target;target.classList.remove('nh-mobile-view-enter');requestAnimationFrame(()=>target.classList.add('nh-mobile-view-enter'));target.addEventListener('animationend',()=>target.classList.remove('nh-mobile-view-enter'),{once:true})}
 const nav=by('nh-clean-nav')?.querySelector('nav'),tabs=by('nh-work-tabs');
 requestAnimationFrame(()=>{scrollActive(nav,nav?.querySelector('[aria-current="true"]'));scrollActive(tabs,tabs?.querySelector('[aria-selected="true"]'))});
}
function sync(){
 frame=0;const phone=active(),key=storyKey();
 if(phone!==oldPhone){if(oldPhone===true&&!phone)hideNow();oldPhone=phone;setClass(root,'nh-mobile-ux',phone);groupMode(phone);window.dispatchEvent(new Event('nh-mobile-ux-change'))}
 if(phone)visibleSize();updateNavInset();
 if(oldScope&&oldScope!==key){hideNow();setClass(body,'nh-mobile-mode-open',false)}
 oldScope=key;
 if(phone&&!key&&!chat.hidden)hideNow();
 setOpen(phone&&!!key&&!chat.hidden);
 viewAnimation(phone,key);
}
function queue(){if(!frame)frame=requestAnimationFrame(sync)}
new MutationObserver(queue).observe(root,{attributes:true,attributeFilter:['class']});
new MutationObserver(queue).observe(body,{attributes:true,attributeFilter:['class','data-aba','data-nh-workspace']});
new MutationObserver(queue).observe(chat,{attributes:true,attributeFilter:['hidden']});
for(const id of ['login-painel','historia-painel']){const n=by(id);if(n)new MutationObserver(queue).observe(n,{attributes:true,attributeFilter:['hidden']})}
const status=by('modo-status');if(status)new MutationObserver(()=>{if(/Modo (Casal|Solo) ativo/.test(status.textContent||''))setClass(body,'nh-mobile-mode-open',false)}).observe(status,{childList:true,subtree:true,characterData:true});
window.addEventListener('nh-context',queue);window.addEventListener('nh-sessao',()=>{hideNow();queue()});
window.addEventListener('resize',queue,{passive:true});window.visualViewport?.addEventListener('resize',queue,{passive:true});window.visualViewport?.addEventListener('scroll',queue,{passive:true});
mq.addEventListener('change',queue);
document.addEventListener('keydown',e=>{
 if(!open||document.querySelector('dialog[open]'))return;
 if(e.key==='Escape'){e.preventDefault();return}
 if(e.key!=='Tab')return;
 const focusable=[...chat.querySelectorAll('button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),summary,[tabindex="0"]')].filter(x=>!x.hidden&&x.getClientRects().length);
 if(!focusable.length)return;if(e.shiftKey&&document.activeElement===focusable[0]){e.preventDefault();focusable.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===focusable.at(-1)){e.preventDefault();focusable[0].focus()}
});
window.nhMobileUX={active,openChat};sync();
})();