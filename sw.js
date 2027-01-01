// አዲስ ነገር ስትጭን ቁጥሩን ቀይር (v2, v3, v4 ...)
const PREFIX = "ethio-work-";
const CACHE = PREFIX + "v1";
const FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then(async (c) => {
        await c.addAll(["./", "./index.html"]);
        await Promise.allSettled(FILES.map((f) => c.add(f)));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(PREFIX) && k !== CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

// ኢንተርኔት ካለ አዲሱን ያመጣል፤ ከሌለ የተቀመጠውን ያሳያል (offline)
// የስልክ ስቶሬጅ እንዳይሞላ ቪዲዮዎችን፣ Cloudinary እና Firebase ዳታዎችን Cache አያደርግም
self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);

  // GET ያልሆኑ ወይም ከሌላ ዶሜን (Firebase, Cloudinary) የሚመጡ ፋይሎችን እለፋቸው
  if (req.method !== "GET" || url.origin !== self.location.origin) return;

  // ቪዲዮዎችና ትላልቅ ሚዲያዎችን እንዲሁም version/announcement ፋይሎችን Cache አታድርግ
  if (
    req.destination === "video" ||
    url.pathname.match(/\.(mp4|webm|mov|m4v|avi)$/i) ||
    url.pathname.endsWith("/version.json") ||
    url.pathname.endsWith("/announcement.json")
  ) {
    return;
  }

  e.respondWith(
    fetch(req, { cache: "no-cache" })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy)));
        }
        return res;
      })
      .catch(async () => {
        const c = await caches.open(CACHE);
        return (
          (await c.match(req, { ignoreSearch: true })) ||
          (req.mode === "navigate" ? c.match("./index.html") : Response.error())
        );
      })
  );
});
