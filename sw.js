const CACHE='livzoo-static-v21';
const ASSETS=[
 './','./index.html','./styles.css','./app.js','./manifest.webmanifest','./assets/icon.svg',
 './partner.html','./partner.css','./partner.js',
 './merchant.html','./merchant.css','./merchant.js',
 './store.html','./store.css','./store.js',
 './request.html','./request.css','./request.js',
 './recherche.html','./recherche.css','./recherche.js',
 './admin.html','./admin.css','./admin.js','./commande.html','./courier.html','./notifications.html'
];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 if(event.request.method!=="GET"||new URL(event.request.url).origin!==location.origin)return;
 event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request).then(response=>{
  if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));}
  return response;
 }).catch(()=>caches.match('./index.html'))));
});
