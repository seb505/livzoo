const CACHE='livzoo-static-v67';
const ASSETS=[
 './','./index.html','./styles.css','./mobile-menu.css','./app.js','./analytics.js','./company-menu.js','./company.html','./company.css','./company.js','./manifest.webmanifest','./assets/icon.svg',
 './partner.html','./partner.css','./partner.js',
 './merchant.html','./merchant.css','./merchant.js',
 './store.html','./store.css','./store.js',
 './request.html','./request.css','./request.js','./suivi.html','./tracking.js','./commande-detail.html','./commande-detail.js',
 './recherche.html','./recherche.css','./recherche.js',
 './admin.html','./admin.css','./admin.js','./commande.html','./courier.html','./courier-live.js','./courier.html','./livraison.html','./livraison.js','./notifications.html','./profile.html','./profile.css','./profile.js'
];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 if(event.request.method!=="GET"||new URL(event.request.url).origin!==location.origin)return;
 event.respondWith((event.request.mode==="navigate"||new URL(event.request.url).pathname.endsWith("/index.html")||/\.(?:html|js|css)$/.test(new URL(event.request.url).pathname)?fetch(event.request,{cache:"no-store"}).catch(()=>caches.match(event.request)):caches.match(event.request).then(cached=>cached||fetch(event.request))).then(response=>{
  if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));}
  return response;
 }).catch(()=>caches.match("./index.html")));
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
