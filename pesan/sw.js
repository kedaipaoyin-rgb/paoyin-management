const CUSTOMER_SCOPE=new URL("./",self.location.href).pathname;
self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()));
self.addEventListener("push",event=>{
 let payload={title:"PAOYIN",body:"Ada kabar terbaru dari PAOYIN.",url:CUSTOMER_SCOPE};
 try{if(event.data)payload={...payload,...event.data.json()}}catch{if(event.data)payload.body=event.data.text()}
 event.waitUntil(self.registration.showNotification(payload.title||"PAOYIN",{
  body:payload.body||"Ada kabar terbaru dari PAOYIN.",
  icon:new URL("../assets/paoyin-icon-192.png",self.registration.scope).href,
  badge:new URL("../assets/paoyin-icon-192.png",self.registration.scope).href,
  tag:payload.event==="promo"?"paoyin-promo":payload.order_id?"paoyin-order-"+payload.order_id:"paoyin-customer-update",
  renotify:true,
  data:{url:payload.url||CUSTOMER_SCOPE,order_id:payload.order_id||null,event:payload.event||""}
 }));
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const target=new URL(event.notification.data?.url||CUSTOMER_SCOPE,self.location.origin).href;
  const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});
  for(const client of windows){
   if("focus" in client){
    await client.focus();
    if("navigate" in client)await client.navigate(target);
    client.postMessage({type:"PAOYIN_CUSTOMER_OPEN_ORDERS"});
    return;
   }
  }
  await self.clients.openWindow(target);
 })());
});
