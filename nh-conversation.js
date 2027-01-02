(()=>{
'use strict';
const make=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls;if(text)n.textContent=text;return n};
const control=(name,text,fn)=>{
 const n=make('button','',text);n.type='button';n.setAttribute('aria-label',name);n.title=name;n.onclick=fn;return n
};
// Only identifiers and flags are kept locally, scoped to the current account.
function flags(account,space){
 const key='nh-chat-flags:'+account+':'+space;
 function get(){
  try{return new Set(JSON.parse(localStorage.getItem(key)||'[]'))}catch{return new Set()}
 }
 return {has:id=>get().has(id),toggle(id){
  const ids=get();if(!ids.delete(id))ids.add(id);
  try{localStorage.setItem(key,JSON.stringify([...ids]));return true}catch{return false}
 }};
}
function jump(row){
 if(!row)return;
 row.scrollIntoView({block:'center',behavior:'instant'});
 const target=row.querySelector('.chat-balao')||row;
 target.animate?.([{boxShadow:'0 0 0 3px var(--im-action)'},{boxShadow:'0 0 0 3px transparent'}],{duration:1450});
}
function quote(q,open){
 q.tabIndex=0;q.setAttribute('role','button');q.title='Ir para a mensagem original';
 q.onclick=open;q.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}};
}
const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
let playing;
function player(fetchBlob,seconds=0){
 const root=make('div','im-player'),audio=make('audio','im-sound'),wave=make('div','im-wave'),seek=make('input','im-seek'),clock=make('span','im-length',seconds?stamp(seconds):'–:––');
 let busy=false,rate=1;
 audio.hidden=true;audio.preload='metadata';
 const bars=Array.from({length:38},()=>make('i',''));wave.append(...bars);
 seek.type='range';seek.min=0;seek.max=1000;seek.value=0;seek.disabled=true;seek.setAttribute('aria-label','Posição do áudio');wave.append(seek);
 function update(){
  const pos=audio.currentTime||0,progress=seconds?Math.min(1,pos/seconds):0;
  seek.disabled=!seconds||!audio.src;seek.value=progress*1000;
  seek.setAttribute('aria-valuetext',stamp(pos)+' de '+stamp(seconds));
  clock.textContent=pos?stamp(pos):seconds?stamp(seconds):'–:––';
  bars.forEach((b,i)=>b.classList.toggle('heard',i<progress*bars.length));
 }
 async function measure(blob){
  try{
   const ctx=new OfflineAudioContext(1,1,8000),buffer=await ctx.decodeAudioData(await blob.arrayBuffer());
   if(!root.isConnected)return;
   const samples=buffer.getChannelData(0),stride=Math.ceil(samples.length/bars.length);
   const peaks=bars.map((_,i)=>{
    let sum=0;for(let j=i*stride;j<Math.min(samples.length,(i+1)*stride);j+=4)sum+=samples[j]*samples[j];
    return Math.sqrt(sum)
   }),max=Math.max(.001,...peaks);
   bars.forEach((b,i)=>b.style.height=(3+23*peaks[i]/max)+'px');
   seconds=buffer.duration;update();
  }catch{/* Native playback remains available when decoding is unsupported. */}
 }
 function state(label,text){play.textContent=text;play.title=label;play.setAttribute('aria-label',label)}
 const play=control('Reproduzir áudio','▶',async()=>{
  if(busy)return;
  if(!audio.paused){audio.pause();return}
  busy=true;
  try{
   if(!audio.src){
    state('Carregando áudio','…');
    const {url,blob}=await fetchBlob();
    if(!root.isConnected)return;
    audio.src=url;measure(blob)
   }
   if(playing&&playing!==audio)playing.pause();
   audio.playbackRate=rate;await audio.play()
  }catch{state('Tentar reproduzir áudio','↻')}finally{busy=false}
 });
 const speed=control('Alterar velocidade','1×',()=>{
  rate=rate===1?1.5:rate===1.5?2:1;audio.playbackRate=rate;speed.textContent=String(rate).replace('.',',')+'×';
  speed.setAttribute('aria-label','Velocidade '+speed.textContent+'. Alterar velocidade')
 });
 speed.className='im-speed';play.className='im-play';
 audio.onplay=()=>{if(playing&&playing!==audio)playing.pause();playing=audio;state('Pausar áudio','Ⅱ')};
 audio.onpause=()=>{if(playing===audio)playing=null;state('Reproduzir áudio','▶')};
 audio.onended=()=>{audio.currentTime=0;update()};
 audio.ondurationchange=()=>{if(Number.isFinite(audio.duration)){seconds=audio.duration;update()}};
 audio.ontimeupdate=update;
 seek.oninput=()=>{if(seconds)audio.currentTime=seconds*Number(seek.value)/1000;update()};
 root.append(play,wave,speed,clock,audio);
 return root
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)playing?.pause()});
const visibility=new MutationObserver(()=>{if(playing&&!playing.closest('#circulos[open],#janela-chat:not([hidden])'))playing.pause()});
for(const el of document.querySelectorAll('#janela-chat,#circulos'))visibility.observe(el,{attributes:true,attributeFilter:['open','hidden']});
window.nhConversation={flags,jump,quote,player};
})();
