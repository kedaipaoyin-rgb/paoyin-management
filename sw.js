const APP_SCOPE=new URL('./',self.location.href).pathname;
const CACHE_NAME='paoyin-management-runtime-v20261230-4';
self.addEventListener('install',event=>{event.waitUntil((async()=>{await self.skipWaiting()})())});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith('paoyin-management-runtime-')&&k!==CACHE_NAME).map(k=>caches.delete(k)));
 await self.clients.claim();
})())});
// Online-first for the app shell and scripts: an installed PWA must not stay on an old app.js.
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin)return;
 const isNavigation=req.mode==='navigate';
 const isAppAsset=/\.(?:js|css|html|webmanifest)$/i.test(url.pathname);
 if(!isNavigation&&!isAppAsset)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE_NAME);
  try{
   const freshRequest=new Request(req,{cache:'no-store'});
   const response=await fetch(freshRequest);
   if(response&&response.ok){
    await cache.put(req,response.clone());
    return response;
   }
  }catch(error){}
  const cached=await cache.match(req);
  if(cached)return cached;
  if(isNavigation){
   const fallback=await cache.match(new URL('./',self.registration.scope).href);
   if(fallback)return fallback;
  }
  return new Response('Aplikasi PAOYIN belum dapat dimuat. Periksa koneksi internet lalu coba lagi.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
 })());
});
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
