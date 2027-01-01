/* One site-wide day/night switch, reusing the existing theme and preference pipeline.
   On the compact pet page both launchers float over the scenery, not the controls. */
(()=>{
'use strict';
const html=document.documentElement,body=document.body,original=document.getElementById('botao-tema');
if(!original||document.getElementById('nh-floating-theme-switch'))return;
const toggle=document.createElement('button');
toggle.id='nh-floating-theme-switch';toggle.type='button';toggle.setAttribute('role','switch');toggle.setAttribute('aria-label','Modo escuro');
toggle.innerHTML='<span class="nh-theme-switch-track" aria-hidden="true"><span class="nh-switch-day"><i class="nh-switch-sun"></i><i class="nh-switch-mountains"></i><i class="nh-switch-foreground"></i></span><span class="nh-switch-night"><i class="nh-switch-stars"></i><i class="nh-switch-moon"></i><i class="nh-switch-mountains"></i><i class="nh-switch-foreground"></i></span><span class="nh-switch-thumb"></span></span>';
body.append(toggle);
let frame=0,observedStage=null;
const resize=typeof ResizeObserver==='function'?new ResizeObserver(queue):null;
function sync(){
 frame=0;
 const dark=body.classList.contains('tema-escuro');
 toggle.setAttribute('aria-checked',String(dark));toggle.title=dark?'Ativar modo claro':'Ativar modo escuro';
 const stage=document.querySelector('#poupy-web.p4-compact .p4-stage');
 if(stage!==observedStage){if(observedStage)resize?.unobserve(observedStage);observedStage=stage;if(stage)resize?.observe(stage)}
 const scale=html.classList.contains('nh-phone-wide')?Number(html.style.getPropertyValue('--nh-phone-scale'))||1:1;
 const viewport=window.visualViewport,height=(viewport?.height||innerHeight)/scale,width=(viewport?.width||innerWidth)/scale;
 const nav=Number.parseFloat(getComputedStyle(html).getPropertyValue('--nh-sticky-nav-height'))||0;
 const rect=stage?.getBoundingClientRect(),top=rect?.top/scale,bottom=rect?.bottom/scale;
 const active=!!(stage&&body.dataset.nhWorkspace==='pet'&&stage.getClientRects().length&&rect.width>0&&bottom>nav+105&&top<height-92);
 if(body.classList.contains('nh-pet-floats')!==active)body.classList.toggle('nh-pet-floats',active);
 if(active){
  const sceneLeft=Math.max(6,rect.left/scale+8),sceneRight=Math.max(6,width-rect.right/scale+8);
  const themeY=Math.max(nav+6,top+47);
  const chatY=Math.min(bottom-50,height-54);
  // Only use stage docking when each control fits inside the visible stage.
  body.style.setProperty('--nh-pet-float-left',sceneLeft+'px');
  body.style.setProperty('--nh-pet-float-right',sceneRight+'px');
  body.style.setProperty('--nh-pet-theme-top',Math.min(themeY,chatY-48)+'px');
  body.style.setProperty('--nh-pet-chat-top',Math.max(nav+6,chatY)+'px');
 }
}
function queue(){if(!frame)frame=requestAnimationFrame(sync)}
toggle.addEventListener('click',()=>{original.click();sync()});
new MutationObserver(queue).observe(body,{attributes:true,attributeFilter:['class','data-nh-workspace','data-aba']});
new MutationObserver(queue).observe(html,{attributes:true,attributeFilter:['class']});
window.addEventListener('resize',queue,{passive:true});
window.addEventListener('scroll',queue,{passive:true});
window.visualViewport?.addEventListener('resize',queue,{passive:true});
window.visualViewport?.addEventListener('scroll',queue,{passive:true});
window.addEventListener('nh-mobile-ux-change',queue);
window.addEventListener('nh-context',queue);
const pet=document.getElementById('poupy-web');if(pet)new MutationObserver(queue).observe(pet,{childList:true,attributes:true,attributeFilter:['class']});
sync();
})();
