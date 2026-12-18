// 지도와 이동 시간. Leaflet(vendor/leaflet.js)은 전역 L로 들어온다.
import { COORD, LEGS, BASE } from './geo.js';

export const coordOf = (p) => p?.ll ?? (p?.id ? COORD[p.id] : null) ?? null;

export function straightKm(a, b) {
  const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r;
  return Math.hypot(x, y) * 6371;
}
// 두 장소 사이 이동. 걷는 속도는 부모님 걸음에 맞춰 시속 3km로 잡는다.
const GATE = { vinHarbour: 'vinwonders' }; // 섬 안의 장소는 육지 케이블카 탑승장까지로 계산한다
export const gate = (p) => GATE[p?.id] ? { id: GATE[p.id] } : p;
// 차를 타는 데 드는 시간(분). 그랩은 불러서 오기까지 10분으로 넉넉히 잡고, 미리 예약하거나 대기시킨 차는 5명이 타는 5분만 잡는다.
// 실제 대기는 시간과 장소에 따라 다르다
export const GRAB_WAIT = 10, BOARD = 5;
const BOOKED = new Set(['dad', 'cxr', 'bana', 'linhUng', 'yangBay', 'alma']);
const inHoian = (p) => coordOf(p)[0] < 15.93 && coordOf(p)[0] > 15.8; // 다낭과 호이안 사이는 왕복 차량을 예약한다
export function legBetween(a, b) {
  a = gate(a); b = gate(b);
  const ca = coordOf(a), cb = coordOf(b);
  if (!ca || !cb || straightKm(ca, cb) < 0.06) return null;
  let km = straightKm(ca, cb) * 1.35, min = Math.max(3, Math.round(km / 25 * 60));
  if (km > 80) return null; // 비행기 구간
  const table = !a.ll && !b.ll && Object.values(LEGS).find((t) => t.ids.includes(a.id) && t.ids.includes(b.id));
  if (table) { const i = table.ids.indexOf(a.id), j = table.ids.indexOf(b.id); min = Math.max(3, table.min[i][j]); km = table.km[i][j] / 10; }
  const direct = straightKm(ca, cb) * 1.25;
  // 호이안 구시가 안에는 차가 다니지 않는다
  if (direct <= (inHoian(a) && inHoian(b) ? 1.1 : 0.7)) return { walk: true, min: Math.max(2, Math.round(direct / 3 * 60)), km: direct };
  const booked = BOOKED.has(a.id) || BOOKED.has(b.id) || inHoian(a) !== inHoian(b), wait = booked ? BOARD : GRAB_WAIT;
  const ride = b.ride && a.id !== b.id ? b.ride : 0; // 산 위로 올라가는 케이블카
  return { walk: false, min: min + wait + ride, drive: min, wait, ride, booked, km };
}

const decode = (a) => { const out = []; let y = 0, x = 0; for (let i = 0; i < a.length; i += 2) { y += a[i]; x += a[i + 1]; out.push([y / 1e5, x / 1e5]); } return out; };

let map, layer, me, el, tiles;
function create() {
  el = document.createElement('div');
  el.className = 'map'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', '지도');
  // 휴대폰에서는 한 손가락으로 화면을 내리고, 지도는 두 손가락으로만 움직인다
  const touch = matchMedia('(pointer: coarse)').matches;
  map = L.map(el, { zoomControl: true, minZoom: 9, maxZoom: 18, zoomSnap: 0.5, fadeAnimation: false, dragging: !touch });
  if (touch) {
    const hint = document.createElement('p');
    hint.className = 'maphint'; hint.textContent = '지도는 두 손가락으로 움직이세요';
    el.append(hint);
    let timer;
    el.addEventListener('touchmove', (ev) => {
      if (ev.touches.length !== 1) { hint.classList.remove('on'); return; }
      hint.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => hint.classList.remove('on'), 1200);
    }, { passive: true });
  }
  map.attributionControl.setPrefix(false);
  // 맨 아래에 간단 지도를 깔아 두고, 인터넷이 되면 상세 지도가 그 위를 덮는다
  map.createPane('base').style.zIndex = 150;
  const renderer = L.canvas({ pane: 'base', padding: 0.4 }), o = { renderer, pane: 'base', interactive: false };
  const poly = (list, color) => list.forEach((p) => L.polygon(decode(p), { ...o, stroke: false, fillColor: color, fillOpacity: 1 }).addTo(map));
  poly(BASE.sea, '#b9dbe6'); poly(BASE.land, '#f1f0e9'); poly(BASE.water, '#b9dbe6');
  L.polyline(BASE.minor.map(decode), { ...o, color: '#d3cfbf', weight: 1.5 }).addTo(map);
  L.polyline(BASE.major.map(decode), { ...o, color: '#e3b95b', weight: 2.5 }).addTo(map);
  tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, crossOrigin: true, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(map);
  const note = (on) => el.classList.toggle('simple', on);
  tiles.on('tileerror', () => note(true)); tiles.on('tileload', () => note(false));
  layer = L.layerGroup().addTo(map);
}

let shown = '';
// slot: 지도를 넣을 자리, points: [{ll, text, cls, name, onClick}], lines: 이동 구간, key가 같으면 보던 위치를 유지한다
export function showMap(slot, points, { lines = [], key = '' } = {}) {
  if (!slot || !window.L) { if (slot) slot.textContent = '지도를 불러오지 못했습니다.'; return; }
  if (!map) create();
  slot.append(el);
  map.invalidateSize({ animate: false });
  layer.clearLayers();
  if (lines.length) L.polyline(lines, { color: '#0b4f47', weight: 3, opacity: .85, dashArray: '1 7', interactive: false }).addTo(layer);
  for (const p of points) {
    L.marker(p.ll, { icon: L.divIcon({ className: 'pin ' + p.cls, html: `<span>${p.text}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] }), title: p.name, alt: p.name, keyboard: true, riseOnHover: true })
      .on('click', p.onClick).addTo(layer);
  }
  if (key !== shown) {
    shown = key;
    if (points.length) map.fitBounds(L.latLngBounds(points.map((p) => p.ll)), { padding: [34, 34], maxZoom: 16, animate: false });
  }
}
// 한 곳을 크게 보고 이름표를 단다
let tip;
export function focusOn(ll, name) {
  if (!map) return;
  map.setView(ll, 17, { animate: false });
  const t = document.createElement('b'); t.textContent = name;
  tip?.remove();
  tip = L.tooltip({ permanent: true, direction: 'top', offset: [0, -16] }).setLatLng(ll).setContent(t).addTo(layer);
}
export function locate(onFail) {
  if (!map) return;
  map.off('locationfound locationerror');
  map.on('locationfound', (e) => {
    me?.remove();
    me = L.circleMarker(e.latlng, { radius: 9, color: '#fff', weight: 3, fillColor: '#1769d1', fillOpacity: 1 }).addTo(map).bindTooltip('내 위치');
    map.setView(e.latlng, 15);
  });
  map.on('locationerror', onFail);
  map.locate({ enableHighAccuracy: true, timeout: 12000 });
}
