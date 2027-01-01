const assert=require('node:assert/strict'),vm=require('vm'),fs=require('fs'),crypto=require('crypto');
const src=fs.readFileSync('nh-core-1.js','utf8'),code=src.slice(src.indexOf('/* Áudio e vídeo: WebRTC;'),src.indexOf("vozEl('chat-ligar').onclick="));
const outputs=[],pause=()=>new Promise(r=>setImmediate(r));
class Desc{constructor(x){this.type=x.type;this.sdp=x.sdp}toJSON(){return {type:this.type,sdp:this.sdp}}}
class Ice{constructor(x){Object.assign(this,x)}}
class Stream{constructor(tracks=[]){this.tracks=tracks}getTracks(){return this.tracks}addTrack(t){this.tracks.push(t)}}
function harness(user){
 const nodes=new Map(),sent=[],timers=new Map(),events=[],counts={setRemote:0,added:0,offer:0,answer:0,attempts:0},track={kind:'audio',stop(){},addEventListener(){}};
 const el=id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',hidden:false,disabled:false,dataset:{},classList:{remove(){}},setAttribute(){},removeAttribute(){},play:async()=>{},srcObject:null});return nodes.get(id)};
 class Peer{
  constructor(config){this.config=config;this.signalingState='stable';this.connectionState='new';this.iceConnectionState='new';this.remoteDescription=null;this.localDescription=null;this.calls=[];}
  addTrack(){} close(){this.connectionState='closed'} restartIce(){this.restarted=true}
  async createOffer(){counts.offer++;return new Desc({type:'offer',sdp:'v=0\r\na=ice-ufrag:local\r\n'})}
  async createAnswer(){counts.answer++;assert(this.remoteDescription);return new Desc({type:'answer',sdp:'v=0\r\na=ice-ufrag:local\r\n'})}
  async setLocalDescription(d){assert(!this.setting);this.setting=true;await pause();this.localDescription=new Desc(d);this.signalingState=d.type==='offer'?'have-local-offer':'stable';this.setting=false;}
  async setRemoteDescription(d){assert(!this.setting,'SDP updates must not overlap');this.setting=true;await pause();this.remoteDescription=new Desc(d);this.signalingState=d.type==='offer'?'have-remote-offer':'stable';this.setting=false;counts.setRemote++}
  async addIceCandidate(c){assert(!this.setting);assert(this.remoteDescription,'ICE requires remote description');assert(this.remoteDescription.sdp.includes(c.usernameFragment));await pause();this.calls.push(c.candidate);counts.added++}
 }
 const doc={getElementById:el,addEventListener(){},hidden:false,exitFullscreen:async()=>{}};
 const window={RTCPeerConnection:Peer,dispatchEvent(){},addEventListener(){}};
 const c={console,document:doc,window,navigator:{mediaDevices:{getUserMedia:async()=>new Stream([track])}},RTCPeerConnection:Peer,RTCSessionDescription:Desc,RTCIceCandidate:Ice,MediaStream:Stream,crypto:{randomUUID:crypto.randomUUID},usuario:{id:user},historiaAtual:{historia_id:'story',parceiro_id:'other'},chatAvatarUsuario:()=>'',Audio:class{pause(){}play(){return Promise.resolve()}},Event:class{},setTimeout(fn,ms){if(ms<1000){queueMicrotask(fn);return 0}let k=Symbol();timers.set(k,{fn,ms});return k},clearTimeout(k){timers.delete(k)},setInterval(){return 1},clearInterval(){},db:{from(table){return {insert:async row=>{counts.attempts++;if(c.failNext){c.failNext=false;outputs.push(row);return {error:{message:'temporary network'}}}sent.push(row);return {error:null}},select(){return this},eq(){return this},neq(){return this},order(){return this},limit:async()=>({data:[],error:null})}}},chatStatus:()=>{}};
 vm.createContext(c);vm.runInContext(code,c);vm.runInContext("vozStory='story';vozChamada={id:'call',story_id:'story',caller_id:'caller',status:'ativa',media_type:'audio'};vozAceita=true;",c);
 return {c,counts,sent,el,timers,run:s=>vm.runInContext(s,c)};
}
const offer=(id='offer1',frag='remote',rev='neg1')=>({id,call_id:'call',sender_id:'caller',kind:'offer',payload:{type:'offer',sdp:'v=0\r\na=ice-ufrag:'+frag+'\r\n',nh_negotiation_id:rev}});
const cand=(id='ice1',sender='caller',frag='remote')=>({id,call_id:'call',sender_id:sender,kind:'ice',payload:{candidate:id,usernameFragment:frag}});
(async()=>{
 const h=harness('receiver');h.c.early=cand();h.c.off=offer();h.c.late=cand('ice2');
 await h.run('Promise.all([vozProcessarSinal(early),vozProcessarSinal(off),vozProcessarSinal(off),vozProcessarSinal(late)])');
 assert.equal(h.counts.setRemote,1);assert.equal(h.counts.added,2);assert.equal(h.counts.answer,1);
 assert.equal(h.sent.filter(x=>x.kind==='answer').length,1);assert.equal(h.sent.find(x=>x.kind==='answer').payload.nh_reply_to,'neg1');assert.equal(h.run('vozSinaisPendentes.length'),0);
 console.log('PASS: ICE before SDP, concurrent realtime delivery, duplicate suppression and answer creation.');
 h.c.iceNew=cand('ice-next','caller','second');h.c.offNew=offer('offer2','second','neg2');
 await h.run('vozProcessarSinal(iceNew)');assert.equal(h.run('vozSinaisPendentes.length'),1);
 await h.run('vozProcessarSinal(offNew)');assert.equal(h.run('vozSinaisPendentes.length'),0);assert.equal(h.counts.added,3);
 console.log('PASS: ICE restart candidates wait for matching remote SDP.');
 const j=harness('caller');j.c.failNext=true;
 await j.run('vozOferecer()');assert.equal(j.counts.offer,1);assert.equal(j.counts.attempts,2);assert.equal(j.sent[0].id,outputs.at(-1).id);
 const rev=j.sent[0].payload.nh_negotiation_id;
 j.c.early=cand('recipient-ice','receiver','remote');
 j.c.ans={id:'ans',call_id:'call',sender_id:'receiver',kind:'answer',payload:{type:'answer',sdp:'v=0\r\na=ice-ufrag:remote\r\n',nh_reply_to:rev}};
 await j.run('Promise.all([vozProcessarSinal(early),vozProcessarSinal(ans),vozProcessarSinal(ans)])');
 assert.equal(j.counts.setRemote,1);assert.equal(j.counts.added,1);assert.equal(j.run('vozPc.signalingState'),'stable');
 j.run("vozPc.connectionState='connected';vozPc.onconnectionstatechange()");
 assert.equal(j.el('voz-status').textContent,'Conectados ♡');assert.equal(j.el('voz-estado-central').textContent,'Conectados ♡');assert.equal(j.timers.size,0);
 console.log('PASS: caller retries inserts with stable ID, matches answer, flushes ICE and stops recovery timers after connection.');
 const k=harness('caller');await k.run('vozOferecer()');
 const retry=[...k.timers.values()].find(x=>x.ms===12000);assert(retry);
 await retry.fn();assert.equal(k.counts.offer,2);assert(k.run('vozPc.restarted'));
 const deadline=[...k.timers.values()].find(x=>x.ms===40000);assert(deadline);deadline.fn();assert(k.el('voz-status').textContent.includes('Não foi possível conectar'));assert(k.run('vozConexaoFalhou'));assert.equal(k.el('voz-estado-central').textContent,k.el('voz-status').textContent);
 console.log('PASS: automatic ICE restart and explicit timeout, not endless connecting.');
})().catch(e=>{console.error(e);process.exitCode=1});
