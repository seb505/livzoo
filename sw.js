const CACHE='livzoo-static-v68';
const ASSETS=['./styles.css','./mobile-menu.css','./assets/icon.svg'];
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(
 caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('livzoo-static-')&&key!==CACHE).map(key=>caches.delete(key))))
 .then(()=>self.clients.claim())
));
self.addEventListener('fetch',event=>{
 const request=event.request;
 const url=new URL(request.url);
 if(request.method!=="GET"||url.origin!==self.location.origin)return;
 const isDocument=request.mode==="navigate"||url.pathname.endsWith("/index.html")||/\\.(?:html|js|css)$/.test(url.pathname);
 if(isDocument){
  event.respondWith(fetch(request,{cache:"no-store"}).catch(()=>caches.match(request).then(cached=>cached||caches.match("./index.html"))));
  return;
 }
 event.respondWith(caches.open(CACHE).then(async cache=>{
  const cached=await cache.match(request);
  if(cached)return cached;
  const response=await fetch(request);
  if(response.ok)cache.put(request,response.clone());
  return response;
 }));
});
self.addEventListener('push',event=>{
 let payload={title:'LIVZOO',body:'Vous avez une nouvelle mise à jour.',url:'./notifications.html'};
 try{payload={...payload,...(event.data?event.data.json():{})};}catch{}
 event.waitUntil(self.registration.showNotification(String(payload.title||'LIVZOO'),{
  body:String(payload.body||'Vous avez une nouvelle mise à jour.'),
  icon:'./assets/icon.svg',badge:'./assets/icon.svg',
  data:{url:typeof payload.url==='string'&&payload.url.startsWith('/')?payload.url:'./notifications.html'},
  tag:payload.tag||('livzoo-update-'+Date.now()),renotify:true,requireInteraction:true,silent:false,vibrate:[250,120,250,120,500]
 }));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const target=event.notification.data?.url||'./notifications.html';
 event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(clients=>{
  for(const client of clients){if('focus'in client)return client.navigate(target).then(c=>c?.focus());}
  return self.clients.openWindow(target);
 }));
});
