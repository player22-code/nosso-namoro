import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2.49.4';

const db = createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
const response=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function same(a:string,b:string){if(a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0}
Deno.serve(async(req)=>{
 if(req.method!=='POST')return response(405,{error:'method'});
 const supplied=req.headers.get('x-nh-push-hook')||'';
 if(!/^[a-f0-9]{64}$/.test(supplied))return response(401,{error:'unauthorized'});
 const {data:cfg,error:cfgError}=await db.rpc('nh_push_config');
 if(cfgError||!cfg?.nh_push_webhook_secret||!same(supplied,cfg.nh_push_webhook_secret))return response(401,{error:'unauthorized'});
 let event;try{event=await req.json()}catch{return response(400,{error:'invalid body'})}
 if(!['message','call'].includes(event?.kind)||typeof event.id!=='string'||!uuid.test(event.id))return response(400,{error:'invalid event'});
 const {data:targets,error}=await db.rpc('nh_push_targets',{p_kind:event.kind,p_event:event.id});
 if(error)return response(500,{error:'target lookup'});
 let sent=0,failed=0,expired=0;
 for(let offset=0;offset<(targets||[]).length;offset+=15){
 await Promise.all(targets.slice(offset,offset+15).map(async(t)=>{
  try{
   const url=new URL(t.endpoint);
   if(url.protocol!=='https:'||url.hostname!=='fcm.googleapis.com'||url.username||url.password||url.port||!/^\/(fcm\/send|wp)\/[A-Za-z0-9_:.~%-]+$/.test(url.pathname)||url.search||url.hash){failed++;return}
   const payload=JSON.stringify({kind:event.kind,id:event.id,story:t.story_id,media:t.media_type});
   await webpush.sendNotification({endpoint:t.endpoint,keys:{p256dh:t.p256dh,auth:t.auth_key}},payload,{vapidDetails:{subject:'https://player22-code.github.io/nosso-namoro/',publicKey:cfg.nh_push_vapid_public,privateKey:cfg.nh_push_vapid_private},TTL:event.kind==='call'?55:86400,urgency:'high',timeout:7000,topic:event.kind==='call'?'nh-call':'nh-message'});
   sent++;
  }catch(e){if(e?.statusCode===404||e?.statusCode===410){await db.from('nh_push_devices').delete().eq('endpoint',t.endpoint);expired++}else failed++}
 }));
 }
 return response(200,{sent,failed,expired});
});