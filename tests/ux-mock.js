// Browser-only synthetic fixtures. No network or real couple data.
(()=>{
const uid='test-user', sid='test-story', now='2026-12-15T14:00:00Z';
let plans=[{id:'a',story_id:sid,created_by:uid,title:'Viajar juntos',kind:'goal',body:'Um passeio',due_on:'2027-01-10',done:false,created_at:now},{id:'b',story_id:sid,created_by:uid,title:'Nosso encontro',kind:'event',body:'Cinema',due_on:'2027-01-05',done:false,created_at:now},{id:'c',story_id:sid,created_by:'ally',title:'Meta do parceiro',kind:'goal',body:'Passeio',due_on:'2027-03-01',done:false,created_at:now}];
let messages=[{id:'m',story_id:sid,sender_id:'ally',content:'Olá meu amor',created_at:now,reply_to:null,photo_id:null}];
let photoRows=[{id:'f1',story_id:sid,file_path:sid+'/f1',uploaded_by:uid,created_at:now,memory_date:'2026-12-15'},{id:'f2',story_id:sid,file_path:sid+'/f2',uploaded_by:uid,created_at:now,memory_date:'2026-11-15'}];
function Q(table){this.table=table;this.filters=[];this.method='select';this.one=false}
for(const m of ['order','limit','gte','or','range'])Q.prototype[m]=function(){return this};
Q.prototype.select=function(a,o){if(o?.count)this.count=true;return this};Q.prototype.eq=function(k,v){this.filters.push(r=>r[k]===v);return this};Q.prototype.in=function(k,v){this.filters.push(r=>v.includes(r[k]));return this};Q.prototype.ilike=function(k,v){this.filters.push(r=>String(r[k]).toLowerCase().includes(v.replace(/%/g,'').toLowerCase()));return this};
for(const m of ['maybeSingle','single'])Q.prototype[m]=function(){this.one=true;return this};for(const m of ['insert','update','upsert','delete'])Q.prototype[m]=function(v){this.method=m;this.value=v;return this};
Q.prototype.then=function(resolve,reject){return new Promise(r=>setTimeout(()=>{let rows=({nh_modos:[{user_id:uid,modo:'casal'}],nh_preferencias_usuario:[],nh_shared_plans:plans,chat_messages:messages,story_photos:photoRows,chat_profiles:[{story_id:sid,user_id:uid,display_name:'Pessoa A'},{story_id:sid,user_id:'ally',display_name:'Pessoa B'}],nh_mensagens_romanticas:[{id:1,texto:'Um dia de amor'}]})[this.table]||[];
let found=rows.filter(x=>this.filters.every(f=>f(x)));const rec=this.value;
if(this.method==='insert'){if(this.table==='nh_shared_plans'){plans.push({...rec,id:'new-'+Date.now(),done:false,created_at:now});found=[plans.at(-1)]}else if(this.table==='chat_messages'){if(window.mockFailChat){r({data:null,error:{message:'offline test'}});return}messages.push({...rec,created_at:new Date().toISOString()});found=[messages.at(-1)]}}
if(this.method==='update')found.forEach(x=>Object.assign(x,rec));if(this.method==='delete'){if(this.table==='nh_shared_plans')plans=plans.filter(x=>!found.includes(x))}
r({data:this.one?(found[0]||null):found,count:this.count?found.length:undefined,error:null})},this.table==='chat_messages'&&this.method==='insert'?250:45)).then(resolve,reject)};
window.mockRows=()=>({plans,messages});
const chan=()=>({on(){return this},subscribe(fn){if(fn)setTimeout(()=>fn('SUBSCRIBED'),30);return this},unsubscribe(){}});
const auth={getSession:async()=>({data:{session:{user:{id:uid,email:'test@example.invalid'},access_token:'test-token'}}}),onAuthStateChange(){},signOut:async()=>({error:null}),signInWithOAuth:async()=>({error:null})};
const client={auth,from:t=>new Q(t),channel:chan,removeChannel:()=>{},storage:{from:()=>({download:async()=>({data:new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#e8b8ca"/></svg>'],{type:'image/svg+xml'})}),upload:async()=>({error:null})})},rpc:async(n,args)=>({data:({criar_meu_perfil:{username:'Pessoa A',connection_code:'TEST-CODE'},minhas_solicitacoes:[],minhas_historias:[{historia_id:sid,meu_nome:'Pessoa A',parceiro_nome:'Pessoa B',data_inicio:'2025-11-19T12:00:00Z'}],consultar_plano_casal:[{limite_fotos:5,fotos_utilizadas:2,plano_permanente:'gratuito',ilimitado_ativo:false}]})[n]||null,error:null})};
window.supabase={createClient:()=>client};
})();
