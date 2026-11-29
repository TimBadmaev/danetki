// Данетки 7.0: независимый офлайн-кэш (обновление не удаляет localStorage).
const CACHE = 'standalone-danetki-v7-20261129-r2';
const ASSETS = ['./', './index.html', './styles/main.css', './data/stories.js',
 './app/core.js', './app/features.js', './app/engagement.js',
 './app/diagnostics.js', './manifest.webmanifest', './icon.svg', './assets/social-card.png'];
self.addEventListener('install', event => {
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', event => {
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('standalone-danetki-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('message', event => {
 if(event.data?.type==='SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('fetch', event => {
 const req=event.request;
 if(req.method!=='GET') return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
 if(url.pathname.endsWith('/sw.js')) {event.respondWith(fetch(req,{cache:'no-store'}));return;}
 if(req.mode==='navigate') {
  event.respondWith(fetch(req).then(async response=>{
   if(response.ok && (url.pathname.endsWith('/danetki/') || url.pathname.endsWith('/danetki/index.html'))) {
    const c=await caches.open(CACHE);await c.put('./index.html', response.clone());
   }
   return response;
  }).catch(async()=>{
   const cache=await caches.open(CACHE);
   return await cache.match(req,{ignoreSearch:true}) || await cache.match('./index.html');
  }));return;
 }
 event.respondWith(caches.match(req,{ignoreSearch:true}).then(hit=>hit||fetch(req)));
});
