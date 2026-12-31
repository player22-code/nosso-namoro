'use strict';
// Fetches are left to the browser; private data and OAuth tokens are never cached.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
 let p;try{p=event.data.json()}catch{return}
 if(!p||!['message','call'].includes(p.kind))return;
 let call=p.kind==='call';
 const title=call?(p.media==='video'?'Videochamada recebida':'Ligação recebida'):'Nossa História';
 const options={body:call?'Toque para abrir e atender.':'Você recebeu uma nova mensagem.',icon:'./nh-app-icon.png',badge:'./nh-app-icon.png',tag:call?'nh-call-'+p.id:'nh-message-'+p.id,renotify:true,requireInteraction:call,vibrate:call?[300,150,300,150,300]:[120,70,120],data:{kind:p.kind,story:p.story},actions:call?[{action:'open',title:'Abrir chamada'}]:[{action:'open',title:'Abrir chat'}]};
 event.waitUntil(self.registration.showNotification(title,options));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();const d=event.notification.data||{};if(!['message','call'].includes(d.kind))return;
 const url=new URL('./',self.registration.scope);url.searchParams.set('mobile','1');url.searchParams.set('app','android');url.searchParams.set('nhpush',d.kind);url.searchParams.set('story',d.story||'');
 event.waitUntil((async()=>{const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});const existing=clients.find(c=>c.url.startsWith(self.registration.scope));if(existing){await existing.focus();existing.postMessage({type:'NH_PUSH_OPEN',kind:d.kind,story:d.story});return}return self.clients.openWindow(url.href)})());
});