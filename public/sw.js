// Cache versiyasini yangilang - bu service worker ni qayta aktiv qiladi
const CACHE_NAME = "express-gen-cache-v2";
const urlsToCache = [
  "/",
  "./index.html",
  "./manifest.json",
  "./icons/icon192.png",
  "./icons/icon512.png",
  // CSS va JS fayllarni cache dan chiqardik - ular har doim network dan yuklanadi
];

self.addEventListener("install", (event) => {
  // Service Worker ni darhol aktivlashtirish
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(urlsToCache))
  );
});

self.addEventListener("activate", (event) => {
  // Eski cache larni o'chirish
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => {
              console.log("Eski cache o'chirildi:", key);
              return caches.delete(key);
            })
        )
      )
      .then(() => {
        // Barcha client larni yangilash
        return self.clients.claim();
      })
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // CSS va JS fayllar uchun Network-First strategiyasi (development uchun)
  if (
    url.pathname.endsWith(".css") ||
    url.pathname.endsWith(".js") ||
    url.pathname.includes("/api/")
  ) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // Muvaffaqiyatli bo'lsa, cache ga saqlash
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
          return response;
        })
        .catch(() => {
          // Network ishlamasa, cache dan olish
          return caches.match(event.request);
        })
    );
    return;
  }

  // Boshqa fayllar uchun Cache-First strategiyasi
  event.respondWith(
    caches
      .match(event.request)
      .then((cachedResponse) => cachedResponse || fetch(event.request))
  );
});
