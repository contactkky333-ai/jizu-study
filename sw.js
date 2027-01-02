// v122: network-first + activate 时清旧缓存并把已打开页面导航到新版，
// 破手机旧 Service Worker 缓存混版（旧 index 答案直显/目录重叠）。地址不变。
var CACHE='jizu-v122';
self.addEventListener('install',function(e){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(
  caches.keys().then(function(ks){return Promise.all(ks.map(function(k){
    return k===CACHE?null:caches.delete(k)}))})
  .then(function(){return self.clients.claim()})
  .then(function(){return self.clients.matchAll({type:'window'})})
  .then(function(cs){cs.forEach(function(c){
    try{var u=new URL(c.url);
      if(u.searchParams.get('hdv')!=='122'){u.searchParams.set('hdv','122');u.searchParams.set('v','2027010308');c.navigate(u.href);}
    }catch(err){}
  })})
)});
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
