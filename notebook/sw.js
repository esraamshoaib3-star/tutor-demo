/* عامل خدمة إيقاف: بيمسح الكاش وبيشيل نفسه، عشان صفحة التحويل تظهر */
self.addEventListener('install', function(e){ self.skipWaiting(); });
self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(ks){
      return Promise.all(ks.map(function(k){ return caches.delete(k); }));
    }).then(function(){
      return self.registration.unregister();
    }).then(function(){
      return self.clients.claim();
    }).catch(function(){})
  );
});
