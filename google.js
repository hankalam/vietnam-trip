// 구글 평점과 사진. 구글 약관상 값을 저장할 수 없어, 상세 화면을 열 때마다 구글 공식 부품(Places UI Kit)으로 불러온다.
// 키는 구글 콘솔에서 '웹사이트: https://hankalam.github.io'와 'Maps JavaScript API, Places UI Kit'으로 제한한 것만 넣는다.
export const GOOGLE_KEY = '';

let loading;
function library() {
  loading ??= new Promise((ok, fail) => {
    window.gmReady = () => google.maps.importLibrary('places').then(ok, fail);
    const s = document.createElement('script');
    s.src = 'https://maps.googleapis.com/maps/api/js?' + new URLSearchParams({ key: GOOGLE_KEY, v: 'weekly', libraries: 'places', loading: 'async', language: 'ko', callback: 'gmReady' });
    s.onerror = () => { s.remove(); fail(new Error('구글에 연결하지 못함')); };
    document.head.append(s);
  }).catch((e) => { loading = null; throw e; });
  return loading;
}

const OFFLINE = '구글 평점은 인터넷이 연결되면 나옵니다.';
const FAILED = '구글 평점을 불러오지 못했습니다. 아래 구글 지도 버튼으로 확인하세요.';

// slot 안에 구글 카드를 그린다. at은 [위도, 경도]로, 이름이 같은 다른 지점이 나오지 않게 한다.
export async function showRating(slot, query, at) {
  const say = (m) => { if (slot.isConnected) slot.innerHTML = `<p class="sub">${m}</p>`; };
  if (!navigator.onLine) return say(OFFLINE);
  say('구글 평점을 불러오는 중입니다.');
  try {
    await library();
    if (!slot.isConnected) return;
    const box = document.createElement('div');
    box.innerHTML = `<gmp-place-search orientation="vertical">
      <template slot="details-item"><gmp-place-media lightbox-preferred></gmp-place-media><gmp-place-name></gmp-place-name><gmp-place-rating></gmp-place-rating><gmp-place-open-now-status></gmp-place-open-now-status></template>
      <gmp-place-attribution></gmp-place-attribution>
      <gmp-place-text-search-request max-result-count="1"></gmp-place-text-search-request></gmp-place-search>`;
    const el = box.firstElementChild, req = el.querySelector('gmp-place-text-search-request');
    const late = setTimeout(() => say(FAILED), 12000);
    el.addEventListener('gmp-load', () => { clearTimeout(late); slot.querySelector('.sub')?.remove(); if (!el.places?.length) say('구글에서 이 장소를 찾지 못했습니다.'); });
    el.addEventListener('gmp-error', () => { clearTimeout(late); say(FAILED); });
    slot.append(el);
    if (at) req.locationBias = { lat: at[0], lng: at[1] };
    req.textQuery = query;
  } catch { say(FAILED); }
}
