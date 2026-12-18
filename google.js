// 구글 지도 카드. 구글의 지도 퍼가기 화면을 그대로 보여준다. 목록에 적는 평점은 rating.js에 있다.
// 카드에 평점이 나오려면 폭 400, 높이 300이 넘어야 해서, 좁은 화면에서는 넓게 그린 뒤 통째로 줄인다.
const W = 400, H = 320;
function fit() {
  for (const box of document.querySelectorAll('.gmap')) {
    const f = box.firstElementChild, w = box.clientWidth, k = Math.min(1, w / W), h = Number(box.dataset.h) || H;
    if (f?.tagName !== 'IFRAME' || !w) continue;
    f.style.width = Math.max(W, w) + 'px'; f.style.height = h + 'px'; f.style.transform = `scale(${k})`;
    box.style.height = h * k + 'px';
  }
}
addEventListener('resize', fit);

export function showGoogle(box, query, name) {
  if (!box) return;
  if (!navigator.onLine) { box.innerHTML = '<p class="sub">구글 지도와 평점은 인터넷이 연결되면 나옵니다.</p>'; return; }
  const f = document.createElement('iframe');
  f.title = `${name} 구글 지도와 평점`;
  f.src = 'https://maps.google.com/maps?' + new URLSearchParams({ q: query, hl: 'ko', z: 16, output: 'embed' });
  box.replaceChildren(f);
  fit();
}

// 하루 동선. 장소 이름을 차례로 넘기면 구글이 실제 길과 이동 시간을 그려 준다
const RH = 420;
export function showRoute(slot, groups, name) {
  if (slot.childElementCount) return; // 이미 그려 둔 동선
  for (const g of groups) {
    const box = document.createElement('div'), f = document.createElement('iframe');
    box.className = 'gmap'; box.dataset.h = RH; f.title = `${name} 구글 지도 동선`; f.loading = 'lazy';
    const q = g.length > 1 ? { saddr: g[0].q, daddr: g.slice(1).map((x) => x.q).join(' to:'), dirflg: 'd' } : { q: g[0].q, z: 14 };
    f.src = 'https://maps.google.com/maps?' + new URLSearchParams({ ...q, hl: 'ko', output: 'embed' });
    // 덮개: 누르기 전에는 지도 위에서도 화면을 내리거나 날짜를 넘길 수 있다
    const lid = document.createElement('button');
    lid.className = 'shield'; lid.innerHTML = '<span>눌러서 지도 움직이기</span>';
    lid.onclick = () => { lid.remove(); f.focus(); };
    box.append(f, lid); slot.append(box);
  }
  fit();
}

// 구글 장소 사진(Places API). 구글 약관상 사진은 저장하지 않고 열 때마다 불러온다.
// 키는 공개되므로 구글 클라우드에서 이 사이트 주소와 Places API(New)로만 쓰이게 제한해 둔다.
export const PLACES_KEY = '';
const API = 'https://places.googleapis.com/v1/';
const seen = new Map(); // 이번에 앱을 연 동안만 기억하는 사진 목록
const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

async function photoList(placeId, query) {
  const key = placeId || query;
  if (seen.has(key)) return seen.get(key);
  const head = { 'X-Goog-Api-Key': PLACES_KEY };
  const job = (placeId
    ? fetch(`${API}places/${placeId}?languageCode=ko`, { headers: { ...head, 'X-Goog-FieldMask': 'photos' } }).then((r) => r.ok ? r.json() : {})
    : fetch(`${API}places:searchText`, { method: 'POST', headers: { ...head, 'Content-Type': 'application/json', 'X-Goog-FieldMask': 'places.photos' }, body: JSON.stringify({ textQuery: query, languageCode: 'ko', pageSize: 1 }) }).then((r) => r.ok ? r.json() : {}).then((j) => j.places?.[0] ?? {})
  ).then((j) => (j.photos ?? []).slice(0, 6)).catch(() => []);
  seen.set(key, job);
  return job;
}

// box: 사진을 넣을 자리. 인터넷이 없거나 사진을 못 불러오면 자리째 숨긴다
export async function showPhotos(box, placeId, query, name) {
  if (!box) return;
  box.hidden = true;
  if (!PLACES_KEY || !navigator.onLine) return;
  const list = await photoList(placeId, query);
  if (!list.length || !box.isConnected) return;
  box.innerHTML = `<h3>구글 사진</h3><p class="sub count">손님과 가게가 올린 사진입니다. 인터넷이 될 때만 보입니다.</p><div class="gallery many" tabindex="0" role="group" aria-label="${escHtml(name)} 구글 사진">${list.map((ph) => {
    const a = ph.authorAttributions?.[0];
    return `<figure class="photo"><button class="zoom" data-act="photo" aria-label="${escHtml(name)} 사진 크게 보기"><img src="${API}${ph.name}/media?maxWidthPx=800&key=${PLACES_KEY}" alt="${escHtml(name)} 사진" referrerpolicy="origin"></button><figcaption>사진: ${a ? `<a href="${escHtml(a.uri)}" target="_blank" rel="noopener">${escHtml(a.displayName)}</a>` : '구글 사용자'} · Google</figcaption></figure>`;
  }).join('')}</div>`;
  const imgs = [...box.querySelectorAll('img')];
  let shown = false;
  for (const img of imgs) {
    img.addEventListener('load', () => { if (!shown && navigator.onLine) { shown = true; box.hidden = false; } }, { once: true });
    img.addEventListener('error', () => { img.closest('figure').remove(); if (!box.querySelector('figure')) box.hidden = true; }, { once: true });
  }
}
addEventListener('offline', () => { for (const b of document.querySelectorAll('.gphotos')) b.hidden = true; });
