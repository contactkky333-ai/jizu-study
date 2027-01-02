// v120: network-first for page/js/css so a new index.html never mixes with a
// stale cached app.js (that mix made the 考前半天 subpage open blank).
// Cache is only an offline fallback now. Address unchanged.
var CACHE='jizu-v120';
self.addEventListener('install',function(e){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(
  caches.keys().then(function(ks){return Promise.all(ks.map(function(k){
    return k===CACHE?null:caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
  e.respondWith(
    fetch(req).then(function(res){
      if(res&&res.ok){
        var copy=res.clone();
        caches.open(CACHE).then(function(cache){cache.put(req,copy)});
      }
      return res;
    }).catch(function(){
      return caches.open(CACHE).then(function(cache){
        return cache.match(req,{ignoreSearch:true});
      });
    })
  );
});
