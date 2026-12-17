// 날씨 예보(Open-Meteo, 열쇠 없음). 도시 좌표만 보내고, 받은 예보는 휴대폰에 저장해 인터넷이 없어도 보여준다.
const KEY = 'vietnam-trip-weather', SPOTS = { dn: [16.06, 108.22], nt: [12.24, 109.19], bana: [15.998, 107.988] };
export const SPOT_NAME = { dn: '다낭·호이안', nt: '나트랑', bana: '바나힐 산 위' };
let saved = null;
try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* 저장된 예보 없음 */ }
const word = (c) => c <= 1 ? '맑음' : c === 2 ? '구름 조금' : c === 3 ? '흐림' : c <= 48 ? '안개' : c <= 57 ? '이슬비' : c <= 67 ? '비' : c <= 77 ? '눈' : c <= 82 ? '소나기' : '천둥과 비';
export function forecast(spot, date) {
  const d = saved?.spots?.[spot], i = d?.time?.indexOf(date) ?? -1;
  if (i < 0 || !Number.isFinite(d.temperature_2m_max?.[i])) return null;
  return { text: word(d.weather_code[i]), hi: Math.round(d.temperature_2m_max[i]), lo: Math.round(d.temperature_2m_min[i]), rain: Number(d.precipitation_probability_max[i]) || 0 };
}
export const forecastAt = () => saved?.at ?? 0;
let busy = false;
export async function loadWeather(done) {
  if (busy || !navigator.onLine || Date.now() - forecastAt() < 3 * 36e5) return;
  busy = true;
  try {
    const names = Object.keys(SPOTS), at = (i) => names.map((n) => SPOTS[n][i]).join();
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${at(0)}&longitude=${at(1)}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FHo_Chi_Minh&forecast_days=16`);
    if (!res.ok) throw new Error(res.status);
    const list = await res.json();
    saved = { at: Date.now(), spots: Object.fromEntries(names.map((n, i) => [n, list[i].daily])) };
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* 저장소를 쓸 수 없음 */ }
    done();
  } catch { /* 다음에 다시 받는다 */ } finally { busy = false; }
}
// 100동이 몇 원인지
export async function marketRate() {
  const res = await fetch('https://open.er-api.com/v6/latest/VND'), r = (await res.json()).rates?.KRW * 100;
  if (!(r > 1 && r < 20)) throw new Error('환율 오류');
  return Math.round(r * 100) / 100;
}
