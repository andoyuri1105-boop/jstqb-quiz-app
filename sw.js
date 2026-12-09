const prefix='jstqb-tore-',cacheName=prefix+'v1-600a';
const files=['./','./index.html','./css/style.css','./js/app.js','./data/questions.json','./data/syllabus.json','./data/flashcards.json','./manifest.json','./icons/192.png','./icons/512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return;event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(event.request))||fetch(event.request)))});
