// Uygulama dosyalarini telefonda saklar: internet yavas/yokken de aninda acilir.
// Once ag denenir (guncelleme gelsin), olmazsa saklanan surum kullanilir.
const CACHE = "auto-pick-v3";
const FILES = ["./", "index.html", "manifest.json", "icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  // Yalnizca uygulamanin kendi dosyalari; PC baglantisi ve ntfy dokunulmaz
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html")))
  );
});

// Telefon kilitliyken bildirim: PC yalnizca "uyan" sinyali yollar, icerik tasinmaz
self.addEventListener("push", e => {
  e.waitUntil(self.registration.showNotification("LoL seni bekliyor!", {
    body: "Eşleşme bulundu ya da seçim sırası sende. Dokun ve aç.", icon: "icon.png", tag: "lol", renotify: true,
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(l => {
    const c = l.find(x => x.url.startsWith(self.registration.scope));
    return c ? c.focus() : self.clients.openWindow("./");
  }));
});
