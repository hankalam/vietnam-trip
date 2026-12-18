// 파일을 고쳐 다시 올릴 때 버전 숫자를 올리면 휴대폰의 앱도 갱신된다.
const CACHE = 'vietnam-trip-v45';
// 한 번 본 지도 조각은 보관해 두고 데이터가 없을 때 다시 쓴다
const TILES = 'vietnam-trip-tiles', TILE_MAX = 800;
const FILES = ['./', 'index.html', 'styles.css', 'app.js', 'data.js', 'places.js', 'dok.js', 'geo.js', 'map.js', 'photos.js', 'rating.js', 'google.js', 'share.js', 'weather.js', 'download.js', 'voice/vi-1.json', 'vendor/leaflet.js', 'vendor/leaflet.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
// 사진은 따로 보관해 앱을 갱신해도 다시 받지 않는다. 사진을 바꿀 때는 파일 이름도 바꾼다.
const PHOTO_CACHE = 'vietnam-trip-photos';
const PHOTOS = ['bana-4', 'banacable-2', 'french-1', 'banapagoda-4', 'marble-1', 'marblecave-0', 'marblecave-3', 'marble-5', 'cham-6', 'cham-7', 'cham-1', 'cham-5', 'myKhe-1', 'myKhe-7', 'myKhe-0', 'hanMarket-1', 'hanMarket-3', 'conMarket-0', 'conMarket-5', 'conMarket-4', 'novotelDn-1', 'novotelDn-0', 'dragonfire-5', 'dragonfire-0', 'hoian-4', 'hoian-6', 'phucKien-0', 'phucKien-2', 'phucKien-3', 'phucKien-6', 'tanKy-0', 'tanKy-1', 'phungHung-3', 'phungHung-0', 'boat-1', 'haboat-2', 'haboat-0', 'haNight-0', 'halantern-4', 'halantern-1', 'haMarket-5', 'morningGlory-0', 'morningGlory-2', 'morningGlory-3', 'morningGlory-6', 'ponagar-5', 'ntChurch-1', 'ntChurch-3', 'ntChurch-6', 'ntChurch-5', 'longson-4', 'longson-2', 'longson-5', 'tower-4', 'honchong-6', 'vinpark-5', 'vinwonders-4', 'vinpark-0', 'vinisland-2', 'vinwonders-3', 'vinHarbour-1', 'yangBay-1', 'yangBay-0', 'yangBay-4', 'alma-2', 'alma-1', 'alma-0', 'ocean-6', 'ocean-0', 'damMarket-7', 'damMarket-2', 'damMarket-1', 'sheraton-0', 'intercon-0', 'intercon-1', 'novnt-0', 'dnChurch-2', 'dnChurch-4', 'linhUng-1', 'linhUng-3', 'cxr-0', 'cxr-1', 'miquang-0', 'clay-0', 'springroll-1', 'bunchaca-4', 'bunchaca-0', 'lobster-1', 'prawn-1', 'duckp-4', 'coco-0', 'icedcoffee-5', 'egg-6', 'whiterose-0', 'springroll-0', 'caolau-0', 'whiterose-1', 'bmi-1', 'nemnuong-0', 'friedrice-0', 'seafoodnt-0', 'pho-4', 'pho-6', 'massage-0', 'mud-0', 'lottem-0', 'icn-0', 'icn-4', 'bana-5', 'french-0', 'french-2', 'banapagoda-0', 'banacable-1', 'vinisland-3', 'vinHarbour-6', 'p-church-b', 'p-church-d', 'p-lady-b', 'p-lady-c', 'p-dragon-a', 'p-bana-a', 'p-bana-b', 'p-marble-a', 'p-marble-b', 'p-marble-c', 'p-marble-d', 'p-marble-e', 'p-cham-a', 'p-cham-b', 'p-cham-c', 'p-cham-d', 'p-mykhe-a', 'p-mykhe-b', 'p-mykhe-d', 'p-han-a', 'p-han-b', 'p-han-c', 'p-han-d', 'p-con-a', 'p-con-b', 'p-con-c', 'p-novo-a', 'p-novo-b', 'p-bridge-a', 'p-bridge-b', 'p-bridge-c', 'p-phuc-a', 'p-phuc-b', 'p-phuc-c', 'p-phuc-d', 'p-tanky-a', 'p-boat-a', 'p-boat-c', 'p-night-a', 'p-hamk-a', 'p-hamk-b', 'p-hamk-c', 'p-hamk-d', 'p-mg-b', 'p-mg-c', 'p-phuong-a', 'p-phuong-b', 'p-phuong-c', 'p-phuong-d', 'p-tea-a', 'p-tea-b', 'p-coco-a', 'p-coco-b', 'p-coco-c', 'p-po-d', 'p-ntch-a', 'p-ntch-b', 'p-ntch-c', 'p-ntch-d', 'p-ls-a', 'p-ls-c', 'p-ls-d', 'p-prom-a', 'p-prom-b', 'p-prom-c', 'p-prom-d', 'p-hon-b', 'p-hon-c', 'p-hon-d', 'p-vin-a', 'p-vinh-a', 'p-vinh-b', 'p-dam-a', 'p-dam-b', 'p-dam-c', 'p-dam-d', 'p-yersin-a', 'p-yersin-b', 'p-yersin-c', 'p-oc-a', 'p-oc-b', 'p-vinw-b', 'p-sher-a', 'p-lottein-a', 'p-lottein-b', 'p-fruit-a', 'p-ntmk-a', 'p-ntmk-b', 'p-cong-a', 'p-cong-b', 'p-cong-c', 'f-mq-b', 'f-bx-b', 'f-cao-a', 'f-cao-b', 'f-cao-c', 'f-cao-d', 'f-ca-b', 'f-nem-a', 'f-nem-b', 'f-nem-c', 'f-egg-c', 'f-ice-a', 'f-ice-b', 'f-ice-c', 'f-sea-a', 'f-sea-b', 'f-sea-c', 'f-sea-d', 'f-sea-e', 'f-bc-b', 'f-ps-a', 'f-ps-b', 'f-gr-c', 'f-fr-b', 'f-cg-a', 'f-cg-b', 'f-com-b', 'f-cha-a', 'f-cha-b', 'f-goi-a', 'f-rau-a', 'f-won-a', 'f-won-b', 'f-vit-a', 'f-vit-b', 'f-su-a', 'f-su-c', 'f-su-d', 'f-sm-b', 'f-sm-c', 'f-sm-d', 'f-sp-b', 'q-db-3', 'q-db-4', 'q-db-11', 'q-db-10', 'q-dn-32', 'q-dn-35', 'q-dn-34', 'q-mk-1', 'q-lu-0', 'q-lu-7', 'q-lu-1', 'q-bn-1', 'q-bn-39', 'q-dn-6', 'q-dn-37', 'q-dn-26', 'q-dn-27', 'q-dn-28', 'q-ha-9', 'q-ha-4', 'q-ha-12', 'q-ha-46', 'q-ha-2', 'q-ha-47', 'q-ha-5', 'q-ha-19', 'q-ha-23', 'q-ha-28', 'q-ha-42', 'q-nt-17', 'q-nt-34', 'q-nt-26', 'q-nt-15', 'q-nt-20', 'q-nt-27', 'q-ls-0', 'q-nt-0', 'q-nt-21', 'q-nt-11', 'q-hc-22', 'q-hc-23', 'q-hc-24', 'q-nt-8', 'q-vp-8', 'q-nt-9', 'q-vp-7', 'q-vf-17', 'q-pu-1', 'q-pu-0', 'q-pu-5', 'q-mq-0', 'q-mq-4', 'q-mr-3', 'q-bc-21', 'q-bc-12', 'q-bx-19', 'q-bx-0', 'q-bx-15', 'q-bx-16', 'q-go-2', 'q-go-1', 'q-cf-2', 'q-vc-0', 'q-cf-27', 'q-eg-6', 'q-eg-1', 'q-eg-5', 'q-bm-0', 'q-ne-1', 'q-ct-1', 'q-ph-36', 'q-ph-7', 'q-ph-8', 'q-mz-22', 'q-mz-12', 'q-mz-1', 'q-sv-3', 'q-sv-2', 'q-gy-22', 'q-av-11', 'q-eb-2', 'q-eb-1', 'q-su-2', 'q-mg-0'].map((n) => `img/${n}.webp`);
async function keepPhotos() {
  const c = await caches.open(PHOTO_CACHE), want = new Set(PHOTOS.map((f) => new URL(f, location).href)), have = new Set();
  for (const r of await c.keys()) if (want.has(r.url)) have.add(r.url); else await c.delete(r);
  const left = [...want].filter((u) => !have.has(u));
  // 몇 장 실패해도 앱 설치는 막지 않는다. 못 받은 사진은 화면에서 볼 때 저장된다
  await Promise.all([0, 1, 2, 3, 4, 5].map(async () => { while (left.length) await c.add(left.pop()).catch(() => {}); }));
}
async function photo(request) {
  const c = await caches.open(PHOTO_CACHE), hit = await c.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) await c.put(request, res.clone());
  return res;
}

self.addEventListener('install', (e) => e.waitUntil(
  caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(keepPhotos).then(() => self.skipWaiting())));

self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('vietnam-trip-') && k !== CACHE && k !== TILES && k !== PHOTO_CACHE).map((k) => caches.delete(k))))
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
  if (e.request.method === 'GET' && PHOTOS.some((f) => new URL(f, location).href === e.request.url)) { e.respondWith(photo(e.request)); return; }
  if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(respond(e.request));
});
