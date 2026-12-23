const V='ivelux-v22.0',F=['./','index.html','app.js','db.js','v15.js','engine.js','features.js','final.js','v16.js','v17.js','v18.js','v19.js','v20.js','v21.js','config.js','manifest.json','icon-192.png','icon-512.png','wordmark.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==V).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
