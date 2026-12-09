/* Offline support. Bump VERSION on every release so old caches are dropped. */
var VERSION='hok-v313';
var CORE=['./','index.html','placesData.js','phrases.js','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png','share-card.png','cover.jpg'];
var IMAGES=["andong.jpg", "busan.jpg", "cover.jpg", "daegu.jpg", "daejeon.jpg", "danyang.jpg", "dmz.jpg", "gangneung.jpg", "geoje.jpg", "gongju.jpg", "gyeongju.jpg", "incheon.jpg", "jecheon.jpg", "jeju.jpg", "jeonju.jpg", "jinju.jpg", "mokpo.jpg", "pohang.jpg", "seoul.jpg", "suwon.jpg", "udo.jpg", "ulleung.jpg", "ulsan.jpg", "yeongwol.jpg", "yeosu.jpg"];
var TILE_MAX=400;
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(VERSION).then(function(c){return c.addAll(CORE.map(function(u){return new Request(u,{cache:'reload'});}));}).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf('hok-')===0&&k!==VERSION;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));
});
function trimTiles(){
  return caches.open(VERSION+'-tiles').then(function(c){return c.keys().then(function(ks){var extra=ks.length-TILE_MAX;if(extra<=0)return;return Promise.all(ks.slice(0,extra).map(function(k){return c.delete(k);}));});});
}
self.addEventListener('fetch',function(e){
  var req=e.request;if(req.method!=='GET')return;
  var url=new URL(req.url);
  if(url.origin===self.location.origin){
    // same-origin app files: serve the cached copy at once, refresh it in the background
    e.respondWith(caches.open(VERSION).then(function(c){
      var p=url.pathname;
      var isApp=req.mode==='navigate'&&(p.slice(-1)==='/'||p==='/index.html');
      var key=isApp?'index.html':req;
      return c.match(key,{ignoreSearch:true}).then(function(hit){
        var net=fetch(req.url,{cache:'no-cache'}).then(function(r){var ct=(r&&r.headers.get('content-type'))||'';if(r&&r.ok&&(key!=='index.html'||ct.indexOf('text/html')===0))c.put(key,r.clone());return r;}).catch(function(){return null;});
        return hit||net.then(function(r){return r||new Response('',{status:504});});
      });
    }));
    return;
  }
});
// the page asks for the region pictures to be saved quietly after the first load
self.addEventListener('message',function(e){
  if(!e.data||e.data.type!=='warm')return;
  e.waitUntil(caches.open(VERSION).then(function(c){
    return IMAGES.reduce(function(p,f){return p.then(function(){return c.match(f).then(function(h){if(h)return;return c.add(f).catch(function(){});});});},Promise.resolve());
  }));
});
