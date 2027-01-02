(()=>{
'use strict';
const by=id=>document.getElementById(id),body=document.body,dock=by('nh-dock'),more=by('nh-clean-more'),group=by('circulos');
// visualViewport is in layout pixels. Fixed dialogs inherit the site's
// CSS zoom in Android desktop mode, including when rendered in the top layer.
const sheet=by('cc-sheet'),root=document.documentElement;
let fitFrame=0;
function fitChat(){
 fitFrame=0;
 if(!group.open&&!sheet.open)return;
 const v=window.visualViewport;
 const zoom=body.currentCSSZoom||parseFloat(getComputedStyle(body).zoom)||1;
 const width=(v?.width||innerWidth)/zoom,height=(v?.height||innerHeight)/zoom;
 const fit=width<=600||root.classList.contains('nh-phone-device');
 for(const dialog of [group,sheet]){
  dialog.toggleAttribute('data-fit',fit);
  if(!fit)continue;
  for(const [key,value] of Object.entries({width,height,top:(v?.offsetTop||0)/zoom,left:(v?.offsetLeft||0)/zoom})){
   dialog.style.setProperty('--cc-'+key,value+'px')
  }
 }
}
function queueFit(){
 if(!fitFrame&&(group.open||sheet.open))fitFrame=requestAnimationFrame(fitChat)
}
const onOpen=new MutationObserver(fitChat);
for(const dialog of [group,sheet])onOpen.observe(dialog,{attributes:true,attributeFilter:['open']});
new MutationObserver(queueFit).observe(root,{attributes:true,attributeFilter:['class','style']});
window.addEventListener('resize',queueFit);
window.visualViewport?.addEventListener('resize',queueFit);
window.visualViewport?.addEventListener('scroll',queueFit);
let previous=scrollY,frame=0;
window.addEventListener('scroll',()=>{
 if(frame)return;
 frame=requestAnimationFrame(()=>{
  frame=0;if(!document.documentElement.classList.contains('nh-mobile-ux'))return;
  if(scrollY<60||scrollY<previous-8)body.classList.remove('nh-scroll-away');
  else if(scrollY>previous+8&&scrollY>120)body.classList.add('nh-scroll-away');
  if(Math.abs(scrollY-previous)>8)previous=scrollY;
 });
},{passive:true});
const quick=document.createElement('button');
quick.type='button';quick.id='nh-dock-more';quick.textContent='Mais';quick.setAttribute('aria-label','Expandir menu');
quick.onclick=()=>{more.open=true;more.querySelector('summary').focus({preventScroll:true})};
dock.append(quick);
const search=document.createElement('button');search.type='button';search.textContent='Buscar';search.id='nh-dock-search';
search.onclick=()=>window.nhUX.search();dock.append(search);
let press=0,held=false;
dock.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return;held=false;
 press=setTimeout(()=>{held=true;quick.click()},550);
});
for(const event of ['pointerup','pointercancel','pointerleave','pointermove'])dock.addEventListener(event,()=>clearTimeout(press));
dock.addEventListener('click',e=>{if(held&&e.isTrusted){held=false;e.preventDefault();e.stopImmediatePropagation()}},true);
let start;
group.addEventListener('touchstart',e=>{
 start=e.touches.length===1&&!e.target.closest('#im-info,.cc-bubble,canvas,input,button,select,textarea,video,audio,a,nav,.cc-map,.cc-videos')?e.touches[0]:null;
},{passive:true});
group.addEventListener('touchend',e=>{
 if(!start||e.touches.length)return;
 const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
 const edge=start.clientX<36;start=null;
 if(Math.abs(dx)<75||Math.abs(dx)<2*Math.abs(dy))return;
 const tabs=[...group.querySelectorAll('.cc-nav button')],i=tabs.findIndex(t=>t.getAttribute('aria-current')==='page');
 if(i<0)return;
 if(dx>0&&edge){if(!group.querySelector('.cc-live video'))group.querySelector('button').click();return}
 if(group.dataset.view==='chat'||group.querySelector('textarea')?.value||group.querySelector('canvas')||tabs[i].textContent==='Ajustes')return;
 tabs[i+(dx<0?1:-1)]?.click();
},{passive:true});
})();
