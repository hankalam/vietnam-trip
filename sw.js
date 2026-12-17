// 파일을 고쳐 다시 올릴 때 버전 숫자를 올리면 휴대폰의 앱도 갱신된다.
const CACHE = 'vietnam-trip-v32';
// 한 번 본 지도 조각은 보관해 두고 데이터가 없을 때 다시 쓴다
const TILES = 'vietnam-trip-tiles', TILE_MAX = 800;
const FILES = ['./', 'index.html', 'styles.css', 'app.js', 'data.js', 'places.js', 'geo.js', 'map.js', 'photos.js', 'rating.js', 'google.js', 'share.js', 'weather.js', 'download.js', 'vendor/leaflet.js', 'vendor/leaflet.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
// 사진은 따로 보관해 앱을 갱신해도 다시 받지 않는다. 사진을 바꿀 때는 파일 이름도 바꾼다.
const PHOTO_CACHE = 'vietnam-trip-photos';
const PHOTOS = ['bana-4', 'banacable-2', 'french-4', 'french-1', 'banapagoda-4', 'marble-1', 'marblecave-0', 'marblecave-3', 'marble-5', 'cham-6', 'cham-7', 'cham-1', 'cham-5', 'myKhe-1', 'myKhe-7', 'myKhe-0', 'hanMarket-1', 'hanMarket-3', 'hanMarket-2', 'conMarket-0', 'conMarket-5', 'conMarket-4', 'novotelDn-1', 'novotelDn-0', 'dragonfire-5', 'dragon-0', 'dragonfire-0', 'dragon-7', 'hoian-4', 'hoian-6', 'oldtown-4', 'oldtown-2', 'phucKien-0', 'phucKien-2', 'phucKien-3', 'phucKien-6', 'tanKy-0', 'tanKy-1', 'phungHung-3', 'phungHung-0', 'boat-1', 'haboat-2', 'haboat-0', 'haNight-0', 'halantern-4', 'halantern-1', 'haMarket-0', 'haMarket-2', 'haMarket-5', 'morningGlory-0', 'morningGlory-2', 'morningGlory-3', 'morningGlory-6', 'ponagar-2', 'hotspring-3', 'hotspring-5', 'ponagar-5', 'ntChurch-1', 'ntChurch-3', 'ntChurch-6', 'ntChurch-5', 'longson-4', 'longson-2', 'longson-5', 'tower-4', 'ntbeach-5', 'promenade-1', 'ntbeach-6', 'honchong-1', 'honchong-6', 'honchong-3', 'vinpark-5', 'vinwonders-4', 'vinpark-0', 'vinisland-2', 'vinwonders-3', 'vinpark-2', 'vinHarbour-1', 'yangBay-1', 'yangBay-0', 'yangBay-4', 'alma-2', 'alma-1', 'alma-0', 'ocean-6', 'ocean-0', 'damMarket-7', 'damMarket-2', 'damMarket-1', 'sheraton-0', 'intercon-0', 'intercon-1', 'novnt-0', 'dnChurch-2', 'dnChurch-6', 'dnChurch-4', 'ladybuddha-0', 'linhUng-1', 'linhUng-6', 'linhUng-3', 'vnav-1', 'vnav-6', 'cxr-0', 'cxr-1', 'miquang-0', 'miquang-2', 'clay-0', 'morning-6', 'springroll-1', 'bunchaca-4', 'bunchaca-0', 'banhxeo-3', 'bunchaca-5', 'goi-0', 'banhxeo-6', 'lobster-1', 'prawn-1', 'duckp-4', 'coco-0', 'icedcoffee-0', 'egg-0', 'icedcoffee-5', 'egg-6', 'salt-3', 'whiterose-0', 'springroll-0', 'caolau-0', 'whiterose-1', 'bmi-0', 'bmi-1', 'icedcoffee-1', 'nemnuong-0', 'friedrice-0', 'seafoodnt-0', 'pho-4', 'pho-6', 'massage-0', 'mud-0', 'lottem-0', 'icn-0', 'icn-4', 'bana-5', 'banacable-0', 'french-0', 'french-2', 'banapagoda-0', 'banacable-1', 'vinisland-3', 'vinHarbour-6', 'p-church-a', 'p-church-b', 'p-church-c', 'p-church-d', 'p-lady-a', 'p-lady-b', 'p-lady-c', 'p-dragon-a', 'p-dragon-b', 'p-dragon-c', 'p-dragon-d', 'p-dragon-e', 'p-bana-a', 'p-bana-b', 'p-marble-a', 'p-marble-b', 'p-marble-c', 'p-marble-d', 'p-marble-e', 'p-cham-a', 'p-cham-b', 'p-cham-c', 'p-cham-d', 'p-mykhe-a', 'p-mykhe-b', 'p-mykhe-c', 'p-mykhe-d', 'p-han-a', 'p-han-b', 'p-han-c', 'p-han-d', 'p-con-a', 'p-con-b', 'p-con-c', 'p-novo-a', 'p-novo-b', 'p-novo-c', 'p-bridge-a', 'p-bridge-b', 'p-bridge-c', 'p-bridge-d', 'p-phuc-a', 'p-phuc-b', 'p-phuc-c', 'p-phuc-d', 'p-tanky-a', 'p-boat-a', 'p-boat-b', 'p-boat-c', 'p-boat-d', 'p-night-a', 'p-night-b', 'p-night-c', 'p-night-d', 'p-hamk-a', 'p-hamk-b', 'p-hamk-c', 'p-hamk-d', 'p-mg-b', 'p-mg-c', 'p-phuong-a', 'p-phuong-b', 'p-phuong-c', 'p-phuong-d', 'p-tea-a', 'p-tea-b', 'p-faifo-a', 'p-coco-a', 'p-coco-b', 'p-coco-c', 'p-po-a', 'p-po-b', 'p-po-c', 'p-po-d', 'p-ntch-a', 'p-ntch-b', 'p-ntch-c', 'p-ntch-d', 'p-ls-a', 'p-ls-b', 'p-ls-c', 'p-ls-d', 'p-prom-a', 'p-prom-b', 'p-prom-c', 'p-prom-d', 'p-hon-a', 'p-hon-b', 'p-hon-c', 'p-hon-d', 'p-vin-a', 'p-vinh-a', 'p-vinh-b', 'p-vinh-c', 'p-dam-a', 'p-dam-b', 'p-dam-c', 'p-dam-d', 'p-yersin-a', 'p-yersin-b', 'p-yersin-c', 'p-oc-a', 'p-oc-b', 'p-vinw-a', 'p-vinw-b', 'p-vinw-c', 'p-sher-a', 'p-pup-a', 'p-pup-b', 'p-pup-c', 'p-lottein-a', 'p-lottein-b', 'p-fruit-a', 'p-ntmk-a', 'p-ntmk-b', 'p-cong-a', 'p-cong-b', 'p-cong-c', 'f-mq-a', 'f-mq-b', 'f-bx-a', 'f-bx-b', 'f-bx-c', 'f-cao-a', 'f-cao-b', 'f-cao-c', 'f-cao-d', 'f-ca-b', 'f-nem-a', 'f-nem-b', 'f-nem-c', 'f-nem-d', 'f-pho-a', 'f-pho-b', 'f-pho-c', 'f-egg-a', 'f-egg-b', 'f-egg-c', 'f-ice-a', 'f-ice-b', 'f-ice-c', 'f-sea-a', 'f-sea-b', 'f-sea-c', 'f-sea-d', 'f-sea-e', 'f-bc-a', 'f-bc-b', 'f-pz-a', 'f-pz-b', 'f-pz-c', 'f-ps-a', 'f-ps-b', 'f-gr-a', 'f-gr-b', 'f-gr-c', 'f-gr-d', 'f-br-a', 'f-br-b', 'f-br-c', 'f-fr-b', 'f-cg-a', 'f-cg-b', 'f-com-a', 'f-com-b', 'f-cha-a', 'f-cha-b', 'f-goi-a', 'f-goi-b', 'f-rau-a', 'f-won-a', 'f-won-b', 'f-vit-a', 'f-vit-b', 'f-su-a', 'f-su-b', 'f-su-c', 'f-su-d', 'f-sm-a', 'f-sm-b', 'f-sm-c', 'f-sm-d', 'f-sp-b'].map((n) => `img/${n}.webp`);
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
