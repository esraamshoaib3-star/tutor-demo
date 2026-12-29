/* مفكرة 2027 — عامل الخدمة: التطبيق يفتح من غير إنترنت، وبيحدّث نفسه لوحده */
var CACHE = 'mofakera-2027-v30';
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

/* التثبيت: بنخزّن الملفات. كل ملف لوحده — لو واحد ناقص، التحديث بيكمل عادي
   (قبل كده كان addAll، وأي ملف ناقص كان بيفشّل التثبيت كله فالتحديث مايوصلش). */
self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      return Promise.all(ASSETS.map(function(u){
        return c.add(new Request(u, { cache:'reload' })).catch(function(){});
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

/* التنشيط: بنمسح النسخ القديمة وبنمسك كل الصفحات المفتوحة على طول */
self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){ if(k!==CACHE) return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

/* لو الصفحة طلبت من العامل الجديد يمسك على طول */
self.addEventListener('message', function(e){
  if(e.data && e.data.type==='skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method!=='GET') return;
  var url = new URL(req.url);
  if(url.origin !== location.origin) return;

  /* الصفحة نفسها: بنعرض المحفوظ على طول (سريع)، وبنجيب الجديد في الخلفية.
     لو الجديد مختلف، بنحفظه وبنقول للتطبيق إن في نسخة جديدة — والتطبيق بيعيد
     تحميل نفسه لوحده، فالمستخدم مش محتاج يقفل ويفتح ولا يمسح بيانات. */
  if(req.mode === 'navigate'){
    e.respondWith(
      caches.match('./index.html').then(function(hit){
        var fresh = fetch(req, { cache:'no-store' }).then(function(res){
          if(!res || res.status!==200) return;
          var copy = res.clone();
          var forText = res.clone();
          return forText.text().then(function(txt){
            return caches.open(CACHE).then(function(c){
              return c.match('./index.html').then(function(old){
                return old ? old.text().then(function(ot){ return ot === txt; }) : false;
              }).then(function(same){
                if(same) return;
                return c.put('./index.html', copy).then(function(){
                  return self.clients.matchAll({ type:'window' });
                }).then(function(list){
                  list.forEach(function(cl){ cl.postMessage({ type:'update' }); });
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
