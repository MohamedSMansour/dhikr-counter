/* dhikr-counter service worker: offline app shell */
var CACHE="dhikr-v4-2";
var SHELL=["./","./index.html"];
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(SHELL); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.map(function(k){ return k===CACHE?null:caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch",function(e){
  var req=e.request;
  if(req.method!=="GET") return;
  var u;
  try{ u=new URL(req.url); }catch(err){ return; }
  if(u.origin!==self.location.origin) return;   /* prayer-time API goes straight to the network */
  if(req.mode==="navigate") e.respondWith(navFirst(req));
  else e.respondWith(cacheFirst(req));
});
function fromCache(req){
  return caches.match(req,{ignoreSearch:true}).then(function(m){ return m||caches.match("./index.html"); });
}
function navFirst(req){
  return new Promise(function(resolve){
    var settled=false;
    var timer=setTimeout(function(){
      if(settled) return; settled=true;
      fromCache(req).then(function(m){ resolve(m||Response.error()); });
    },2500);
    fetch(req).then(function(res){
      if(settled) return; settled=true; clearTimeout(timer);
      if(res&&res.ok){ var cp=res.clone(); caches.open(CACHE).then(function(c){ c.put(req,cp); }); }
      resolve(res);
    }).catch(function(){
      if(settled) return; settled=true; clearTimeout(timer);
      fromCache(req).then(function(m){ resolve(m||Response.error()); });
    });
  });
}
function cacheFirst(req){
  return caches.match(req,{ignoreSearch:true}).then(function(m){
    if(m) return m;
    return fetch(req).then(function(res){
      if(res&&res.ok){ var cp=res.clone(); caches.open(CACHE).then(function(c){ c.put(req,cp); }); }
      return res;
    }).catch(function(){ return fromCache(req); });
  });
}

