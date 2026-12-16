// 파일을 고쳐 다시 올릴 때 버전 숫자를 올리면 휴대폰의 앱도 갱신된다.
const CACHE = 'vietnam-trip-v2';
// 한 번 본 지도 조각은 보관해 두고 데이터가 없을 때 다시 쓴다
const TILES = 'vietnam-trip-tiles', TILE_MAX = 800;
const FILES = ['./', 'index.html', 'styles.css', 'app.js', 'data.js', 'places.js', 'geo.js', 'map.js', 'vendor/leaflet.js', 'vendor/leaflet.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => e.waitUntil(
  caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));

self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('vietnam-trip-') && k !== CACHE && k !== TILES).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())));

async function respond(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  if (request.mode === 'navigate') return (await cache.match('index.html')) ?? fetch(request);
  return fetch(request);
}
async function tile(request) {
  const cache = await caches.open(TILES), hit = await cache.match(request);
  if (hit && Date.now() - Date.parse(hit.headers.get('date') ?? 0) < 14 * 864e5) return hit;
  try {
    const res = await fetch(request);
    if (res.ok) {
      await cache.put(request, res.clone());
      const keys = await cache.keys();
      await Promise.all(keys.slice(0, Math.max(0, keys.length - TILE_MAX)).map((k) => cache.delete(k)));
    }
    return res;
  } catch (err) { if (hit) return hit; throw err; }
}
self.addEventListener('fetch', (e) => {
  if (e.request.method === 'GET' && new URL(e.request.url).hostname === 'tile.openstreetmap.org') { e.respondWith(tile(e.request)); return; }
  if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(respond(e.request));
});
