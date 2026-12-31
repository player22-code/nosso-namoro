/* Optical glass bevel, rendered into lightweight background textures.
   A single offscreen WebGL renderer serves all cards. No model, remote asset,
   animation loop, capture of page contents, or change to the site's layout. */
(()=>{
'use strict';
const SELECTORS=[
 '#login-painel','#modo-seletor','#secao-historias','#conteudo-configuracoes',
 '#mascote-premios-caixa','#janela-musicas','#janela-chat','#nh-clean-modal',
 '#modal-limite-fotos > div','#pou-age-dialog','#nh-tree-dialog','.nh-clean-card',
 '.nh-clean-memory','.nh-quality-dialog','.nh-ux-dialog','.nh-ux-plan-card','.nh-ux-invite-card',
 '.nh-plan-item','.nh-quality-plan-shortcut','.cartao-plano','.item-foto','.quiz-item',
 '.quiz-pergunta','.mascote-medidor','.pou-progress-panel','.pou-accessories-panel',
 '.nh-clean-extra button','.nh-clean-totals > div','#mascote-moedas','#memorias-legenda',
 '.aviso-moedas-jogo','#nh-atalhos-inicio button','#nh-clean-more .nh-clean-menu',
 '#nh-home-preview .nh-hp-card','.nh-ux-search-dialog .nh-ux-result','#conteudo-configuracoes section',
 '#conteudo-privado .item','#contador .tempo','.nh-memory-date-form',
 '#janela-musicas .faixa-musica:not(.ativa)','#historia-painel > .aba-painel > section',
 '#mascote-juntos #poupy-web.p4-live :is(.p4,.p4-world,.p4-wallet,.p4-need,.p4-row,.p4-dialog)',
 '#mascote-juntos #poupy-web.p4-live :is(.p4-actions,.p4-menu) > button:not(.p4-primary):not([aria-pressed=true])'
].join(',');
const FRAGMENT=`
precision mediump float;
uniform vec2 u_size;
uniform float u_radius;
uniform float u_bevel;
uniform float u_dark;
uniform float u_map;
uniform float u_scale;
float gauss(float x,float s){return exp(-0.5*(x/s)*(x/s));}
vec4 over(vec4 a,vec4 b){
 float alpha=b.a+a.a*(1.0-b.a);
 return vec4((b.rgb*b.a+a.rgb*a.a*(1.0-b.a))/max(alpha,0.001),alpha);
}
void main(){
 vec2 p=vec2(gl_FragCoord.x,u_size.y-gl_FragCoord.y)/u_scale;
 vec2 sz=u_size/u_scale;
 vec2 c=p-sz*0.5;
 float r=min(u_radius,min(sz.x,sz.y)*0.5-0.25);
 vec2 q=abs(c)-sz*0.5+r+0.7;
 float sdf=length(max(q,0.0))+min(max(q.x,q.y),0.0)-r;
 float d=max(-sdf,0.0);
 float bevel=min(u_bevel,min(sz.x,sz.y)*0.24);
 vec2 n=sign(c)*(max(q,0.0)+vec2(0.0001));
 if(max(q.x,q.y)<0.0) n=(q.x>q.y)?vec2(sign(c.x),0.0):vec2(0.0,sign(c.y));
 n=normalize(n);
 float edge=1.0-smoothstep(0.0,bevel,d);
 float coverage=1.0-smoothstep(-0.5,0.65,sdf);
 float slope=clamp(1.0-d/bevel,0.0,1.0);
 vec3 normal=vec3(n*slope,sqrt(max(0.0,1.0-slope*slope)));
 if(u_map>0.5){
  // Neutral at the center, displacement only across the rounded bevel.
  vec2 offset=n*edge*0.45*coverage;
  gl_FragColor=vec4(vec2(0.5)+offset,0.5,1.0);return;
 }
 vec2 uv=p/sz;
 float top=max(-n.y,0.0),bottom=max(n.y,0.0),left=max(-n.x,0.0),right=max(n.x,0.0);
 float key=max(dot(normal,normalize(vec3(-0.45,-0.75,0.48))),0.0);
 float fill=max(dot(normal,normalize(vec3(0.92,0.10,0.37))),0.0);
 float rim=gauss(d-0.9,0.92),wide=gauss(d-2.9,2.35);
 float lip=gauss(d-5.4,3.6),inner=gauss(d-bevel*0.72,bevel*0.30);
 float streak=top*gauss(uv.x-0.24,0.057);
 float lower=bottom*(0.58*gauss(uv.x-0.31,0.035)+0.82*gauss(uv.x-0.58,0.046));
 float side=right*gauss(uv.y-0.40,0.19)+left*0.36*gauss(uv.y-0.30,0.20);
 vec3 shade=mix(vec3(0.38,0.24,0.36),vec3(0.10,0.07,0.16),u_dark);
 vec3 ice=vec3(0.76,0.94,0.98);
 vec4 col=vec4(shade,(0.17*lip+0.11*inner+0.065*edge)*(0.85+0.15*u_dark));
 col=over(col,vec4(ice,(0.14+0.38*key+0.32*fill)*wide));
 col=over(col,vec4(vec3(0.95,0.98,1.0),(0.38+0.54*key+0.20*fill)*rim));
 col=over(col,vec4(ice,clamp((0.56*side+0.58*lower)*wide,0.0,0.8)));
 col=over(col,vec4(vec3(1.0),clamp(streak*(0.96*rim+0.64*gauss(d-2.2,4.3)),0.0,0.99)));
 col=over(col,vec4(vec3(0.84,0.99,1.0),clamp((side+lower)*0.65*rim,0.0,0.94)));
 gl_FragColor=vec4(col.rgb,col.a*coverage);
}`;
const VERTEX='attribute vec2 a_position;void main(){gl_Position=vec4(a_position,0.0,1.0);}';
const reduced=matchMedia('(prefers-reduced-transparency: reduce)');
const contrast=matchMedia('(forced-colors: active)');
if(reduced.matches||contrast.matches||!('ResizeObserver' in window)||!('IntersectionObserver' in window))return;
const canvas=document.createElement('canvas');
let gl,program,uniforms;
function init(){
 try{
  gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:true,powerPreference:'low-power'});
  if(!gl)return false;
  const shader=(type,source)=>{let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  program=gl.createProgram();
  const v=shader(gl.VERTEX_SHADER,VERTEX),f=shader(gl.FRAGMENT_SHADER,FRAGMENT);
  gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.deleteShader(v);gl.deleteShader(f);gl.useProgram(program);
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(program,'a_position');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  uniforms=Object.fromEntries(['size','radius','bevel','dark','map','scale'].map(k=>[k,gl.getUniformLocation(program,'u_'+k)]));
  return true;
 }catch(e){return false;}
}
if(!init()) return; // the CSS fallback is complete on devices without WebGL.
const supportRefraction=CSS.supports('backdrop-filter','url("#nh-glass-test") blur(1px)');
const svgNS='http://www.w3.org/2000/svg';
let defs,filterSerial=0;
const cache=new Map();
const registered=new Map();
const visible=new Set();
const queue=new Set();
let frame=0,scanTimer=0;
function draw(w,h,r,b,dark,map){
 const scale=Math.min(map?0.85:1.25,1024/w,1024/h);
 canvas.width=Math.max(2,Math.round(w*scale));canvas.height=Math.max(2,Math.round(h*scale));
 gl.viewport(0,0,canvas.width,canvas.height);
 gl.useProgram(program);
 gl.uniform2f(uniforms.size,canvas.width,canvas.height);
 gl.uniform1f(uniforms.radius,r);gl.uniform1f(uniforms.bevel,b);
 gl.uniform1f(uniforms.dark,dark?1:0);gl.uniform1f(uniforms.map,map?1:0);
 gl.uniform1f(uniforms.scale,scale);
 gl.drawArrays(gl.TRIANGLES,0,6);
 return canvas.toDataURL('image/png');
}
function opticalFilter(key,w,h,r,b,dark){
 if(!supportRefraction)return '';
 if(!defs){
  const svg=document.createElementNS(svgNS,'svg');
  svg.setAttribute('width','0');svg.setAttribute('height','0');svg.setAttribute('aria-hidden','true');
  svg.style.cssText='position:absolute;pointer-events:none;overflow:hidden';
  defs=document.createElementNS(svgNS,'defs');svg.append(defs);document.body.append(svg);
 }
 const id='nh-optical-glass-'+(++filterSerial);
 const f=document.createElementNS(svgNS,'filter');
 for(const [k,v] of Object.entries({id,x:'0%',y:'0%',width:'100%',height:'100%','color-interpolation-filters':'sRGB'}))f.setAttribute(k,v);
 const im=document.createElementNS(svgNS,'feImage');
 im.setAttribute('href',draw(w,h,r,b,dark,true));im.setAttribute('x','0');im.setAttribute('y','0');im.setAttribute('width',String(w));im.setAttribute('height',String(h));im.setAttribute('preserveAspectRatio','none');im.setAttribute('result','nhRefractionMap');
 const dis=document.createElementNS(svgNS,'feDisplacementMap');
 for(const [k,v] of Object.entries({in:'SourceGraphic',in2:'nhRefractionMap',scale:String(Math.min(17,b*1.3)),xChannelSelector:'R',yChannelSelector:'G'}))dis.setAttribute(k,v);
 f.append(im,dis);defs.append(f);
 return id;
}
function clear(el){
 const old=registered.get(el);
 if(old?.key){const entry=cache.get(old.key);if(entry)entry.users=Math.max(0,entry.users-1);}
 if(old)old.key='';
 el.style.removeProperty('--nh-glass-render');
 el.style.removeProperty('--nh-glass-edge');
 el.style.removeProperty('--nh-glass-refraction');
 el.removeAttribute('data-nh-glass-optical');
}
function trim(){
 // Bound resources even when scrolling through a large gallery.
 if(cache.size<=48)return;
 for(const [k,v] of cache){if(v.users===0){if(v.filter)document.getElementById(v.filter)?.remove();cache.delete(k);if(cache.size<=48)break;}}
}
function render(el){
 if(reduced.matches||contrast.matches||!el.isConnected||!visible.has(el)||gl.isContextLost())return;
 const cs=getComputedStyle(el);
 if(cs.display==='none'||cs.visibility==='hidden')return;
 const w=Math.round(el.offsetWidth/2)*2,h=Math.round(el.offsetHeight/2)*2;
 if(w<34||h<30)return;
 const rad=cs.borderTopLeftRadius;
 const r=Math.max(4,Math.min(rad.includes('%')?parseFloat(rad)*Math.min(w,h)/100:parseFloat(rad)||18,Math.min(w,h)/2));
 const b=Math.min(15,Math.max(6,Math.min(w,h)*0.13));
 const dark=document.body.classList.contains('tema-escuro')&&!el.closest('#poupy-web,#pou-age-dialog,#nh-tree-dialog,#modal-limite-fotos');
 const refract=supportRefraction&&el.matches('#nh-home-preview .nh-hp-card,.nh-clean-card:not(.nh-clean-timeline)')&&w*h<250000;
 const key=[w,h,Math.round(r),Math.round(b),+dark,+refract].join(':');
 const record=registered.get(el);
 if(!record||record.key===key)return;
 clear(el);
 let value=cache.get(key);
 if(!value){
  // Avoid unbounded GPU/data-URL memory for very large or numerous surfaces.
  trim();
  if(cache.size>=64)return;
  try{
   const texture=draw(w,h,r,b,dark,false);
   if(texture==='data:,')return;
   value={texture,filter:refract?opticalFilter(key,w,h,r,b,dark):'',users:0};cache.set(key,value);
  }catch(e){return;}
 }
 value.users++;record.key=key;
 el.style.setProperty('--nh-glass-render','url("'+value.texture+'")');
 el.style.setProperty('--nh-glass-edge','transparent');
 if(value.filter)el.style.setProperty('--nh-glass-refraction','url("#'+value.filter+'")');
 el.setAttribute('data-nh-glass-optical','1');
}
function pump(){
 frame=0;let count=0;
 for(const el of queue){queue.delete(el);render(el);if(++count>=2)break;}
 if(queue.size)frame=requestAnimationFrame(pump);
}
function schedule(el){if(!visible.has(el))return;queue.add(el);if(!frame)frame=requestAnimationFrame(pump);}
const io=new IntersectionObserver(entries=>{for(const e of entries){
 if(e.isIntersecting){visible.add(e.target);schedule(e.target);}
 else{visible.delete(e.target);queue.delete(e.target);clear(e.target);}
}},{rootMargin:'140px 0px'});
const ro=new ResizeObserver(entries=>{for(const e of entries)schedule(e.target);});
function scan(){
 scanTimer=0;
 for(const el of document.querySelectorAll(SELECTORS)){if(!registered.has(el)){registered.set(el,{key:''});io.observe(el);ro.observe(el);}}
 for(const el of registered.keys()){if(!el.isConnected){clear(el);visible.delete(el);queue.delete(el);io.unobserve(el);ro.unobserve(el);registered.delete(el);}}
 trim();
}
const observer=new MutationObserver(changes=>{
 let changed=false;
 for(const c of changes){if(c.type==='childList'&&[...c.addedNodes,...c.removedNodes].some(n=>n.nodeType===1&&!['svg','filter','feImage','feDisplacementMap','defs'].includes(n.localName))){changed=true;break;}}
 if(changed&&!scanTimer)scanTimer=setTimeout(scan,75);
});
observer.observe(document.body,{childList:true,subtree:true});
new MutationObserver(()=>{for(const el of visible)schedule(el);}).observe(document.body,{attributes:true,attributeFilter:['class']});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();for(const el of registered.keys())clear(el);cache.clear();defs?.replaceChildren();});
canvas.addEventListener('webglcontextrestored',()=>{if(init())for(const el of visible)schedule(el);});
const stop=()=>{if(reduced.matches||contrast.matches){for(const el of registered.keys())clear(el);io.disconnect();ro.disconnect();observer.disconnect();queue.clear();}};
reduced.addEventListener?.('change',stop);contrast.addEventListener?.('change',stop);
scan();
})();
