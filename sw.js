const prefix='arco:'+self.registration.scope
const version=prefix+'2.0.2'
const assets=['./','index.html','src/app.js','assets/styles.css','src/security.mjs','src/storage.mjs','src/rules.mjs','manifest.webmanifest','assets/icons/icon-192.png','assets/icons/icon-512.png']
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 if(e.request.method==='GET'&&assets.some(path=>new URL(path,self.registration.scope).href===e.request.url))
 e.respondWith(caches.open(version).then(c=>c.match(e.request)).then(hit=>hit||fetch(e.request)))
}
