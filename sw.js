const prefix='fairway-wind:'+self.registration.scope+':',cacheName=prefix+'1.2.3';
const assets=['./','./index.html','./style.css','./app.mjs','./engine.mjs','./clubs.json','./manifest.webmanifest','./icon180.png','./icon192.png','./icon512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('message',e=>{if(e.data==='activate')self.skipWaiting()});
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))
 e.respondWith(caches.open(cacheName).then(async c=>(await c.match(e.request))||(e.request.mode==='navigate'&&await c.match('./index.html'))||fetch(e.request)))});
