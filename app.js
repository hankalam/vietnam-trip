import { CHECKED_AT, DAYS, BOOKINGS, CHECKS, LEAD, FORBIDDEN, PHRASES, CONTACTS, HOSPITALS, GUIDE } from './data.js';
import { GOOGLE_NAME, PLACES, PLACE_CATS, AREAS } from './places.js';
import { IMAGES, PHOTOS, ITEM_PHOTOS } from './photos.js';
import { showGoogle, showRoute } from './google.js';
import { coordOf, legBetween, gate, straightKm, showMap, focusOn, locate } from './map.js';

const KEY = 'vietnam-trip-v2', OLD_KEY = 'vietnam-trip-v1';
const WALK = ['거의 안 걸음', '조금 걸음', '보통 걸음', '많이 걸음'];
const CATS = ['식비', '교통', '숙소', '관광', '쇼핑', '기타'];
const KINDS = ['관광', '식사', '이동', '휴식', '숙소', '항공', '쇼핑'];
const TABS = [['today', '오늘'], ['plan', '일정'], ['map', '지도'], ['money', '경비'], ['more', '더보기']];
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const clone = (v) => JSON.parse(JSON.stringify(v));
const uid = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------- 저장 ----------
// 각자 챙길 것을 따로 체크하는 다섯 사람. 이름은 휴대폰에서 바꾼다
const NAMES = ['대표', '가족 1', '가족 2', '가족 3', '가족 4'];
const fresh = () => ({
  v: 2, days: clone(DAYS), bookings: clone(BOOKINGS), checks: {}, done: {}, expenses: [],
  rate: 5.5, people: 5, party: 5, size: 0, names: clone(NAMES), packs: NAMES.map(() => ({})), me: null,
});
const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const validTime = (t) => t === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const validDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d);
function valid(s) {
  return isObj(s) && s.v === 2 && isObj(s.checks) && isObj(s.done)
    && Array.isArray(s.days) && s.days.length === DAYS.length
    && s.days.every((d, i) => isObj(d) && d.date === DAYS[i].date && Array.isArray(d.items)
      && d.items.every((x) => isObj(x) && typeof x.id === 'string' && validTime(x.time)))
    && Array.isArray(s.bookings) && s.bookings.every((b) => isObj(b) && typeof b.id === 'string' && validTime(b.time) && validDate(b.date))
    && Array.isArray(s.expenses) && s.expenses.every((e) => isObj(e) && Number.isFinite(e.amount) && e.amount > 0 && validDate(e.date))
    && Number.isFinite(s.rate) && s.rate > 0 && Number.isFinite(s.people) && s.people >= 1;
}
// 첫 버전 기록: 예약, 경비, 준비물과 직접 추가한 일정은 옮기고 기본 일정은 새 초안을 쓴다
function upgrade(s) {
  if (!isObj(s) || s.v !== 1 || !Array.isArray(s.days)) return s;
  const n = { ...fresh(), bookings: s.bookings, checks: s.checks, expenses: s.expenses, rate: s.rate, people: s.people, size: s.size };
  for (const d of s.days) for (const x of d?.items ?? []) if (String(x?.id).startsWith('u')) n.days.find((y) => y.date === d.date)?.items.push({ dur: 60, ...x });
  return n;
}
// 인원 초기값이 3명이던 기록을 실제 인원으로 한 번만 바꾼다
// 문을 닫은 것으로 보여 뺀 곳을 저장된 일정에서도 바꾼다
const GONE = { lanterns: 'anThoiNt', rainforest: 'congNt' };
const party = (s) => {
  for (const x of s.days.flatMap((d) => d.items)) {
    if (GONE[x.p]) x.p = GONE[x.p];
    if (x.opts) x.opts = [...new Set(x.opts.map((o) => GONE[o] ?? o))];
  }
  // 한 사람분으로 저장하던 '각자' 체크는 첫 번째 사람에게 옮긴다
  if (!Array.isArray(s.packs) || s.packs.length !== NAMES.length || !s.packs.every(isObj)) {
    s.packs = NAMES.map(() => ({}));
    for (const [id] of CHECKS.flatMap((g) => g.items)) if (!LEAD.has(id) && s.checks[id]) { s.packs[0][id] = true; delete s.checks[id]; }
  }
  if (!Array.isArray(s.names)) s.names = [];
  s.names = NAMES.map((n, i) => typeof s.names[i] === 'string' && s.names[i].trim() ? s.names[i].trim().slice(0, 12) : n);
  if (s.names[0] === '나') s.names[0] = NAMES[0];
  // 이 휴대폰을 쓰는 사람. 0은 대표, 아직 고르지 않았으면 null
  if (!(Number.isInteger(s.me) && s.me >= 0 && s.me < NAMES.length)) s.me = null;
  if (s.party !== 5) { if (s.people === 3) s.people = 5; s.party = 5; }
  return s;
};
function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    if (!raw) {
      const old = localStorage.getItem(OLD_KEY), s = old && upgrade(JSON.parse(old));
      return s && valid(s) ? party(s) : fresh();
    }
    const s = JSON.parse(raw);
    if (valid(s)) return party(s);
  } catch { /* 아래에서 원본을 따로 보관한다 */ }
  try { if (raw) localStorage.setItem(KEY + '-broken', raw); } catch { /* 저장소를 쓸 수 없음 */ }
  return fresh();
}
let S = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
  catch { toast('저장하지 못했습니다. 사생활 보호 모드인지 확인하세요.'); return false; }
}

// ---------- 날짜와 시간 ----------
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const at = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const wk = (s) => '일월화수목금토'[at(s).getDay()];
const label = (s) => `${at(s).getMonth() + 1}월 ${at(s).getDate()}일 (${wk(s)})`;
const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const booking = (id) => S.bookings.find((b) => b.id === id);
function timeOf(it) {
  const b = it.ref && booking(it.ref);
  if (!b?.time) return it.time;
  const m = Math.min(1439, Math.max(0, toMin(b.time) + it.offset));
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}
const tentative = (it) => Boolean(it.ref && booking(it.ref) && !booking(it.ref).time);
const sorted = (day) => [...day.items].sort((a, b) => (timeOf(a) || '99').localeCompare(timeOf(b) || '99'));
const findItem = (id) => { for (const d of S.days) { const it = d.items.find((x) => x.id === id); if (it) return [d, it]; } return []; };

// ---------- 장소와 돈 ----------
const PL = (id) => Object.hasOwn(PLACES, id ?? '') ? { id, ...PLACES[id] } : null;
const isLL = (v) => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite);
function placeOf(it) {
  if (it.stay) {
    const b = booking(it.stay);
    if (!b) return null;
    if (PL(b.pid)) return PL(b.pid);
    return b.vi || b.addr ? { ko: b.title, vi: b.vi || b.title, addr: b.addr, ll: isLL(b.ll) ? b.ll : null } : null;
  }
  if (it.p) return PL(it.p);
  return it.vi ? { ko: it.title, vi: it.vi, addr: '', ll: isLL(it.ll) ? it.ll : null } : null;
}
// 숙소가 정해지지 않았으면 해변 호텔을 기준으로 이동 시간을 어림한다
const GUESS = { h1: 'monarque', h2: 'novotelNt' };
function spotOf(it) {
  const p = placeOf(it);
  if (p && coordOf(p)) return p;
  return it.stay && GUESS[it.stay] ? { ...PL(GUESS[it.stay]), guess: true } : null;
}
const nameOf = (it) => it.opts && PL(it.p) ? `${it.title}: ${PL(it.p).ko}` : it.title;
const clock = (m) => `${pad(Math.floor(((m % 1440) + 1440) % 1440 / 60))}:${pad(((m % 60) + 60) % 60)}`;
const spend = (n) => n >= 60 ? `${Math.floor(n / 60)}시간${n % 60 ? ` ${n % 60}분` : ''}` : `${n}분`;
// 하루 일정을 순서대로 훑어 이동 구간과 빠듯한 곳을 계산한다
function schedule(day) {
  let last = null, prev = null;
  const nums = new Map(); // 장소마다 번호 하나, 숙소는 '숙'
  return sorted(day).map((it) => {
    const spot = spotOf(it), start = timeOf(it) ? toMin(timeOf(it)) : null;
    const leg = spot && last ? legBetween(last, spot) : null;
    const end = prev?.start == null ? null : prev.start + (prev.it.dur || 0);
    const late = start != null && end != null ? end + (leg?.min ?? 0) - start : 0;
    const row = { it, spot, start, leg, late: late > 2 ? late : 0, no: '' };
    if (spot && it.stay) row.no = '숙';
    else if (spot) { const k = coordOf(spot).join(); if (!nums.has(k)) nums.set(k, nums.size + 1); row.no = nums.get(k); }
    if (spot) last = spot;
    prev = row;
    return row;
  });
}
const googleName = (p) => GOOGLE_NAME[p.id] ?? [p.vi, p.addr].filter(Boolean).join(', ');
const mapUrl = (p) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(googleName(p));
const placeButtons = (p, key) => p?.vi ? `<a class="btn grow" href="${esc(mapUrl(p))}" target="_blank" rel="noopener">구글 지도</a><button class="btn sun grow" data-act="taxi" data-id="${esc(key)}">기사님께 보여주기</button>` : '';
const won = (n) => Math.round(n).toLocaleString('ko-KR') + '원';
const dong = (n) => Math.round(n).toLocaleString('ko-KR') + '동';
const inWon = (e) => e.cur === 'KRW' ? e.amount : e.amount * S.rate / 100;
const total = () => S.expenses.reduce((a, e) => a + inWon(e), 0);

// ---------- 화면 ----------
let selected = DAYS.some((d) => d.date === today()) ? today() : DAYS[0].date;
const head = (t, s = '') => `<header class="head"><h1>${t}</h1>${s ? `<p class="sub">${s}</p>` : ''}</header>`;
const back = (t, s) => `<p style="padding-top:calc(.8rem + env(safe-area-inset-top))"><a class="btn" href="#more">더보기로</a></p>${head(t, s)}`;
const whatOf = ([id, text, must, why]) => `<span><span class="what">${text}</span>${must ? ' <b class="must">필수</b>' : ''} <span class="tag who">${LEAD.has(id) ? '대표' : '각자'}</span>${why ? `<br><span class="sub">${why}</span>` : ''}</span>`;
const checkBox = (x, on, key) => `<label class="chk todo"><input type="checkbox" data-act="check" data-id="${key}" ${on ? 'checked' : ''}>${whatOf(x)}</label>`;
// 개인 휴대폰에는 자기 것만 보여준다
const personal = () => S.me > 0;
const myTodo = () => CHECKS.flatMap((g) => g.items).filter(([id]) => LEAD.has(id) ? !personal() && !S.checks[id] : !S.packs[S.me ?? 0][id]);
const myBox = (x) => LEAD.has(x[0]) ? checkBox(x, S.checks[x[0]], x[0]) : checkBox(x, S.packs[S.me ?? 0][x[0]], `${S.me ?? 0}|${x[0]}`);
const finished = (id) => LEAD.has(id) ? Boolean(S.checks[id]) : S.packs.every((p) => p[id]);
// 대표 일은 체크 한 개, 각자 챙길 것은 다섯 사람의 이름을 하나씩 누른다
const check = (x) => LEAD.has(x[0]) ? checkBox(x, S.checks[x[0]], x[0])
  : `<div class="each ${finished(x[0]) ? 'fin' : ''}" role="group" aria-label="${x[1]}">${whatOf(x)}<div class="five">${S.names.map((n, k) => `<button aria-pressed="${Boolean(S.packs[k][x[0]])}" data-act="tick" data-id="${k}|${x[0]}">${esc(n)}</button>`).join('')}</div></div>`;
const phrases = (g) => PHRASES[g].items.map(([ko, vi, say], i) => `<button class="ph" data-act="phrase" data-id="${g}-${i}"><span class="sub">${ko}</span><b lang="vi">${vi}</b><span class="sub">${say}</span></button>`).join('');
const hot = '<span class="tag hot">시간 미확정</span>';

function itemRow({ it, leg, late, start, no }) {
  const p = !it.stay && PL(it.p);
  return `${leg ? `<li class="leg ${leg.walk ? 'walk' : ''}">${leg.walk ? '걸어서' : '차로'} 약 ${leg.min}분 · ${leg.km < 1 ? Math.round(leg.km * 10) * 100 + 'm' : leg.km.toFixed(1) + 'km'}${start != null ? ` · <b>${clock(start - leg.min)}</b> 출발` : ''}</li>` : ''}
    <li class="it ${S.done[it.id] ? 'done' : ''}"><span class="t">${esc(timeOf(it) || '미정')}${no ? `<i class="no ${it.stay ? 'home' : ''}">${no}</i>` : ''}</span>
    <button class="open" data-act="item" data-id="${esc(it.id)}"><b>${esc(nameOf(it))}</b>
    ${p?.badge ? `<span class="badge">${p.badge}</span>` : ''}${p?.desc ? `<span class="desc">${p.desc}</span>` : it.note ? `<span class="desc">${esc(it.note)}</span>` : ''}
    <span class="sub">${tentative(it) ? hot : ''}<span class="tag ${it.walk === 3 ? 'hot' : ''}">${WALK[it.walk] ?? WALK[0]}</span>${it.dur ? `${spend(it.dur)} 머무름` : esc(it.kind)}${it.opts?.length > 1 ? ` · 후보 ${it.opts.length}곳` : ''}</span>
    ${late ? `<span class="tag hot">이동까지 치면 ${late}분 부족</span>` : ''}</button>
    <label class="tick"><input type="checkbox" data-act="done" data-id="${esc(it.id)}" ${S.done[it.id] ? 'checked' : ''} aria-label="${esc(it.title)} 완료"></label></li>`;
}
const guessNote = (rows) => rows.some((r) => r.spot?.guess) ? '<p class="sub" style="margin-top:.5rem">숙소가 정해지지 않아 해변 호텔 기준으로 이동 시간을 어림했습니다. <a href="#map" data-act="findStay">추천 숙소 보기</a></p>' : '';
const mapBox = (tall = '') => `<div class="mapbox ${tall}" id="slot"></div>`;
// 하루 동선 지도: 인터넷이 되면 구글, 안 되면 번호 지도(데이터 없이도 보임)
let numbered = false;
const useGoogle = () => !numbered && navigator.onLine;
// 구글에 넘길 장소 묶음. 비행기로 가는 먼 구간에서는 나눈다
function stops(day) {
  const out = [];
  for (const { spot } of schedule(day)) {
    if (!spot) continue;
    const g = gate(spot), p = g === spot ? spot : PL(g.id), ll = coordOf(p), last = out.at(-1)?.at(-1);
    if (last && straightKm(last.ll, ll) < 0.06) continue;
    // 빈원더스는 섬이라 길이 없다. 육지 케이블카 탑승장 좌표를 쓴다
    const x = { ll, q: p.ll || p.guess || p.id === 'vinwonders' ? ll.join() : googleName(p) };
    if (!last || straightKm(last.ll, ll) > 80) out.push([x]); else out.at(-1).push(x);
  }
  return out;
}
const dayMap = (day) => {
  const g = useGoogle(), key = g ? 'g' + JSON.stringify(stops(day)) : 'n' + day.date;
  return `<div class="who-tabs two" role="group" aria-label="지도 종류" style="margin-top:.9rem">${[['google', '구글 지도', g], ['number', '번호 지도', !g]].map(([k, n, on]) => `<button class="${on ? 'on' : ''}" aria-pressed="${on}" data-act="mapKind" data-id="${k}">${n}</button>`).join('')}</div>
    ${g ? `<div class="routes" id="slot" data-key="${esc(key)}"></div>` : `${mapBox()}<p class="sub" style="margin-top:.4rem">번호를 누르면 일정이 열립니다. 인터넷이 없어도 보입니다.</p>`}`;
};
function routeMap(day) {
  if (useGoogle()) return showRoute($('#slot'), stops(day), label(day.date));
  const rows = schedule(day).filter((r) => r.spot);
  const pins = new Map(rows.map((r) => [coordOf(r.spot).join(), r])); // 같은 곳은 핀 하나로
  const pts = [...pins.values()].map((r) => ({ ll: coordOf(r.spot), text: r.no, cls: 'num' + (r.it.stay ? ' home' : ''), name: r.it.stay ? '숙소' : `${r.no}. ${r.spot.ko}`, onClick: () => acts.item(r.it.id) }));
  const lines = rows.flatMap((r, k) => r.leg ? [[coordOf(rows[k - 1].spot), coordOf(r.spot)]] : []);
  showMap($('#slot'), pts, { lines, key: day.date + pts.map((p) => p.ll.join()).join('|') });
}

function route() {
  const t = today();
  const cur = t < '2027-01-22' ? 0 : t < '2027-01-25' ? 1 : t < '2027-01-30' ? 2 : 3;
  return `<ul class="route" aria-label="여행 경로">${[['인천', '21일 밤'], ['다낭', '4박'], ['나트랑', '25일부터'], ['인천', '30일']]
    .map(([n, s], i) => `<li class="${i === cur ? 'on' : ''}" ${i === cur ? 'aria-current="step"' : ''}>${n}<small>${s}</small></li>`).join('')}</ul>`;
}

const legLine = (r) => r?.leg ? `<p><b>${clock(r.start - r.leg.min)}</b>에 출발하세요. ${r.leg.walk ? '걸어서' : '차로'} 약 ${r.leg.min}분입니다.</p>` : '';

function beforeTrip(t) {
  const left = Math.round((at(DAYS[0].date) - at(t)) / 864e5);
  const todo = myTodo();
  const open = personal() ? [] : S.bookings.filter((b) => !b.booked); // 예약은 대표가 한다
  return `<header class="hero"><p class="sub">다낭 · 호이안 · 나트랑</p><h1>출발까지 ${left}일</h1>${route()}</header>
    ${open.length ? `<h2>아직 예약하지 않은 것</h2><ul>${open.map((b) => `<li><button class="ex" data-act="booking" data-id="${esc(b.id)}"><span><b>${esc(b.title)}</b><br><span class="sub">${label(b.date)}</span></span><span>입력</span></button></li>`).join('')}</ul>` : ''}
    ${todo.length ? `<h2>다음 할 일</h2>${todo.slice(0, 5).map(myBox).join('')}<p style="margin-top:.8rem"><a class="btn" href="#check">준비물과 할 일 전체 보기 (${todo.length}개 남음)</a></p>` : '<h2>준비를 모두 마쳤습니다</h2>'}
    <h2>꼭 기억할 것</h2><p class="note warn">돌아오는 비행기는 30일 새벽 2시입니다. <b>29일(금) 밤 10시</b>에 숙소에서 공항으로 출발합니다.</p>`;
}

let packing = 'all', who = 'all', person = 0; // 준비물 보기: 전체·필수만·안 한 것만, 모두·대표·각자, 대표가 보는 사람(-1은 5명 한눈에)
// 추천 장소 찾기
const F = { area: today() >= '2027-01-25' ? 'nt' : 'dn', cat: 'all' };
const GLYPH = { sight: '볼', park: '놀', food: '식', cafe: '카', spa: '쉼', shop: '쇼', stay: '숙' };
const chip = (k, v, n, on) => `<button class="${on ? 'on' : ''}" aria-pressed="${on}" data-act="filter" data-id="${k}:${v}">${n}</button>`;
// 이 장소를 언제 가는지. 숙소는 묵는 기간, 나머지는 일정의 날짜와 시각
function visitsOf(id) {
  const b = S.bookings.find((x) => x.pid === id);
  if (b) return [{ date: b.date, time: '', text: `${label(b.date)}부터 숙박` }];
  const all = S.days.flatMap((d) => sorted(d).filter((x) => x.p === id && !x.stay).map((x) => ({ date: d.date, time: timeOf(x), title: x.title, text: `${label(d.date)} ${timeOf(x) || '시각 미정'} 방문` })));
  // 같은 날 같은 곳에서 이어지는 일정은 처음 시각만 보여준다
  return all.filter((v, i) => i === 0 || all[i - 1].date !== v.date);
}
const maybeOf = (id) => S.days.flatMap((d) => d.items.filter((x) => x.p !== id && x.opts?.includes(id)).map((x) => ({ date: d.date, text: `${label(d.date)} ${x.title} 후보` })));
const visitTags = (id) => {
  const v = visitsOf(id), m = v.length ? [] : maybeOf(id);
  return v.map((x) => `<span class="visit">${esc(x.text)}</span>`).join('') + (m.length ? `<span class="visit maybe">${esc(m.map((x) => x.text).join(', '))}</span>` : '');
};
const firstVisit = (p) => { const v = visitsOf(p.id)[0]; return v ? v.date + (v.time || '00') : '9'; };
const found = () => Object.keys(PLACES).map(PL).filter((p) => p.cat !== 'etc' && p.area === F.area && (F.cat === 'all' || (F.cat === 'mine' ? visitsOf(p.id).length : p.cat === F.cat))).sort((a, b) => F.cat === 'mine' ? firstVisit(a).localeCompare(firstVisit(b)) : 0);
function fromStay(p) {
  const s = spotOf({ stay: p.area === 'nt' ? 'h2' : 'h1' }), g = s && legBetween(s, p);
  return g ? `${s.guess ? '해변 호텔가' : '숙소'}에서 ${g.walk ? '걸어서' : '차로'} ${g.min}분` : PLACE_CATS[p.cat];
}

const views = {
  today() {
    const t = today();
    if (t < DAYS[0].date) return beforeTrip(t);
    const day = S.days.find((d) => d.date === t);
    if (!day) return `<header class="hero"><h1>여행을 잘 마쳤습니다</h1>${route()}</header><h2>총 경비</h2><p class="sum">${won(total())}</p><p style="margin-top:1rem"><a class="btn" href="#backup">기록 백업하기</a></p>`;
    const rows = schedule(day), list = rows.map((r) => r.it);
    const limit = Math.max(0, toMin(nowTime()) - 30);
    const next = list.find((x) => !S.done[x.id] && timeOf(x) && toMin(timeOf(x)) >= limit);
    const stay = t < '2027-01-30' && booking(t < '2027-01-25' ? 'h1' : 'h2');
    const sp = stay && placeOf({ stay: stay.id });
    return `<header class="hero"><p class="sub">${label(t)} · ${esc(day.city)}</p><h1>${esc(day.title)}</h1>${route()}</header>
      <h2>다음 일정</h2>${next ? `<section class="card next"><p class="time">${esc(timeOf(next))}</p><h3>${esc(nameOf(next))}</h3>
        ${legLine(rows.find((r) => r.it === next))}${tentative(next) ? `<p>${hot}</p>` : ''}${next.note ? `<p>${esc(next.note)}</p>` : ''}${PL(next.p)?.tip ? `<p>${PL(next.p).tip}</p>` : ''}<div class="row">${placeButtons(placeOf(next), next.id)}<button class="grow" data-act="item" data-id="${esc(next.id)}">자세히</button></div></section>`
        : '<p class="card">오늘 남은 일정이 없습니다. 편히 쉬세요.</p>'}
      ${day.tip ? `<p class="note" style="margin-top:.8rem">${esc(day.tip)}</p>` : ''}
      ${stay ? `<h2>숙소</h2><section class="card"><h3>${esc(stay.vi || stay.title)}</h3>${sp ? `<p class="sub">${esc(stay.addr)}</p><div class="row" style="margin-top:.7rem">${placeButtons(sp, 'b:' + stay.id)}</div>` : `<p class="sub">주소를 넣어두면 택시에서 바로 보여줄 수 있습니다.</p><p style="margin-top:.7rem"><button data-act="booking" data-id="${esc(stay.id)}">숙소 주소 넣기</button></p>`}</section>` : ''}
      <h2>오늘 동선</h2>${rows.some((r) => r.spot) ? dayMap(day) : ''}<ul class="line">${rows.map(itemRow).join('')}</ul>
      ${day.rain ? `<h2>비가 오거나 힘들면</h2><p>${esc(day.rain)}</p>` : ''}`;
  },

  plan() {
    const day = S.days.find((d) => d.date === selected);
    const swap = ['dn', 'nt'].includes(day.area), rows = schedule(day);
    return `${head('일정')}<div class="days">${S.days.map((d) => `<button data-act="day" data-id="${d.date}" ${d.date === selected ? 'aria-current="date"' : ''} aria-label="${label(d.date)} ${esc(d.city)}"><small>${wk(d.date)}</small>${at(d.date).getDate()}</button>`).join('')}</div>
      <p class="sub" style="margin-top:.8rem">${label(day.date)} · ${esc(day.city)}</p><h2 style="margin:.1rem 0 .6rem;font-size:1.4rem">${esc(day.title)}</h2>
      ${day.tip ? `<p class="note">${esc(day.tip)}</p>` : ''}
      ${rows.some((r) => r.spot) ? dayMap(day) : ''}${guessNote(rows)}
      <ul class="line">${rows.map(itemRow).join('') || '<li>일정이 없습니다. 아래에서 추가하세요.</li>'}</ul>
      <div class="row" style="margin-top:1rem"><button class="btn main grow" data-act="find">추천 장소에서 추가</button><button class="grow" data-act="add">직접 추가</button>${swap ? '<button class="grow" data-act="swap">다른 날과 맞바꾸기</button>' : ''}<button class="grow" data-act="ask">AI에게 물어보기</button></div>
      ${day.rain ? `<h2>비가 오거나 힘들면</h2><p>${esc(day.rain)}</p>` : ''}`;
  },

  book() {
    const order = (b) => b.date + (b.time || '98');
    return `${back('예약', '입력한 내용은 이 휴대폰에만 저장됩니다.')}${[...S.bookings].sort((a, b) => order(a).localeCompare(order(b))).map((b) => `<section class="card"><p class="sub">${esc(b.type)} · ${label(b.date)} ${esc(b.time || (b.type === '항공' ? '시각 미정' : ''))}</p><h3 style="font-size:1.2rem">${esc(b.title)}</h3>
        <p><span class="tag ${b.booked ? '' : 'hot'}">${b.booked ? '예약됨' : '예약 전'}</span>${b.code ? `예약번호 <b>${esc(b.code)}</b>` : ''}</p>
        ${placeOf({ stay: b.id }) ? `<p>${esc([placeOf({ stay: b.id }).vi, placeOf({ stay: b.id }).addr].filter(Boolean).join(', '))}</p>` : ''}${b.memo ? `<p class="sub">${esc(b.memo)}</p>` : ''}
        <div class="row" style="margin-top:.75rem">${placeButtons(placeOf({ stay: b.id }), 'b:' + b.id)}${b.phone ? `<a class="btn grow" href="tel:${esc(b.phone.replace(/[^\d+]/g, ''))}">전화</a>` : ''}<button class="grow" data-act="booking" data-id="${esc(b.id)}">수정</button>${b.type === '숙소' ? `<button class="grow" data-act="findStay" data-id="${esc(b.id)}">추천 숙소 보기</button>` : ''}</div></section>`).join('')}
      <p style="margin-top:1rem"><button class="btn main" data-act="booking">예약 추가</button></p>`;
  },

  map() {
    const list = found();
    return `${head('추천 장소')}<div class="chips" role="group" aria-label="지역">${Object.entries(AREAS).map(([k, n]) => chip('area', k, n, F.area === k)).join('')}</div>
      <div class="chips" role="group" aria-label="종류">${[['all', '전체'], ...Object.entries(PLACE_CATS), ['mine', '내 일정']].map(([k, n]) => chip('cat', k, n, F.cat === k)).join('')}</div>
      ${mapBox('tall')}<p style="margin-top:.6rem"><button data-act="locate">내 위치 보기</button></p>
      <h2>${AREAS[F.area]} ${F.cat === 'all' ? '추천' : F.cat === 'mine' ? '내 일정' : PLACE_CATS[F.cat]} ${list.length}곳</h2>
      ${F.cat === 'mine' ? '<p class="sub">가는 순서대로 나옵니다. 지도의 숫자는 1월의 날짜입니다.</p>' : ''}
      ${list.length ? `<ul>${list.map((p) => `<li><button class="pl" data-act="place" data-id="${p.id}"><i class="dot ${p.cat}">${GLYPH[p.cat]}</i><span><b>${p.ko}</b>${p.badge ? `<span class="badge">${p.badge}</span>` : ''}${visitTags(p.id)}<span class="desc">${p.desc}</span><span class="sub">${fromStay(p)}</span></span></button></li>`).join('')}</ul>` : '<p>이 지역에는 해당하는 장소가 없습니다. 위에서 다른 종류를 골라보세요.</p>'}
      <p class="sub" style="margin-top:1rem">${CHECKED_AT}에 조사했습니다. 직접 가본 후기가 아니라 미쉐린 가이드 목록, 공개 지도, 여행 안내 글을 바탕으로 골랐습니다. 가기 전에 구글 지도에서 영업 여부를 확인하세요.</p>`;
  },

  money() {
    const sum = total();
    const by = CATS.map((c) => [c, S.expenses.filter((e) => e.cat === c).reduce((a, e) => a + inWon(e), 0)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
    const rows = [...S.expenses].sort((a, b) => b.date.localeCompare(a.date));
    return `${head('경비')}<section class="card"><p class="sub">지금까지 쓴 돈</p><p class="sum">${won(sum)}</p><p class="sub">${S.people}명, 한 사람당 ${won(sum / S.people)}</p>
      ${by.map(([c, v]) => `<div class="bar"><span>${c}</span><i style="width:${v / by[0][1] * 100}%"></i><span>${won(v)}</span></div>`).join('')}</section>
      <p style="margin-top:.8rem"><button class="btn main" style="width:100%" data-act="expense">지출 기록</button></p>
      <h2>얼마인지 바로 계산</h2><section class="card"><div class="two"><label class="f" style="margin:0">동<input id="cv" inputmode="numeric" autocomplete="off" placeholder="예: 150,000"></label><label class="f" style="margin:0">원화<input id="ck" readonly></label></div>
      <p class="sub" style="margin-top:.7rem">100동 = ${S.rate}원으로 계산합니다. 초기값은 예시이니 환전한 뒤 실제 환율로 바꾸세요.</p><p style="margin-top:.6rem"><button data-act="rate">환율과 인원 바꾸기</button></p></section>
      <h2>기록</h2>${rows.length ? `<ul>${rows.map((e) => `<li><button class="ex" data-act="expense" data-id="${esc(e.id)}"><span><b>${esc(e.title || e.cat)}</b><br><span class="sub">${label(e.date)} · ${esc(e.cat)}</span></span><span><b>${e.cur === 'KRW' ? won(e.amount) : dong(e.amount)}</b>${e.cur === 'KRW' ? '' : `<br><span class="sub">${won(inWon(e))}</span>`}</span></button></li>`).join('')}</ul>` : '<p class="sub">아직 기록이 없습니다.</p>'}`;
  },

  more() {
    const menu = [['book', '예약', '항공, 숙소, 차량, 입장권'], ['sos', '비상 연락처', '경찰, 구급차, 영사관, 병원'], ['talk', '베트남어 회화', '크게 보여주고 소리로 들려주기'], ['check', '준비물과 할 일', '출발 전 확인 목록'], ['guide', '여행 안내', '입국, 날씨, 이동, 돈, 건강'], ['backup', '백업과 가족에게 보내기', '일정과 기록을 파일로 저장']];
    return `${head('더보기')}<div class="menu">${menu.map(([h, a, b]) => `<a href="#${h}"><span><b>${a}</b><span class="sub">${b}</span></span></a>`).join('')}</div>
      <h2>글자 크기</h2><div class="row" role="group" aria-label="글자 크기">${['보통', '크게', '아주 크게'].map((n, i) => `<button class="btn ${S.size === i ? 'main' : ''}" style="flex:1" aria-pressed="${S.size === i}" data-act="size" data-id="${i}">${n}</button>`).join('')}</div>
      <h2>휴대폰에 설치</h2><p><b>아이폰:</b> Safari 공유 버튼 → 홈 화면에 추가</p><p><b>안드로이드:</b> Chrome 메뉴 → 홈 화면에 추가</p><p class="sub" style="margin-top:.4rem">설치한 뒤 홈 화면 아이콘으로 열어 내용을 입력하세요. 아이폰은 Safari에서 입력한 내용이 옮겨지지 않을 수 있습니다.</p><p class="note" id="off" style="margin-top:.8rem">오프라인 준비 상태를 확인하는 중입니다.</p>`;
  },

  sos() {
    return `${back('비상 연락처')}<p class="note warn">생명이 위급하면 115(구급차)에 먼저 전화하고, 숙소 직원에게 통역을 부탁하세요.</p>
      <div style="margin-top:1rem">${CONTACTS.map(([n, s, tel]) => `<section class="card"><div class="row" style="align-items:center;justify-content:space-between;flex-wrap:nowrap"><span><b>${n}</b><br>${s}</span><a class="btn main" style="flex:none" href="tel:${tel}" aria-label="${n} 전화 걸기">전화</a></div></section>`).join('')}</div>
      <h2>병원</h2>${HOSPITALS.map(([c, id]) => `<section class="card"><h3>${c} · ${PLACES[id].ko}</h3><p class="sub">${PLACES[id].addr}</p><div class="row" style="margin-top:.7rem">${placeButtons(PLACES[id], 'p:' + id)}</div></section>`).join('')}
      <h2>급할 때 쓰는 말</h2>${phrases(PHRASES.length - 1)}
      <p class="sub" style="margin-top:1rem">나트랑 담당 영사관은 확인하지 못했습니다. 영사안전콜센터에 전화하면 안내받을 수 있습니다. 연락처는 출발 전에 한 번 더 확인하세요.</p>`;
  },
  talk() { return `${back('베트남어 회화', '문장을 누르면 크게 보입니다. 한글 발음은 대략적인 표기입니다.')}${PHRASES.map((g, i) => `<h2>${g.group}</h2>${phrases(i)}`).join('')}`; },
  check() {
    if (S.me === null) return `${back('준비물과 할 일')}<h2>이 휴대폰은 누구 것인가요?</h2><p class="sub" style="margin-bottom:.8rem">대표는 전체를 보고, 다른 사람은 자기 것만 체크합니다. 대표 일은 볼 수만 있습니다. 나중에 바꿀 수 있습니다.</p>
      <div class="pick">${S.names.map((n, k) => `<button data-act="iam" data-id="${k}"><b>${esc(n)}</b>${k ? '' : '<span class="sub">예약과 준비를 맡은 사람</span>'}</button>`).join('')}</div>`;
    const own = personal(), view = own ? (who === 'lead' ? 'lead' : 'each') : who, look = own && view === 'lead', // look: 개인은 대표 일을 보기만 한다
      at = own ? S.me : view === 'each' ? person : 0, five = at < 0;
    const ok = (x) => LEAD.has(x[0]) ? Boolean(S.checks[x[0]]) : five ? finished(x[0]) : Boolean(S.packs[at][x[0]]);
    const mine = (x) => view === 'all' || (view === 'lead') === LEAD.has(x[0]);
    const items = CHECKS.flatMap((g) => g.items), all = items.filter(mine), must = all.filter((x) => x[2]), done = (l) => l.filter(ok).length;
    const show = { all: () => true, must: (x) => x[2], left: (x) => !ok(x) }[packing];
    const row = (x) => look ? `<div class="look">${whatOf(x)}${ok(x) ? '<b class="okay">완료</b>' : ''}</div>` : five ? check(x) : checkBox(x, ok(x), LEAD.has(x[0]) ? x[0] : `${at}|${x[0]}`);
    const body = CHECKS.map((g) => { const part = g.items.filter(mine), l = part.filter(show); return l.length ? `<h2>${g.group} <span class="sub">${look ? `${part.length}개` : `${done(part)}/${part.length}`}</span></h2>${l.map(row).join('')}` : ''; }).join('');
    const each = items.filter((x) => !LEAD.has(x[0]));
    const people = `<div class="persons" role="group" aria-label="누구 것">${[...S.names.keys(), -1].map((k) => `<button class="${person === k ? 'on' : ''}" aria-pressed="${person === k}" data-act="person" data-id="${k}"><b>${k < 0 ? '5명 한눈에' : esc(S.names[k])}</b>${k < 0 ? '' : `<span>${each.filter((x) => S.packs[k][x[0]]).length}/${each.length}</span>`}</button>`).join('')}</div>`;
    const tabs = `<div class="who-tabs" role="group" aria-label="누가">${[['all', '내 것 모두'], ['lead', '대표 일'], ['each', '각자 챙길 것']].map(([k, n]) => `<button class="${who === k ? 'on' : ''}" aria-pressed="${who === k}" data-act="whose" data-id="${k}">${n}</button>`).join('')}</div>
      <p class="sub" style="margin:.6rem 0">${{ all: '대표로 할 일과 내가 챙길 것입니다.', lead: '한 사람이 5명 몫까지 하는 일입니다.', each: '이름을 고르면 그 사람 것만 보입니다.' }[who]}</p>${who === 'each' ? people : ''}`;
    const ownTabs = `<div class="who-tabs two" role="group" aria-label="누가">${[['each', '내가 챙길 것'], ['lead', '대표 일 보기']].map(([k, n]) => `<button class="${view === k ? 'on' : ''}" aria-pressed="${view === k}" data-act="whose" data-id="${k}">${n}</button>`).join('')}</div>
      <p class="sub" style="margin:.6rem 0">${look ? '대표가 맡은 일입니다. 보기만 할 수 있습니다.' : '해당 없는 것은 체크하고 넘어가세요.'}</p>`;
    return `${back(own ? `${esc(S.names[S.me])} 준비물` : '준비물과 할 일')}${own ? ownTabs : tabs}
      <p class="note">${look ? (done(all) ? `대표가 보낸 파일 기준으로 ${all.length}개 중 <b>${done(all)}개</b>를 마쳤습니다.` : '대표가 보낸 파일을 불러오면 마친 일에 <b>완료</b>가 표시됩니다.') : `${five ? '5명 모두 챙긴 것: ' : ''}필수 <b>${must.length}개 중 ${done(must)}개</b>, 전체 ${all.length}개 중 ${done(all)}개를 마쳤습니다.`}</p>
      <div class="chips" role="group" aria-label="보기" style="margin-top:.8rem">${[['all', '전체'], ['must', '필수만'], ['left', '안 한 것만']].map(([k, n]) => `<button class="${packing === k ? 'on' : ''}" aria-pressed="${packing === k}" data-act="packing" data-id="${k}">${n}</button>`).join('')}</div>
      ${body || '<p>모두 마쳤습니다.</p>'}
      <h2>가져가면 안 되는 것</h2><dl class="ban">${FORBIDDEN.map(([t, x]) => `<dt>${t}</dt><dd>${x}</dd>`).join('')}</dl>
      <h2>이 휴대폰: ${esc(S.names[S.me])}</h2><div class="row"><button data-act="whoami">사람 바꾸기</button><button data-act="names">이름 바꾸기</button></div>`;
  },
  guide() { return `${back('여행 안내', `${CHECKED_AT}에 정리했습니다. 요금과 규정은 바뀔 수 있습니다.`)}${GUIDE.map(([t, ps, links = []]) => `<h2>${t}</h2><section class="card">${ps.map((p) => `<p style="margin-bottom:.6rem">${p}</p>`).join('')}${links.map(([n, u]) => `<a class="btn" href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')}</section>`).join('')}`; },
  backup() {
    return `${back('백업과 가족에게 보내기')}<p>휴대폰끼리 자동으로 맞춰지지 않습니다. 일정을 다 정한 뒤 파일로 보내고, 받은 사람은 이 화면에서 불러오면 됩니다.</p>
      <p class="note warn" style="margin-top:.8rem">파일에는 예약번호와 경비도 들어갑니다. 가족에게만 보내세요.</p>
      <div class="row" style="margin-top:1rem"><button class="btn main grow" data-act="export">파일로 내보내기</button><button class="grow" data-act="pick">파일 불러오기</button></div><input type="file" id="file" accept=".json,application/json" aria-label="백업 파일" hidden>
      <h2>처음 상태로</h2><p class="sub">내가 고친 일정, 예약, 경비가 모두 지워집니다.</p><p style="margin-top:.7rem"><button class="btn del" data-act="reset">모두 지우고 초기화</button></p>`;
  },
};

const current = () => { const h = location.hash.slice(1); return Object.hasOwn(views, h) ? h : 'today'; };
let shownMinute = '';
function render(top = false) {
  const v = current();
  const tab = TABS.some((t) => t[0] === v) ? v : 'more';
  const strip = $('.days')?.scrollLeft;
  document.documentElement.dataset.size = S.size;
  // 같은 구글 동선이면 지도는 그대로 두고 앞뒤만 새로 그린다(다시 불러오지 않게)
  const next = document.createElement('template');
  next.innerHTML = views[v]();
  const kept = $('#view > #slot[data-key]'), incoming = next.content.querySelector('#slot[data-key]');
  if (kept && incoming && kept.dataset.key === incoming.dataset.key && incoming.parentNode === next.content) {
    const all = [...next.content.childNodes], i = all.indexOf(incoming);
    while (kept.previousSibling) kept.previousSibling.remove();
    while (kept.nextSibling) kept.nextSibling.remove();
    kept.before(...all.slice(0, i)); kept.after(...all.slice(i + 1));
  } else $('#view').replaceChildren(next.content);
  $('#tabs').innerHTML = TABS.map(([k, n]) => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ''}>${n}</a>`).join('');
  const days = $('.days');
  if (days) {
    if (strip == null) { const c = days.querySelector('[aria-current]'); days.scrollLeft = c.offsetLeft - days.clientWidth / 2; }
    else days.scrollLeft = strip;
  }
  if (v === 'more') offlineStatus();
  if ($('#slot')) {
    if (v === 'map') showMap($('#slot'), found().map((p) => ({ ll: coordOf(p), text: F.cat === 'mine' ? at(visitsOf(p.id)[0].date).getDate() : GLYPH[p.cat], cls: p.cat, name: [p.ko, ...visitsOf(p.id).map((x) => x.text)].join(', '), onClick: () => acts.place(p.id) })), { key: `map-${F.area}-${F.cat}` });
    else routeMap(S.days.find((d) => d.date === (v === 'today' ? today() : selected)));
  }
  shownMinute = nowTime();
  if (top) { scrollTo(0, 0); $('#view').focus({ preventScroll: true }); }
}

// ---------- 시트 ----------
const sheet = $('#sheet');
function open(html, full = false) {
  sheet.className = full ? 'full' : '';
  settle();
  sheet.innerHTML = `${full ? '' : '<div class="grab" aria-hidden="true"></div>'}<div class="sheet">${html}</div>`;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
const close = () => { settle(); sheet.close(); };

// 아래로 끌어 닫기. 맨 위까지 올린 상태에서 끌거나, 위쪽 손잡이를 끌면 된다.
// 기사님께 보여주는 전체 화면과 입력 중인 양식은 실수로 닫히지 않게 뺀다.
let drag = null, leaving;
function settle() { clearTimeout(leaving); drag = null; sheet.classList.remove('drag'); sheet.style.transform = ''; }
sheet.addEventListener('touchstart', (e) => {
  drag = null;
  const t = e.target, grab = t.closest('.grab');
  if (e.touches.length > 1 || sheet.classList.contains('full') || (!grab && (sheet.scrollTop > 0 || sheet.querySelector('[data-form]') || t.closest('textarea, input, select')))) return;
  drag = { x: e.touches[0].clientX, y: e.touches[0].clientY, at: e.timeStamp, on: false, dy: 0 };
}, { passive: true });
sheet.addEventListener('touchmove', (e) => {
  if (!drag) return;
  if (e.touches.length > 1) return settle();
  const dx = e.touches[0].clientX - drag.x, dy = e.touches[0].clientY - drag.y;
  if (!drag.on) {
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
    if (dy <= 0 || Math.abs(dx) > dy) { drag = null; return; } // 위로 스크롤하거나 사진을 옆으로 넘기는 중
    drag.on = true; sheet.classList.add('drag');
  }
  if (e.cancelable) e.preventDefault();
  drag.dy = Math.max(0, dy);
  sheet.style.transform = `translateY(${drag.dy}px)`;
}, { passive: false });
sheet.addEventListener('touchend', (e) => {
  if (!drag?.on) { drag = null; return; }
  const { dy, at: from } = drag, quick = dy > 40 && dy / (e.timeStamp - from) > .4;
  drag = null; sheet.classList.remove('drag');
  if (dy < 110 && !quick) { sheet.style.transform = ''; return; }
  sheet.style.transform = 'translateY(100%)';
  leaving = setTimeout(close, 180);
});
sheet.addEventListener('touchcancel', settle);
let timer;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => t.classList.remove('on'), 3000); }
const field = (n, l, v = '', attr = '') => `<label class="f">${l}<input name="${n}" value="${esc(v)}" ${attr}></label>`;
const select = (n, l, opts, v) => `<label class="f">${l}<select name="${n}">${opts.map(([a, b]) => `<option value="${esc(a)}" ${String(a) === String(v) ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></label>`;
const same = (a) => a.map((x) => [x, x]);
const form = (kind, id, title, body, del) => open(`<form data-form="${kind}" data-id="${esc(id ?? '')}"><h2 id="sheet-title">${title}</h2>${body}
  <div class="row"><button class="btn main grow" type="submit">저장</button><button class="grow" type="button" data-act="close">취소</button>${del ? `<button class="btn del" type="button" data-act="${del[0]}" data-id="${esc(del[1])}">삭제</button>` : ''}</div></form>`);
const dayOptions = () => S.days.map((d) => [d.date, `${label(d.date)} ${d.city}`]);
const number = (s) => Number(String(s).replace(/[,\s]/g, ''));

function placeSelect(it, pid) {
  const v = it?.stay ? 'stay:' + it.stay : it?.p ?? pid ?? '';
  const opt = (k, n) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`;
  const all = Object.entries(PLACES);
  return `<label class="f">장소<select name="p">${opt('', '없음 또는 직접 입력')}${opt('stay:h1', '다낭 숙소')}${opt('stay:h2', '나트랑 숙소')}
    ${Object.entries(AREAS).map(([ar, an]) => Object.entries({ ...PLACE_CATS, etc: '공항·병원' }).map(([c, cn]) => { const ps = all.filter(([, p]) => p.area === ar && p.cat === c && c !== 'stay'); return ps.length ? `<optgroup label="${an} ${cn}">${ps.map(([k, p]) => opt(k, p.ko)).join('')}</optgroup>` : ''; }).join('')).join('')}</select></label>`;
}
const KIND_OF = { sight: '관광', park: '관광', food: '식사', cafe: '식사', spa: '휴식', shop: '쇼핑' };
function itemForm(it, date, pid) {
  const pp = PL(pid);
  form('item', it?.id, it ? '일정 수정' : '일정 추가', `${field('title', '무엇을 하나요?', it?.title ?? pp?.ko, 'required maxlength="80"')}
    <div class="two">${select('date', '날짜', dayOptions(), date)}${field('time', '시각', it ? timeOf(it) : '', 'type="time"')}</div>
    <div class="two">${field('dur', '머무는 시간(분)', it?.dur ?? 60, 'type="number" min="0" max="1440" step="5"')}${select('kind', '종류', same(KINDS), it?.kind ?? KIND_OF[pp?.cat] ?? '관광')}</div>
    ${select('walk', '걷는 정도', WALK.map((w, i) => [i, w]), it?.walk ?? 1)}
    ${placeSelect(it, pid)}
    <details ${it?.vi ? 'open' : ''}><summary>목록에 없는 장소 직접 넣기</summary>${field('vi', '베트남어 장소 이름이나 주소', it?.vi)}${field('ll', '구글 지도 좌표 (선택)', it?.ll?.join(', '), 'placeholder="예: 16.0683, 108.2249"')}<p class="sub">구글 지도에서 장소를 길게 누르면 좌표가 나옵니다. 넣으면 지도와 이동 시간에 표시됩니다.</p></details>
    <label class="f">메모<textarea name="note" rows="3">${esc(it?.note)}</textarea></label>`, it && ['delItem', it.id]);
}

// 앱에 넣어 둔 사진. 여러 장이면 옆으로 넘겨 보고, 출처와 이용 조건을 함께 보여준다
const ORIGIN = Object.fromEntries(DAYS.flatMap((d) => d.items.map((x) => [x.id, x.p])));
const itemPhotos = (it) => ITEM_PHOTOS[it.id] && it.p === ORIGIN[it.id] ? ITEM_PHOTOS[it.id] : PHOTOS[it.stay ? booking(it.stay)?.pid : it.p];
function gallery(names) {
  if (!names?.length) return '';
  return `${names.length > 1 ? `<p class="sub count">사진 ${names.length}장. 옆으로 넘겨 보세요.</p>` : ''}<div class="gallery${names.length > 1 ? ' many' : ''}" ${names.length > 1 ? 'tabindex="0" role="group" aria-label="사진"' : ''}>${names.map((n) => {
    const f = IMAGES[n];
    return `<figure class="photo"><img src="img/${n}.webp" width="${f.w}" height="${f.h}" alt="${esc(f.cap)}"><figcaption>${f.ex ? `<b>${esc(f.cap)} 예시이며 이곳 사진이 아닙니다.</b>` : esc(f.cap)}<br>사진: <a href="${esc(f.src)}" target="_blank" rel="noopener">${esc(f.by)}</a>, ${f.licUrl ? `<a href="${esc(f.licUrl)}" target="_blank" rel="noopener">${esc(f.lic)}</a>` : esc(f.lic)}</figcaption></figure>`;
  }).join('')}</div>`;
}
const googleSlot = '<section class="rating"><h3>구글 지도와 평점</h3><div class="gmap"></div></section>';
const fillGoogle = (p) => p && showGoogle(sheet.querySelector('.gmap'), googleName(p), p.ko);
const facts = (p) => `<p style="margin-top:.7rem">${p.desc ?? ''}</p>${p.tip ? `<p class="note" style="margin-top:.7rem"><b>부모님과 갈 때:</b> ${p.tip}</p>` : ''}${p.hours || p.price || p.shows ? `<dl class="facts">${p.hours ? `<dt>영업시간</dt><dd>${p.hours}</dd>` : ''}${p.price ? `<dt>가격</dt><dd>${p.price}</dd>` : ''}${p.shows ? `<dt>공연</dt><dd>${p.shows}</dd>` : ''}</dl>` : ''}`;

// 받침에 맞춰 '로/으로'를 붙인다
const ro = (s) => { const c = (s.charCodeAt(s.length - 1) - 0xac00) % 28; return s + (c > 0 && c !== 8 && /[가-힣]$/.test(s) ? '으로' : '로'); };

// ---------- AI에게 물어보기 ----------
// 답은 휴대폰에 설치된 AI 앱에서 본다. 여기서는 일정과 조건을 붙인 질문만 만들어 넘긴다.
let asking;
const PARTY = '성인 5명(60세 이상 3명, 최고령 70대)이 베트남 여행을 합니다.';
const dayText = (day) => `${label(day.date)} ${day.city} 일정:\n${sorted(day).map((i) => `- ${timeOf(i) || '시간 미정'} ${nameOf(i)} (${i.dur ? spend(i.dur) + ', ' : ''}${WALK[i.walk] ?? WALK[0]})`).join('\n')}`;
function askAbout(id) {
  if (!id) {
    const day = S.days.find((d) => d.date === selected);
    return { about: `${label(day.date)} ${day.city}`, context: `${PARTY}\n\n${dayText(day)}`,
      ideas: ['이 일정에서 부모님께 무리한 부분과 대안을 알려주세요.', '비가 오면 어떻게 바꾸면 좋을까요?', '이 날 무엇을 입고 챙겨야 할까요?'] };
  }
  const [d, it] = id.startsWith('i:') ? findItem(id.slice(2)) : [], p = it ? placeOf(it) : PL(id.slice(2));
  const name = it ? nameOf(it) : p.ko, food = ['food', 'cafe'].includes(p?.cat);
  const day = d ?? S.days.find((x) => x.date === visitsOf(p.id)[0]?.date);
  return { about: name, context: `${PARTY}\n\n물어볼 곳: ${[name, p?.vi, p?.addr].filter(Boolean).join(', ')}${day ? `\n\n${dayText(day)}` : ''}`,
    ideas: food ? ['부모님이 드시기 좋은 메뉴와 주문하는 방법을 알려주세요.', '이 근처에서 5명이 가기 좋은 다른 식당을 알려주세요.', '예약이 필요한지, 붐비는 시간은 언제인지 알려주세요.']
      : p?.cat === 'stay' ? ['부모님과 5명이 묵기에 어떤지, 객실은 어떻게 나누면 좋을지 알려주세요.', '주변에 걸어서 갈 만한 곳을 알려주세요.']
      : p ? ['부모님이 덜 걷고 볼 수 있는 순서를 알려주세요.', '비가 오면 대신 갈 만한 가까운 곳을 알려주세요.', '이곳의 역사와 볼거리를 쉽게 설명해 주세요.']
      : ['이때 부모님을 위해 무엇을 준비하면 좋을까요?', '이 시간을 더 편하게 보내는 방법을 알려주세요.'] };
}
function askText() {
  const q = $('#ask-q').value.trim();
  if (!q) { toast('질문을 적어 주세요'); $('#ask-q').focus(); return ''; }
  return `${q}\n\n${asking.context}\n\n조건: 오래 걷기 어렵고, 낮에 한 번은 쉬어야 합니다. 영업시간이나 가격은 출처와 함께 알려주고, 확실하지 않으면 그렇다고 말해주세요.`;
}

const acts = {
  close,
  day: (id) => { selected = id; render(); $('.days [aria-current]').focus({ preventScroll: true }); },
  done: (id, el) => { S.done[id] = el.checked; save(); render(); },
  whose: (id) => { who = id; render(); document.querySelector(`[data-act=whose][data-id=${id}]`)?.focus({ preventScroll: true }); },
  packing: (id) => { packing = id; render(); document.querySelector(`[data-act=packing][data-id=${id}]`)?.focus({ preventScroll: true }); },
  mapKind(k) {
    if (k === 'google' && !navigator.onLine) return toast('구글 지도는 인터넷이 연결되면 볼 수 있습니다.');
    numbered = k === 'number'; render(); document.querySelector(`[data-act=mapKind][data-id=${k}]`)?.focus({ preventScroll: true });
  },
  iam: (k) => { S.me = Number(k); person = 0; who = packing = 'all'; save(); render(true); },
  whoami: () => { S.me = null; save(); render(true); },
  person: (k) => { person = Number(k); render(); document.querySelector(`[data-act=person][data-id="${k}"]`)?.focus({ preventScroll: true }); },
  names: () => form('names', '', '이름 바꾸기', `<p class="sub">이름은 이 휴대폰에만 저장됩니다.</p>${S.names.map((n, k) => personal() && k !== S.me ? '' : field('n' + k, personal() ? '내 이름' : k ? `가족 ${k}` : '대표(나)', n, 'maxlength="12"')).join('')}`),
  tick(id) {
    const [k, x] = id.split('|'); S.packs[k][x] = !S.packs[k][x]; save(); render();
    document.querySelector(`[data-act=tick][data-id="${id}"]`)?.focus({ preventScroll: true });
  },
  check(id, el) { const [k, x] = id.split('|'); if (x) S.packs[k][x] = el.checked; else S.checks[id] = el.checked; save(); render(); },
  size: (id) => { S.size = Number(id); save(); render(); },
  item(id) {
    const [d, it] = findItem(id); if (!it) return;
    const p = placeOf(it);
    open(`<p class="sub">${label(d.date)} ${esc(timeOf(it))}</p><h2 id="sheet-title">${esc(nameOf(it))}</h2><p><span class="tag">${esc(it.kind)}</span><span class="tag">${WALK[it.walk] ?? WALK[0]}</span>${it.dur ? `<span class="tag">${spend(it.dur)}</span>` : ''}${tentative(it) ? hot : ''}</p>
      ${it.note ? `<p style="margin-top:.7rem">${esc(it.note)}</p>` : ''}${gallery(itemPhotos(it))}${p ? googleSlot : ''}${p?.id ? facts(p) : ''}${p ? `<p class="sub" lang="vi" style="margin-top:.5rem">${esc([p.vi, p.addr].filter(Boolean).join(', '))}</p>` : ''}
      ${it.stay && !p ? '<p class="note" style="margin-top:.7rem">숙소를 정하면 지도와 택시 카드가 생깁니다.</p>' : ''}
      <div class="row">${placeButtons(p, it.id)}<button class="grow" data-act="editItem" data-id="${esc(it.id)}">수정·날짜 이동</button><button class="grow" data-act="ask" data-id="i:${esc(it.id)}">AI에게 물어보기</button><button class="grow" data-act="close">닫기</button></div>
      ${it.opts?.length > 1 ? `<h3 style="margin-top:1.4rem">다른 추천으로 바꾸기</h3>${it.opts.filter((o) => o !== it.p && PL(o)).map((o) => `<button class="pl" data-act="pick2" data-id="${esc(it.id)}|${o}"><i class="dot ${PLACES[o].cat}">${GLYPH[PLACES[o].cat]}</i><span><b>${PLACES[o].ko}</b>${PLACES[o].badge ? `<span class="badge">${PLACES[o].badge}</span>` : ''}<span class="desc">${PLACES[o].desc}</span></span></button>`).join('')}` : ''}`);
    fillGoogle(p);
  },
  pick2(id) { const [i, o] = id.split('|'), it = findItem(i)[1]; it.p = o; save(); close(); render(); toast(`${ro(PLACES[o].ko)} 바꿨습니다`); },
  filter(id) { const [k, v] = id.split(':'); F[k] = v; render(); document.querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true }); },
  find() { const d = S.days.find((x) => x.date === selected); F.area = selected >= '2027-01-25' ? 'nt' : d.city.includes('호이안') ? 'ha' : 'dn'; F.cat = 'all'; location.hash = 'map'; },
  findStay(id) { F.area = (id ? id === 'h2' : (current() === 'today' ? today() : selected) >= '2027-01-25') ? 'nt' : 'dn'; F.cat = 'stay'; if (location.hash === '#map') render(); else location.hash = 'map'; },
  locate: () => locate(() => toast('위치를 찾지 못했습니다. 휴대폰의 위치 권한을 확인하세요.')),
  place(id) {
    const p = PL(id), stay = p.area === 'nt' ? 'h2' : 'h1';
    open(`<p class="sub">${AREAS[p.area]} · ${PLACE_CATS[p.cat]} · ${fromStay(p)}</p><h2 id="sheet-title">${p.ko}</h2>${p.badge ? `<p><span class="badge">${p.badge}</span></p>` : ''}
      ${visitsOf(id).map((v) => `<button class="when" data-act="goDay" data-id="${v.date}"><span><b>${esc(v.text)}</b>${v.title ? `<br>${esc(v.title)}` : ''}</span><span>그날 일정 보기</span></button>`).join('') || `<p class="sub">${esc(maybeOf(id).map((v) => v.text).join(', ') || '아직 일정에 없습니다.')}</p>`}${gallery(PHOTOS[id])}${googleSlot}${facts(p)}<p class="sub" lang="vi" style="margin-top:.5rem">${esc(p.vi)}, ${esc(p.addr)}</p>
      <div class="row">${p.cat === 'stay' ? `<button class="btn main grow" data-act="setStay" data-id="${stay}|${id}">우리 숙소로 정하기</button>` : `<button class="btn main grow" data-act="addPlace" data-id="${id}">일정에 추가</button>`}${placeButtons(p, 'p:' + id)}<button class="grow" data-act="zoom" data-id="${id}">지도에서 크게 보기</button><button class="grow" data-act="ask" data-id="p:${id}">AI에게 물어보기</button><button class="grow" data-act="close">닫기</button></div>`);
    fillGoogle(p);
  },
  goDay(id) { close(); selected = id; if (location.hash === '#plan') render(true); else location.hash = 'plan'; },
  zoom(id) { close(); focusOn(coordOf(PL(id))); $('#slot')?.scrollIntoView({ block: 'center' }); },
  addPlace(id) {
    const inArea = (d) => ({ dn: ['2027-01-22', '2027-01-24'], ha: ['2027-01-24', '2027-01-24'], nt: ['2027-01-25', '2027-01-29'] })[PLACES[id].area].every((x, i) => i ? d <= x : d >= x);
    itemForm(null, inArea(selected) ? selected : ({ dn: '2027-01-22', ha: '2027-01-24', nt: '2027-01-28' })[PLACES[id].area], id);
  },
  setStay(id) {
    const [h, pid] = id.split('|'), b = booking(h), p = PLACES[pid];
    if (!b) return;
    if ((b.vi || b.addr) && b.pid !== pid && !confirm(`지금 넣어둔 숙소를 ${ro(p.ko)} 바꿀까요?`)) return;
    Object.assign(b, { pid, vi: p.vi, addr: p.addr, ll: null }); save(); close(); render(); toast(`${ro(p.ko)} 정했습니다. 실제 예약은 따로 하셔야 합니다.`);
  },
  editItem: (id) => { const [d, it] = findItem(id); itemForm(it, d.date); },
  add: () => itemForm(null, selected),
  delItem(id) {
    const [d, it] = findItem(id);
    if (!confirm(`'${it.title}' 일정을 삭제할까요?`)) return;
    d.items = d.items.filter((x) => x.id !== id); delete S.done[id]; save(); close(); render(); toast('삭제했습니다');
  },
  swap() {
    const day = S.days.find((d) => d.date === selected);
    const others = S.days.filter((d) => d.date !== day.date && d.area === day.area);
    open(`<h2 id="sheet-title">어느 날과 맞바꿀까요?</h2><p class="sub">두 날의 일정이 통째로 바뀝니다.</p>${others.map((d) => `<button class="ex" data-act="doSwap" data-id="${d.date}"><span><b>${label(d.date)}</b><br>${esc(d.title)}</span><span>바꾸기</span></button>`).join('')}<div class="row"><button class="grow" data-act="close">취소</button></div>`);
  },
  doSwap(id) {
    const a = S.days.find((d) => d.date === selected), b = S.days.find((d) => d.date === id);
    for (const k of ['items', 'city', 'title', 'tip', 'rain']) [a[k], b[k]] = [b[k], a[k]];
    save(); close(); render(); toast(`${label(b.date)} 일정과 바꿨습니다. 차량과 입장권 예약도 확인하세요.`);
  },
  ask(id) {
    asking = askAbout(id);
    open(`<p class="sub">${esc(asking.about)}</p><h2 id="sheet-title">AI에게 물어보기</h2>
      <div class="asks">${asking.ideas.map((q, n) => `<button data-act="askPick" data-id="${n}">${esc(q)}</button>`).join('')}</div>
      <label class="f">질문<textarea id="ask-q" rows="3" maxlength="500">${esc(asking.ideas[0])}</textarea></label>
      <details><summary>함께 보내는 내용 보기</summary><p class="sub ctx">${esc(asking.context)}</p></details>
      <p class="sub" style="margin-top:.7rem">${navigator.share ? '공유 창에서 쓰시는 AI 앱을 고르세요. 앱이 보이지 않으면 질문을 복사해 붙여 넣으세요.' : '이 브라우저는 공유 창을 열 수 없습니다. 질문을 복사해 AI 앱에 붙여 넣으세요.'}</p>
      <div class="row">${navigator.share ? '<button class="btn main grow" data-act="askShare">AI 앱으로 보내기</button>' : ''}<button class="${navigator.share ? '' : 'btn main '}grow" data-act="askCopy">질문 복사</button><button class="grow" data-act="close">닫기</button></div>`);
  },
  askPick: (n) => { $('#ask-q').value = asking.ideas[n]; $('#ask-q').focus(); },
  async askShare() {
    const text = askText(); if (!text) return;
    try { await navigator.share({ text }); close(); }
    catch (e) { if (e.name !== 'AbortError') toast('공유 창을 열지 못했습니다. 질문 복사를 눌러 주세요.'); }
  },
  async askCopy() {
    const text = askText(); if (!text) return;
    try { await navigator.clipboard.writeText(text); close(); toast('질문을 복사했습니다. 쓰시는 AI 앱에 붙여넣으세요.'); }
    catch { open(`<h2 id="sheet-title">아래 글을 길게 눌러 복사하세요</h2><label class="f">질문<textarea rows="12" readonly>${esc(text)}</textarea></label><div class="row"><button class="grow" data-act="close">닫기</button></div>`); }
  },
  taxi(id) {
    const p = id.startsWith('b:') ? placeOf({ stay: id.slice(2) }) : id.startsWith('p:') ? PL(id.slice(2)) : placeOf(findItem(id)[1]);
    if (!p) return;
    open(`<p class="addr" lang="vi">Xin chào! Cho tôi đến địa chỉ này:</p><h2 id="sheet-title" class="big" lang="vi">${esc(p.vi)}</h2><p class="addr" lang="vi">${esc(p.addr)}</p><p class="addr" lang="vi" style="margin-top:1rem">Cảm ơn!</p><p class="sub" style="margin-top:1rem">안녕하세요, 이 주소로 가주세요. 감사합니다.</p><div class="row push"><button class="btn main grow" data-act="close">닫기</button></div>`, true);
  },
  phrase(id) {
    const [g, i] = id.split('-').map(Number), [ko, vi, say] = PHRASES[g].items[i];
    open(`<p class="sub">${ko}</p><h2 id="sheet-title" class="big" lang="vi">${vi}</h2><p class="addr">${say}</p><p class="sub novoice" role="status"></p><div class="row push"><button class="grow" data-act="speak" data-id="${id}">소리로 듣기</button><button class="btn main grow" data-act="close">닫기</button></div>`, true);
  },
  speak(id) {
    const [g, i] = id.split('-').map(Number);
    const voice = window.speechSynthesis?.getVoices().find((v) => v.lang.toLowerCase().startsWith('vi'));
    if (!voice) { sheet.querySelector('.novoice').textContent = '이 휴대폰에서 베트남어 음성을 찾지 못했습니다. 화면을 보여주세요.'; return; }
    const u = new SpeechSynthesisUtterance(PHRASES[g].items[i][1].replace(/\s*\(.*?\)/g, ''));
    u.voice = voice; u.lang = voice.lang; u.rate = .8;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  },
  booking(id) {
    const b = id && booking(id);
    form('booking', id, b ? '예약 수정' : '예약 추가', `${field('title', '이름', b?.title, 'required maxlength="80"')}
      <div class="two">${select('type', '종류', same(['항공', '숙소', '차량', '입장권', '기타']), b?.type ?? '차량')}${field('code', '예약번호', b?.code, 'autocomplete="off"')}</div>
      <div class="two">${field('date', '날짜', b?.date ?? selected, 'type="date" required')}${field('time', '시각', b?.time, 'type="time"')}</div>
      ${field('vi', '베트남어 이름 (호텔이면 영문 호텔명)', b?.vi)}${field('addr', '베트남어 주소', b?.addr)}${field('ll', '구글 지도 좌표 (선택)', b?.ll?.join(', '), 'placeholder="예: 16.0683, 108.2249"')}${field('phone', '전화번호', b?.phone, 'type="tel"')}
      <label class="f">메모<textarea name="memo" rows="2">${esc(b?.memo)}</textarea></label><label class="chk" style="border:0"><input type="checkbox" name="booked" ${b?.booked ?? true ? 'checked' : ''}><span>예약을 마쳤습니다</span></label>`,
      b && !BOOKINGS.some((x) => x.id === b.id) && ['delBooking', b.id]);
  },
  delBooking(id) { if (!confirm('이 예약을 삭제할까요?')) return; S.bookings = S.bookings.filter((b) => b.id !== id); save(); close(); render(); },
  expense(id) {
    const e = S.expenses.find((x) => x.id === id);
    form('expense', id, e ? '지출 수정' : '지출 기록', `<div class="two">${field('amount', '금액', e?.amount, 'inputmode="decimal" required autocomplete="off"')}${select('cur', '통화', [['VND', '베트남 동'], ['KRW', '원']], e?.cur ?? 'VND')}</div><p class="sub" id="pv" style="margin-top:.4rem"></p>
      <div class="two">${select('cat', '분류', same(CATS), e?.cat ?? '식비')}${field('date', '날짜', e?.date ?? today(), 'type="date" required')}</div>${field('title', '내용 (선택)', e?.title, 'maxlength="80"')}`, e && ['delExpense', e.id]);
  },
  delExpense(id) { if (!confirm('이 지출을 삭제할까요?')) return; S.expenses = S.expenses.filter((e) => e.id !== id); save(); close(); render(); },
  rate: () => form('rate', '', '환율과 인원', `${field('rate', '100동은 몇 원인가요?', S.rate, 'inputmode="decimal" required')}${field('people', '여행 인원', S.people, 'type="number" min="1" max="30" required')}`),
  async export() {
    const name = `베트남여행-${today()}.json`;
    const file = new File([JSON.stringify(S, null, 1)], name, { type: 'application/json' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: '베트남 여행 일정' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1e4); toast('파일로 저장했습니다');
  },
  pick: () => $('#file').click(),
  reset() { if (!confirm('고친 일정, 예약, 경비를 모두 지울까요? 되돌릴 수 없습니다.')) return; S = fresh(); save(); render(); toast('처음 상태로 되돌렸습니다'); },
};

// 저장할 내용을 S에 반영한다. 문제가 있으면 안내 문구를 돌려준다.
const parseLL = (s) => { if (!s?.trim()) return null; const v = s.replace(/[()]/g, '').split(',').map(Number); return isLL(v) && Math.abs(v[0]) <= 90 && Math.abs(v[1]) <= 180 ? v : undefined; };
const BAD_LL = '좌표는 16.0683, 108.2249 같은 모양으로 넣어주세요.';
const forms = {
  names(f) { S.names = NAMES.map((n, k) => 'n' + k in f ? f['n' + k].trim() || n : S.names[k]); },
  item(f, id) {
    const ll = parseLL(f.ll);
    if (ll === undefined) return BAD_LL;
    const [old, it] = findItem(id);
    const next = it ?? { id: uid() };
    // 시각이나 날짜를 직접 바꾸면 항공편 시각과의 연결을 끊는다
    if (it?.ref && (f.time !== timeOf(it) || old.date !== f.date)) { delete it.ref; delete it.offset; }
    Object.assign(next, { title: f.title.trim(), kind: f.kind, walk: Number(f.walk), note: f.note.trim() });
    if (!next.ref) next.time = f.time;
    next.dur = Math.max(0, Math.min(1440, Math.round(Number(f.dur) || 0)));
    delete next.p; delete next.stay;
    if (f.p.startsWith('stay:')) next.stay = f.p.slice(5); else if (f.p) next.p = f.p;
    if (next.opts && !next.opts.includes(next.p)) { if (next.p && next.p in PLACES) next.opts = [next.p, ...next.opts]; else delete next.opts; }
    next.vi = f.vi.trim(); next.ll = ll;
    if (old) old.items = old.items.filter((x) => x.id !== next.id);
    S.days.find((d) => d.date === f.date).items.push(next);
  },
  booking(f, id) {
    const ll = parseLL(f.ll);
    if (ll === undefined) return BAD_LL;
    const b = booking(id) ?? { id: uid() };
    if (b.pid && (f.vi.trim() !== b.vi || f.addr.trim() !== b.addr || ll)) delete b.pid; // 직접 고치면 추천 숙소 연결을 푼다
    b.ll = ll;
    Object.assign(b, { title: f.title.trim(), type: f.type, code: f.code.trim(), date: f.date, time: f.time, vi: f.vi.trim(), addr: f.addr.trim(), phone: f.phone.trim(), memo: f.memo.trim(), booked: 'booked' in f });
    if (!booking(b.id)) S.bookings.push(b);
  },
  expense(f, id) {
    const amount = number(f.amount);
    if (!(amount > 0 && Number.isFinite(amount))) return '금액을 숫자로 입력하세요.';
    const e = S.expenses.find((x) => x.id === id) ?? { id: uid() };
    Object.assign(e, { amount, cur: f.cur, cat: f.cat, date: f.date, title: f.title.trim() });
    if (!S.expenses.includes(e)) S.expenses.push(e);
  },
  rate(f) {
    const r = number(f.rate), p = Math.floor(Number(f.people));
    if (!(r > 0 && Number.isFinite(r) && p >= 1)) return '0보다 큰 숫자를 입력하세요.';
    S.rate = r; S.people = p;
  },
};

// ---------- 이벤트 ----------
document.addEventListener('click', (e) => {
  if (e.target === sheet) return close();
  const el = e.target.closest('[data-act]');
  if (el?.tagName === 'A') e.preventDefault();
  if (el && el.type !== 'checkbox') acts[el.dataset.act](el.dataset.id, el);
});
async function importFile(input) {
  try {
    const s = upgrade(JSON.parse(await input.files[0].text()));
    if (!valid(s)) throw new Error('형식 오류');
    if (confirm('지금 휴대폰에 있는 내용을 이 파일 내용으로 바꿀까요?')) { const old = S; S = party({ ...s, size: old.size, me: old.me });
      // 개인이 자기 휴대폰에서 체크한 것은 대표 파일로 덮지 않는다
      if (personal() && Object.values(old.packs[old.me]).some(Boolean)) S.packs[S.me] = old.packs[old.me];
      save(); render(); toast('불러왔습니다'); }
  } catch { toast('이 앱에서 내보낸 파일이 아닙니다.'); }
  input.value = '';
}
document.addEventListener('change', (e) => {
  const { act, id } = e.target.dataset;
  if (e.target.type === 'checkbox' && act) {
    acts[act](id, e.target);
    document.querySelector(`[data-act="${act}"][data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
  }
  if (e.target.id === 'file' && e.target.files[0]) importFile(e.target);
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'cv') { const n = number(e.target.value); $('#ck').value = n > 0 ? won(n * S.rate / 100) : ''; }
  const f = e.target.closest('[data-form=expense]');
  if (f) { const n = number(f.amount.value); $('#pv').textContent = n > 0 && f.cur.value === 'VND' ? `${dong(n)}, 약 ${won(n * S.rate / 100)}` : ''; }
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target, { form: kind, id } = f.dataset;
  const err = forms[kind](Object.fromEntries(new FormData(f)), id);
  if (err) {
    f.querySelector('.err')?.remove();
    f.lastElementChild.insertAdjacentHTML('beforebegin', `<p class="note warn err" role="alert" style="margin-top:.8rem">${err}</p>`);
    return;
  }
  const ok = save(); close(); render(); if (ok) toast('저장했습니다');
});
addEventListener('hashchange', () => { if (sheet.open) close(); render(true); });
const tick = () => { if (!document.hidden && !sheet.open && current() === 'today' && shownMinute !== nowTime()) render(); };
document.addEventListener('visibilitychange', tick);
setInterval(tick, 20000);
for (const e of ['online', 'offline']) addEventListener(e, () => { if (!sheet.open && ['today', 'plan'].includes(current())) render(); });

// ---------- 오프라인 ----------
async function offlineStatus() {
  let ok = false;
  try { ok = Boolean((await navigator.serviceWorker.getRegistration())?.active); } catch { /* 지원 안 함 */ }
  const el = $('#off');
  if (el) el.textContent = ok ? '오프라인 준비가 끝났습니다. 데이터가 없어도 열립니다. 지도는 구글 지도에서 따로 저장하세요.' : '아직 오프라인 준비가 안 됐습니다. 인터넷에 연결된 상태로 앱을 다시 열어주세요.';
}
render();
if ('serviceWorker' in navigator) {
  // 새 버전이 올라오면 한 번만 새로 고친다
  if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { if (!sheet.open) location.reload(); }, { once: true });
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { if (current() === 'more') offlineStatus(); }).catch(() => {});
}
navigator.storage?.persist?.().catch(() => {});
