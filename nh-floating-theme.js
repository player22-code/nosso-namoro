/* One site-wide day/night switch, reusing the existing theme and preferences.
   Both launchers are fixed to viewport corners in CSS; no tab-specific coordinates. */
(()=>{
'use strict';
const html=document.documentElement,body=document.body,original=document.getElementById('botao-tema');
if(!original||document.getElementById('nh-floating-theme-switch'))return;
const toggle=document.createElement('button');
toggle.id='nh-floating-theme-switch';toggle.type='button';toggle.setAttribute('role','switch');toggle.setAttribute('aria-label','Modo escuro');
toggle.innerHTML='<span class="nh-theme-switch-track" aria-hidden="true"><span class="nh-switch-day"><i class="nh-switch-sun"></i><i class="nh-switch-mountains"></i><i class="nh-switch-foreground"></i></span><span class="nh-switch-night"><i class="nh-switch-stars"></i><i class="nh-switch-moon"></i><i class="nh-switch-mountains"></i><i class="nh-switch-foreground"></i></span><span class="nh-switch-thumb"></span></span>';
body.append(toggle);
function sync(){
 const dark=body.classList.contains('tema-escuro');
 toggle.setAttribute('aria-checked',String(dark));toggle.title=dark?'Ativar modo claro':'Ativar modo escuro';
}
toggle.addEventListener('click',()=>{original.click();sync()});
new MutationObserver(sync).observe(body,{attributes:true,attributeFilter:['class']});
// Remove only touch/mouse focus decorations; keyboard users retain visible focus.
document.addEventListener('pointerdown',()=>html.classList.add('nh-pointer-input'),{capture:true,passive:true});
document.addEventListener('keydown',event=>{
 if(['Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','Enter',' '].includes(event.key))html.classList.remove('nh-pointer-input');
},{capture:true});
sync();
})();
