// v123: 缓存秒开 + 后台更新。HTML stale-while-revalidate（先开缓存版、后台下新版下次生效），
// 带 ?v= 版本号的 css/js cache-first 精确匹配（新 HTML 引新版本号必然下新文件，不会新旧混版）。
// 此前 network-first 每次打开重下约 976KB(gzip)，手机网卡。地址不变。
var CACHE='jizu-v123';
self.addEventListener('install',function(e){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(
  caches.keys().then(function(ks){return Promise.all(ks.map(function(k){
    return k===CACHE?null:caches.delete(k)}))})
  .then(function(){return self.clients.claim()})
  .then(function(){return self.clients.matchAll({type:'window'})})
  .then(function(cs){cs.forEach(function(c){
    try{var u=new URL(c.url);
      if(u.searchParams.get('hdv')!=='123'){u.searchParams.set('hdv','123');u.searchParams.set('v','2027010309');c.navigate(u.href);}
    }catch(err){}
  })})
)});
self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
  var url=new URL(req.url);
  var versioned=/\.(css|js)$/.test(url.pathname)&&url.searchParams.has('v');
  if(versioned){
    e.respondWith(caches.open(CACHE).then(function(cache){
      return cache.match(req).then(function(hit){
        if(hit)return hit;
        return fetch(req).then(function(res){
          if(res&&res.ok)cache.put(req,res.clone());
          return res;
        });
      });
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(function(cache){
    return cache.match(req,{ignoreSearch:true}).then(function(hit){
      var net=fetch(req).then(function(res){
        if(res&&res.ok)cache.put(req,res.clone());
        return res;
      }).catch(function(){return hit;});
      return hit||net;
    });
  }));
});
