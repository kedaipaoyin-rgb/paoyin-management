const APP_SCOPE=new URL('./',self.location.href).pathname;
self.addEventListener('install',event=>{self.skipWaiting()});
self.addEventListener('activate',event=>{event.waitUntil(self.clients.claim())});
self.addEventListener('push',event=>{
 let payload={title:'Pesanan baru PAOYIN',body:'Ada pesanan online baru.',url:APP_SCOPE,order_id:null};
 try{if(event.data)payload={...payload,...event.data.json()}}catch{if(event.data)payload.body=event.data.text()}
 event.waitUntil((async()=>{
  const badgeTask=('setAppBadge' in self.navigator)?self.navigator.setAppBadge(Math.max(0,Number(payload.badge_count)||0)).catch(()=>{}):Promise.resolve();
  await Promise.all([badgeTask,self.registration.showNotification(payload.title||'Pesanan baru PAOYIN',{
   body:payload.body||'Ada pesanan online baru.',
   icon:new URL('assets/paoyin-management-icon.png',self.registration.scope).href,
   badge:new URL('assets/paoyin-management-icon.png',self.registration.scope).href,
   tag:payload.order_id?'paoyin-order-'+payload.order_id:'paoyin-new-order',
   renotify:true,
   data:{url:payload.url||APP_SCOPE,order_id:payload.order_id||null}
  })]);
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(const client of windows)client.postMessage({type:'PAOYIN_REFRESH_BADGE'});
 })())
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(const client of windows){
   if('focus' in client){await client.focus();client.postMessage({type:'PAOYIN_OPEN_ORDERS'});return}
  }
  const target=new URL('./?open=orders',self.registration.scope).href;
  await self.clients.openWindow(target);
 })())
});
