var CACHE = "atlas-v3";
var FILES = ["./", "roulette_full.mp3", "roulette_rhythm.mp3", "full.mp3", "rhythm.mp3", "vocals.mp3", "avant que le jour se léve v1.mp3"];
self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(FILES.map(function (f) { return c.add(f).catch(function () {}); }));
  }));
});
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
/* Réseau d'abord (toujours la dernière version), copie locale si la connexion tombe */
self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  url.search = "";
  e.respondWith(fetch(req).then(function (res) {
    if (res.status === 200) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(url.href, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(url.href).then(function (hit) {
      var range = req.headers.get("range");
      if (!hit) return Response.error();
      if (!range) return hit;
      return hit.arrayBuffer().then(function (buf) {
        var m = /bytes=(\d+)-(\d*)/.exec(range), a = m ? +m[1] : 0, z = m && m[2] ? +m[2] : buf.byteLength - 1;
        return new Response(buf.slice(a, z + 1), { status: 206, headers: { "Content-Type": hit.headers.get("Content-Type") || "audio/mpeg", "Content-Range": "bytes " + a + "-" + z + "/" + buf.byteLength } });
      });
    });
  }));
});
