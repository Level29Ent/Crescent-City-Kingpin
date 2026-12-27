const CACHE='crescent-city-b97642f1ed11';
const ASSETS=["./assets/index-BZIwHd14.js","./assets/index-DIPrx6aE.css","./assets/three-Cod7YAPt.js","./brand/icon-180.png","./brand/icon-192.png","./brand/icon-32.png","./brand/icon-512.png","./brand/level29-logo.png","./favicon.ico","./index.html","./manifest.webmanifest","./privacy.html"];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('crescent-city-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url),scope=new URL(self.registration.scope);
 if(url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname)||url.pathname.startsWith('/api/'))return;
 if(req.mode==='navigate'){
  event.respondWith(fetch(req).catch(async()=>{
   const cache=await caches.open(CACHE);
   return (await cache.match(req,{ignoreSearch:true}))||(await cache.match(new URL('index.html',scope).href))||Response.error();
  }));
  return;
 }
 event.respondWith(caches.open(CACHE).then(async cache=>{
  const hit=await cache.match(req,{ignoreSearch:true});
  return hit||fetch(req);
 }));
});
