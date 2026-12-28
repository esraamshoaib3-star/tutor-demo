/* مفكرة 2027 — عامل الخدمة: التطبيق يفتح من غير إنترنت */
var CACHE = 'mofakera-2027-v27';
var ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './fonts/plex-400-arabic.woff2',
  './fonts/plex-400-latin.woff2',
  './fonts/plex-600-arabic.woff2',
  './fonts/plex-600-latin.woff2',
  './fonts/amiri-400-arabic.woff2',
  './fonts/amiri-400-latin.woff2'
];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){ return c.addAll(ASSETS); }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){ if(k!==CACHE) return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method!=='GET') return;
  var url = new URL(req.url);
  if(url.origin !== location.origin) return;

  /* الصفحة نفسها: بنعرض المحفوظ على طول (سريع)، وبنجيب الجديد في الخلفية.
     لو الجديد مختلف، بنحفظه وبنقول للتطبيق إن في نسخة جديدة. */
  if(req.mode === 'navigate'){
    e.respondWith(
      caches.match('./index.html').then(function(hit){
        var fresh = fetch(req, { cache:'no-store' }).then(function(res){
          if(!res || res.status!==200) return;
          var forText = res.clone();
          return forText.text().then(function(txt){
            return caches.open(CACHE).then(function(c){
              return c.match('./index.html').then(function(old){
                var same = false;
                return (old? old.text().then(function(ot){ same = (ot === txt); }) : Promise.resolve())
                  .then(function(){
                    if(same) return;
                    return c.put('./index.html', new Response(txt, { headers: res.headers, status: 200 }));
                  })
                  .then(function(){
                    if(!same) return self.clients.matchAll({ type:'window' }).then(function(list){
                      list.forEach(function(cl){ cl.postMessage({ type:'update' }); });
                    });
                  });
              });
            });
          });
        }).catch(function(){});
        if(hit) return hit;
        return fresh.then(function(){ return caches.match('./index.html'); });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function(hit){
      if(hit) return hit;
      return fetch(req).then(function(res){
        if(res && res.status===200 && res.type==='basic'){
          var copy = res.clone();
          caches.open(CACHE).then(function(c){ c.put(req, copy); });
        }
        return res;
      });
    })
  );
});
