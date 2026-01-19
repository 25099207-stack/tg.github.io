const CACHE_NAME = "tonegame-v5.12.7";
const CACHE_ASSETS = [
  "/",
  "/index.html",
  "/css/package.min.css",
  "/js/package.min.js",
  "/assets/favicon.png",
  "/assets/cio_logo.svg",
  "/assets/icons/hand_icon.svg"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CACHE_ASSETS))
      .catch(err => console.error("缓存资源失败：", err))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.filter(name => name !== CACHE_NAME)
          .map(name => caches.delete(name))
      );
    }).then(() => clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method === "POST" && event.request.url.endsWith("/share-target/")) {
    event.respondWith(handleShareTarget(event));
    return;
  }

  event.respondWith(
    caches.match(event.request)
      .then(response => {
        return response || fetch(event.request).then(networkResponse => {
          if (event.request.method !== "POST" && networkResponse.ok) {
            caches.open(CACHE_NAME).then(cache => {
              cache.put(event.request, networkResponse.clone());
            });
          }
          return networkResponse;
        }).catch(() => {
          if (event.request.mode === "navigate") {
            return caches.match("/index.html");
          }
        });
      })
  );
});

async function handleShareTarget(event) {
  try {
    const formData = await event.request.formData();
    const files = formData.getAll("media");
    const client = await self.clients.get(event.resultingClientId || event.clientId);
    if (client) {
      client.postMessage({ type: "SHARED_FILES", files: files });
    }
  } catch (err) {
    console.error("处理分享文件失败：", err);
  }
  return Response.redirect("/", 303);
}