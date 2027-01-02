// v116: stale-while-revalidate — repeat visits open instantly from cache,
// fresh copy downloads in background for next visit. Address unchanged.
var CACHE='jizu-v116';
self.addEventListener('install',function(e){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(
  caches.keys().then(function(ks){return Promise.all(ks.map(function(k){
    return k===CACHE?null:caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
  e.respondWith(caches.open(CACHE).then(function(cache){
    return cache.match(req,{ignoreSearch:true}).then(function(hit){
      var net=fetch(req).then(function(res){
        if(res&&res.ok)cache.put(req,res.clone());
        return res;
      }).catch(function(){return hit});
      return hit||net;
    });
  }));
});
