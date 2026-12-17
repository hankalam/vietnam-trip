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
