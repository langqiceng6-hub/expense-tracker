const CACHE_NAME = "expense-tracker-pwa-v1";
const PRECACHE_URLS = [
  "/expense-tracker/",
  "/expense-tracker/index.html",
  "/expense-tracker/manifest.json",
  "/expense-tracker/icons/icon-192.png",
  "/expense-tracker/icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_URLS).catch(() => {
        // 若圖示尚未上傳完成，不阻斷 Service Worker 安裝
        return Promise.resolve();
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // 只快取同網域 /expense-tracker/ 範圍內的資源
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith("/expense-tracker/")) return;

  // 頁面導覽 (HTML)：網路優先，斷網時才讀快取
  if (req.mode === "navigate" || url.pathname.endsWith(".html") || url.pathname === "/expense-tracker/") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match("/expense-tracker/index.html")))
    );
    return;
  }

  // manifest / PNG 圖示等靜態資源：快取優先，沒有才抓網路並寫入快取
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
