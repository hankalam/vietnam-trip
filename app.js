import { CHECKED_AT, DAYS, PLAN_B, UPDATE, SWAP, TUNE, LATE, CHECKED, CHECKED2, EASY, EASY2, DOKOPT, DOKOPT2, LATER, LATER2, KUU, PAST, BOOKINGS, CHECKS, LEAD, CHECK_WORDS, FORBIDDEN, PHRASES, PHRASE_WORDS, CONTACTS, SITUATIONS, SUGGEST, FEES, MEALS, TICKET, HOSPITALS, GUIDE, DAY_KIT } from './data.js';
import { GOOGLE_NAME, PLACES, PLACE_CATS, AREAS, WEEK } from './places.js';
import { IMAGES, PHOTOS, NEAR, ITEM_PHOTOS } from './photos.js';
import { RATING, RATED_AT, REVIEW } from './rating.js';
import { MENU } from './menu.js';
import { family as share, mine as my } from './share.js';
import { forecast, forecastAt, loadWeather, marketRate, SPOT_NAME } from './weather.js';
import { pdf, card, ics, vcf, csv, kml, textOf, saveFile, offlineState, fetchPhotos } from './download.js';
import { showGoogle, showRoute } from './google.js';
import { DOK, DOK_HOW, DOK_SAY, DOK_AT, DOK_URL } from './dok.js';
import { coordOf, legBetween, gate, straightKm, showMap, focusOn, locate } from './map.js';

const KEY = 'vietnam-trip-v2', OLD_KEY = 'vietnam-trip-v1';
const WALK = ['거의 안 걸음', '조금 걸음', '보통 걸음', '많이 걸음'];
const CATS = ['식비', '교통', '숙소', '항공', '관광', '마사지', '쇼핑', '기타'];
const KINDS = ['관광', '식사', '이동', '휴식', '숙소', '항공', '쇼핑'];
const TABS = [['today', '오늘'], ['plan', '일정'], ['map', '장소'], ['money', '경비'], ['more', '더보기']];
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const clone = (v) => JSON.parse(JSON.stringify(v));
const uid = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------- 저장 ----------
const fresh = () => ({
  v: 2, plan: 2, days: clone(DAYS), alts: clone(PLAN_B), use: {}, bookings: clone(BOOKINGS), checks: {}, done: {}, expenses: [],
  rate: 5.5, people: 5, party: 5, size: 0, mine: {}, skip: {}, boss: '', bossKey: '', kin: [], adds: [], myAdds: [], budget: 0, cash: [], // mine: 내 준비물 체크, boss: 총무의 표(가족과 공유), bossKey: 내 표(내 기기끼리만). 둘이 같으면 내가 총무다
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
// 새로 더한 장소를 저장된 일정에 한 번만 반영한다. 직접 고친 항목은 그대로 둔다
function renew(s) {
  const now = Object.fromEntries([...PAST, ...DAYS.flatMap((d) => d.items)].map((x) => [x.id, x])), { was, add, text } = UPDATE;
  const home = (id) => s.days.find((d) => d.items.some((x) => x.id === id)), item = (id) => home(id)?.items.find((x) => x.id === id);
  const same = (id) => { const x = item(id); return !x || (x.time === was[id][0] && x.dur === was[id][1] && (x.p ?? '') === (was[id][2] ?? '')); };
  const go = Object.keys(add).filter((id) => home(add[id][0]) && !item(id) && add[id].every((x) => !was[x] || same(x)));
  const fresh = Object.keys(was).filter((id) => item(id) && same(id));
  for (const id of go) home(add[id][0]).items.push(clone(now[id]));
  for (const id of fresh) { const d = home(id); if (now[id]) Object.assign(item(id), { time: now[id].time, dur: now[id].dur }); else d.items = d.items.filter((x) => x.id !== id); }
  const [title, tip, date] = text[0], to = DAYS.find((d) => d.date === date);
  for (const d of s.days) { if (d.title === title) d.title = to.title; if (d.tip === tip) d.tip = to.tip; }
  for (const d of Array.isArray(s.alts) ? s.alts : []) if (typeof d?.tip === 'string') d.tip = d.tip.replace(...text[1]);
}
function swap(s, M, plan) {
  const to = (p) => M.place[p] ?? p, now = [...[...DAYS, ...PLAN_B].flatMap((d) => d.items), ...PAST];
  const all = [...s.days, ...(Array.isArray(s.alts) ? s.alts : [])].filter((d) => Array.isArray(d?.items));
  for (const d of all) {
    const fresh = Object.entries(M.add).filter(([id, by]) => d.items.some((x) => x.id === by && (!M.drop[by] || M.drop[by].includes(x.p))) && !d.items.some((x) => x.id === id));
    d.items = d.items.filter((x) => !M.drop[x.id]?.includes(x.p)).concat(fresh.map(([id]) => clone(now.find((x) => x.id === id))));
  }
  for (const b of s.bookings) if (M.book[b.id] && !b.time) { b.time = M.book[b.id]; b.booked = true; }
  for (const d of [...s.days, ...(Array.isArray(s.alts) ? s.alts : [])]) for (const [was, text] of M.text) for (const k of ['title', 'tip']) if (typeof d?.[k] === 'string') d[k] = d[k].replace(was, text);
  for (const x of [...s.days, ...(Array.isArray(s.alts) ? s.alts : [])].flatMap((d) => Array.isArray(d?.items) ? d.items : [])) {
    if (!isObj(x)) continue;
    if (x.p) x.p = to(x.p);
    if (Array.isArray(x.opts)) x.opts = [...new Set(x.opts.map(to))];
    for (const [k, [was, now]] of Object.entries(M.item[x.id] ?? {})) if (JSON.stringify(x[k]) === JSON.stringify(was)) { if (now === undefined) delete x[k]; else x[k] = clone(now); }
  }
  s.plan = plan;
}
const party = (s) => {
  if (!(s.plan >= 2)) renew(s);
  if (!(s.plan >= 3)) swap(s, SWAP, 3);
  if (!(s.plan >= 4)) swap(s, TUNE, 4);
  if (!(s.plan >= 5)) swap(s, LATE, 5);
  if (!(s.plan >= 6)) swap(s, CHECKED, 6);
  if (!(s.plan >= 7)) swap(s, CHECKED2, 7);
  if (!(s.plan >= 8)) swap(s, EASY, 8);
  if (!(s.plan >= 9)) swap(s, EASY2, 9);
  if (!(s.plan >= 10)) swap(s, DOKOPT, 10);
  if (!(s.plan >= 11)) swap(s, DOKOPT2, 11);
  if (!(s.plan >= 12)) swap(s, LATER, 12);
  if (!(s.plan >= 13)) swap(s, LATER2, 13);
  if (!(s.plan >= 14)) swap(s, KUU, 14);
  for (const x of s.days.flatMap((d) => d.items)) {
    if (GONE[x.p]) x.p = GONE[x.p];
    if (x.opts) x.opts = [...new Set(x.opts.map((o) => GONE[o] ?? o))];
  }
  // 예전 기록에서 이 휴대폰 주인의 체크만 가져온다
  if (!isObj(s.mine)) {
    s.mine = { ...(Array.isArray(s.packs) ? s.packs[s.me ?? 0] : null) };
    for (const [id] of CHECKS.flatMap((g) => g.items)) if (!LEAD.has(id) && s.checks[id]) { s.mine[id] = true; delete s.checks[id]; }
  }
  delete s.lead; // 예전의 '공통 항목도 체크하기' 설정. 총무 한 사람으로 바꿨다
  for (const k of ['boss', 'bossKey']) if (typeof s[k] !== 'string') s[k] = '';
  if (!isObj(s.skip)) s.skip = {};
  // 총무가 하던 것을 각자 챙기는 것으로 바꾸면, 총무가 해 둔 체크는 총무 자신의 것으로 옮긴다
  if (s.boss && s.boss === s.bossKey) for (const [id] of CHECKS.flatMap((g) => g.items)) if (!LEAD.has(id) && s.checks[id]) { s.mine[id] = true; delete s.checks[id]; }
  for (const id of Object.keys(s.mine)) if (LEAD.has(id)) { if (s.mine[id]) s.checks[id] = true; delete s.mine[id]; } // 각자에서 총무로 옮긴 항목
  for (const d of s.days) delete d.rain; // 예전의 '비가 오거나 힘들면' 안내. 2안으로 바꿨다
  // 2안(비 올 때)과, 2안으로 가기로 한 날짜. 비 올 때로 바꾸기 전의 2안(번호가 z로 시작)은 직접 추가한 것만 남기고 새것으로 바꾼다
  s.alts = PLAN_B.map((b) => (Array.isArray(s.alts) ? s.alts : []).find((d) => isObj(d) && d.date === b.date && Array.isArray(d.items) && d.items.every((x) => isObj(x) && typeof x.id === 'string' && validTime(x.time))) ?? clone(b))
    .map((d, i) => d.items.some((x) => x.id.startsWith('z')) ? { ...clone(PLAN_B[i]), items: [...clone(PLAN_B[i].items), ...d.items.filter((x) => x.id.startsWith('u'))] } : d);
  if (!isObj(s.use)) s.use = {};
  for (const date of Object.keys(s.use)) if (!PLAN_B.some((b) => b.date === date)) delete s.use[date];
  // 가족 연락처, 직접 추가한 준비물(총무·내 것), 예산
  for (const k of ['kin', 'adds', 'myAdds']) s[k] = Array.isArray(s[k]) ? s[k].filter((x) => isObj(x) && typeof x.id === 'string') : [];
  // 환전 기록. 정산은 없앴으므로 예전에 적은 사람 목록은 지운다
  s.cash = (Array.isArray(s.cash) ? s.cash : []).filter((c) => isObj(c) && typeof c.id === 'string' && Number.isFinite(c.vnd) && c.vnd > 0 && validDate(c.date));
  delete s.payers;
  for (const e of s.expenses) delete e.split;
  if (!(Number.isFinite(s.budget) && s.budget >= 0)) s.budget = 0;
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
  share.touch(); my.touch();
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
// 1안과 2안. 날짜마다 가기로 정한 안이 오늘 화면, 장소의 방문 날짜, 달력에 쓰인다
const dayA = (date) => S.days.find((d) => d.date === date), dayB = (date) => S.alts.find((d) => d.date === date);
const isB = (day) => S.alts.includes(day);
const chosen = (date) => S.use[date] ? dayB(date) : dayA(date);
const chosenDays = () => S.days.map((d) => chosen(d.date));
let tab = null; // 일정 화면에서 보고 있는 안. 비어 있으면 정한 안
const shown = () => ((tab ?? (S.use[selected] ? 'b' : 'a')) === 'b' && dayB(selected)) || dayA(selected);
const findItem = (id) => { for (const d of [...S.days, ...S.alts]) { const it = d.items.find((x) => x.id === id); if (it) return [d, it]; } return []; };

// ---------- 장소와 돈 ----------
const dokTag = (p) => p?.dok ? `<span class="badge dok">도깨비 ${(p.dok.match(/\d+(?:~\d+)?%/) || ['할인'])[0]}</span>` : '';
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
// 식당·카페 사진은 남의 후기 사진이라 앱에 담지 않고, 구글 지도의 장소 화면(사진과 후기)을 연다
const photoLink = (p, has) => p && p.cat !== 'stay' ? `<p class="photolink"><a class="btn" href="${mapUrl(p)}${REVIEW[p.id] ? '&query_place_id=' + REVIEW[p.id] : ''}" target="_blank" rel="noopener">구글 지도에서 ${has ? '사진 더 보기' : '이곳 실제 사진 보기'}</a><span class="sub">손님들이 올린 사진과 후기를 볼 수 있습니다. 인터넷이 필요합니다.</span></p>` : '';
// 후기 수를 누르면 구글 후기 목록이 열린다. 버튼 안에 넣을 때는 link를 끈다
const stars = (id, link = true) => RATING[id] ? `<span class="rate"><span aria-hidden="true">★</span><span class="hide">구글 평점</span> <b>${RATING[id][0].toFixed(1)}</b> ${link && REVIEW[id] ? `<a class="rv" href="https://search.google.com/local/reviews?placeid=${REVIEW[id]}&hl=ko" target="_blank" rel="noopener" aria-label="${esc(PLACES[id].ko)} 구글 후기 ${RATING[id][1].toLocaleString()}개 보기">후기 ${RATING[id][1].toLocaleString()}개</a>` : `후기 ${RATING[id][1].toLocaleString()}개`}</span>` : '';
const openMap = (p) => p?.vi ? `<a class="gopen" href="${esc(mapUrl(p))}" target="_blank" rel="noopener" aria-label="${esc(p.ko)} 구글 지도에서 열기">구글 지도에서 열기</a>` : '';
const placeButtons = (p, key) => p?.vi ? `<a class="btn grow" href="${esc(mapUrl(p))}" target="_blank" rel="noopener">구글 지도에서 열기</a><button class="btn sun grow" data-act="taxi" data-id="${esc(key)}">기사님께 보여주기</button>` : '';
const won = (n) => Math.round(n).toLocaleString('ko-KR') + '원';
const dong = (n) => Math.round(n).toLocaleString('ko-KR') + '동';
const inWon = (e) => e.cur === 'KRW' ? e.amount : e.amount * S.rate / 100;
const total = () => S.expenses.reduce((a, e) => a + inWon(e), 0);

// ---------- 화면 ----------
let selected = DAYS.some((d) => d.date === today()) ? today() : DAYS[0].date;
const head = (t, s = '') => `<header class="head"><h1>${t}</h1>${s ? `<p class="sub">${s}</p>` : ''}</header>`;
const back = (t, s) => `<p style="padding-top:calc(.8rem + env(safe-area-inset-top))"><a class="btn" href="#more">더보기로</a></p>${head(t, s)}`;
const whatOf = ([id, text, must, why]) => `<span><span class="what">${text}</span>${must ? ' <b class="must">필수</b>' : ''} <span class="tag who">${common(id) ? '총무' : '각자'}</span>${why ? `<br><span class="sub">${why}</span>` : ''}</span>`;
// 내 준비물은 누구나, 총무가 챙길 것은 총무의 기기에서만 체크한다
const chief = () => Boolean(S.boss) && S.boss === S.bossKey;
const claim = () => { S.bossKey ||= uid(); S.boss = S.bossKey; };
const common = (id) => LEAD.has(id) || id.startsWith('add-');
const ok = ([id]) => Boolean((common(id) ? S.checks : S.mine)[id]);
// 나에게 필요 없다고 표시한 것. 세지 않고 취소선으로 보여준다
const skipped = ([id]) => !common(id) && Boolean(S.skip[id]);
const added = () => ({ group: '직접 추가한 것', items: [...S.adds, ...S.myAdds].map((x) => [x.id, esc(x.text), 0, '']) });
const check = (x) => common(x[0]) && !chief()
  ? `<div class="look${ok(x) ? ' got' : ''}"><span class="mark" aria-hidden="true">${ok(x) ? '✓' : ''}</span><span class="sr">${ok(x) ? '완료' : '아직 안 함'}</span>${whatOf(x)}</div>`
  : `<label class="chk todo${skipped(x) ? ' skip' : ''}"><input type="checkbox" data-act="check" data-id="${x[0]}" ${ok(x) ? 'checked' : ''} ${skipped(x) ? 'disabled' : ''}>${whatOf(x)}</label>`;
const phrases = (g, show = () => true) => PHRASES[g].items.map(([ko, vi, say], i) => !show(PHRASES[g].items[i]) ? '' : `<div class="ph"><p><span class="sub">${ko}</span><b lang="vi">${vi}</b><span class="sub">${say}</span></p><button class="say" data-act="speak" data-id="${g}-${i}" aria-label="${ko} 베트남어로 듣기">${icon('sound')}</button></div>`).join('');
const hot = '<span class="tag hot">시간 미확정</span>';

// 그날 요일의 영업시간. 요일마다 다른 곳은 WEEK(일~토)에서, 아니면 장소의 영업시간. 장소나 날짜를 바꾸면 그릴 때 다시 계산된다
const hoursOn = (p, date) => WEEK[p.id]?.[at(date).getDay()] ?? p.hours;
const hoursTag = (p, day) => { const h = p && day && p.cat !== 'stay' && hoursOn(p, day.date); return h ? (h === '휴무' ? `<span class="tag hot">${wk(day.date)}요일 휴무</span>` : `<span class="hrs">영업시간: ${esc(h)} (${wk(day.date)})</span>`) : ''; };
function itemRow({ it, leg, late, start, no, spot }) {
  const day = [...S.days, ...S.alts].find((d) => d.items.includes(it)), cost = costTag(it, day);
  const at = placeOf(it), rated = stars(it.stay ? booking(it.stay)?.pid : it.p);
  const p = !it.stay && PL(it.p);
  return `${leg ? `<li class="leg ${leg.walk ? 'walk' : ''}"><span class="lt">${start != null ? `<b>${clock(start - leg.min)}</b> 출발` : ''}</span><span>${leg.walk ? '걸어서' : '차로'} 약 ${leg.walk ? leg.min : leg.drive}분${leg.ride ? ` + 케이블카 약 ${leg.ride}분` : ''} · ${leg.km < 1 ? Math.round(leg.km * 10) * 100 + 'm' : leg.km.toFixed(1) + 'km'}${leg.walk ? '' : ` · ${leg.booked ? '예약한 차 타기' : '그랩 부르기'}`}</span></li>` : ''}
    <li class="it ${S.done[it.id] ? 'done' : ''}"><span class="t">${esc(timeOf(it) || '미정')}${no ? `<button class="no ${it.stay ? 'home' : ''}" data-act="pin" data-id="${esc(it.id)}" aria-label="${esc(spot?.ko || nameOf(it))} 지도에서 보기">${no}</button>` : ''}</span>
    <button class="open" data-act="item" data-id="${esc(it.id)}"><b>${esc(nameOf(it))}${dokTag(p)}</b>
    ${p?.badge ? `<span class="badge">${p.badge}</span>` : ''}${p?.desc ? `<span class="desc">${p.desc}</span>` : it.note ? `<span class="desc">${esc(it.note)}</span>` : ''}${hoursTag(p, day)}
    <span class="sub">${tentative(it) ? hot : ''}<span class="tag ${it.walk === 3 ? 'hot' : ''}">${WALK[it.walk] ?? WALK[0]}</span>${it.dur ? `${spend(it.dur)} 머무름` : esc(it.kind)}${it.opts?.length > 1 ? ` · 후보 ${it.opts.length}곳` : ''}</span>
    ${it.easy ? `<span class="easy"><b>힘들면</b> ${esc(it.easy)}</span>` : ''}${late ? `<span class="tag hot">이동까지 치면 ${late}분 부족</span>` : ''}</button>
    <label class="tick"><input type="checkbox" data-act="done" data-id="${esc(it.id)}" ${S.done[it.id] ? 'checked' : ''} aria-label="${esc(it.title)} 완료"></label>${rated || at?.vi || cost ? `<div class="gline">${rated || at?.vi ? `<p>${rated}${openMap(at)}</p>` : ''}${cost}</div>` : ''}</li>`;
}
const guessNote = (rows) => rows.some((r) => r.spot?.guess) ? '<p class="sub" style="margin-top:.5rem">숙소가 정해지지 않아 해변 호텔 기준으로 이동 시간을 어림했습니다. <a href="#map" data-act="findStay">추천 숙소 보기</a></p>' : '';
const mapBox = (tall = '') => `<div class="mapbox ${tall}" id="slot"></div>`;
// 하루 동선 지도: 인터넷이 되면 구글, 안 되면 번호 지도(데이터 없이도 보임)
let numbered = false;
const useGoogle = () => !numbered && navigator.onLine;
const askName = (p) => p.ll || p.guess || p.id === 'vinwonders' ? coordOf(p).join() : googleName(p);
// 구글에 넘길 장소 묶음. 비행기로 가는 먼 구간에서는 나눈다
function stops(day) {
  const out = [];
  for (const { spot } of schedule(day)) {
    if (!spot) continue;
    const g = gate(spot), p = g === spot ? spot : PL(g.id), ll = coordOf(p), last = out.at(-1)?.at(-1);
    if (last && straightKm(last.ll, ll) < 0.06) continue;
    // 빈원더스는 섬이라 길이 없다. 육지 케이블카 탑승장 좌표를 쓴다
    const x = { ll, q: askName(p) };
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

const legLine = (r) => r?.leg ? `<p><b>${clock(r.start - r.leg.min)}</b>${r.leg.walk ? `에 출발하세요. 걸어서 약 ${r.leg.min}분입니다.` : r.leg.booked ? `에 예약한 차를 타세요. 차로 약 ${r.leg.drive}분${r.leg.ride ? `, 케이블카 약 ${r.leg.ride}분` : ''}입니다.` : `에 그랩을 부르세요. 기다리는 시간 ${r.leg.wait}분, 차로 약 ${r.leg.drive}분${r.leg.ride ? `, 케이블카 약 ${r.leg.ride}분` : ''}으로 잡았습니다.`}</p>` : '';

// 그날 가는 곳의 예보. 예보는 16일 앞까지만 나온다
function weather(day) {
  const spots = [day.items.some((x) => x.p === 'bana') && 'bana', day.city.includes('다낭') && 'dn', day.city.includes('나트랑') && 'nt'].filter(Boolean);
  const list = spots.map((s) => [s, forecast(s, day.date)]).filter((x) => x[1]);
  if (!list.length) return '';
  const wet = list.some(([, w]) => w.rain >= 60);
  return `<section class="wx" aria-label="날씨 예보">${list.map(([s, w]) => `<p><b>${SPOT_NAME[s]}</b> ${w.text}, ${w.lo}~${w.hi}도, 비 올 확률 ${w.rain}%</p>`).join('')}
    ${wet && !isB(day) && dayB(day.date) ? `<p>비가 올 수 있습니다. <button class="link" data-act="goPlan" data-id="${day.date}|b">비 올 때 일정(2안) 보기</button></p>` : ''}<p class="sub">${new Date(forecastAt()).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric' })} 예보 · <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a></p></section>`;
}
function tomorrow(t) {
  const d = chosenDays().find((x) => x.date > t), it = d && sorted(d).find((x) => timeOf(x) >= (d.date === '2027-01-30' ? '00:00' : '05:00'));
  return it ? `<h2>내일 미리 보기</h2><section class="card"><h3>${esc(d.title)}</h3><p>첫 일정은 <b>${esc(timeOf(it))}</b> ${esc(nameOf(it))}입니다.</p>${weather(d)}<p style="margin-top:.7rem"><button data-act="goDay" data-id="${d.date}">내일 일정 보기</button></p></section>${DAY_KIT[d.date] ? `<h2>내일 챙길 것과 유의사항</h2>${kitCard(d.date)}` : ''}` : '';
}
// 그날 꼭 챙길 것과 유의사항
const kitList = (t, list) => list?.length ? `<h3>${t}</h3><ul class="kit">${[...list].sort((x, y) => (y[0] === '!') - (x[0] === '!')).map((x) => x[0] === '!' ? `<li class="key"><span class="must">꼭</span>${esc(x.slice(1))}</li>` : `<li>${esc(x)}</li>`).join('')}</ul>` : '';
const kitCard = (date) => DAY_KIT[date] ? `<section class="card kitcard">${kitList('챙길 것', DAY_KIT[date].bring)}${kitList('유의사항', DAY_KIT[date].care)}</section>` : '';
const spentOn = (date) => S.expenses.filter((e) => e.date === date).reduce((a, e) => a + inWon(e), 0);

const heroTop = (s, title) => `<div class="hero-top"><div><p class="sub">${s}</p><h1>${title}</h1></div><a class="whole" href="#whole"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 2.8v4M16 2.8v4M3.5 10h17M8 14h3M8 17h6"/></svg>전체 일정</a></div>`;
function beforeTrip(t) {
  const left = Math.round((at(DAYS[0].date) - at(t)) / 864e5);
  const todo = [...CHECKS, added()].flatMap((g) => g.items).filter((x) => !ok(x) && !skipped(x) && (chief() || !common(x[0])));
  const open = !chief() ? [] : S.bookings.filter((b) => !b.booked); // 예약은 총무가 한다
  return `<header class="hero">${heroTop('다낭 · 호이안 · 나트랑', `출발까지 ${left}일`)}${route()}</header>
    ${left === 1 ? `<h2>내일 챙길 것과 유의사항</h2>${kitCard(DAYS[0].date)}` : ''}
    ${open.length ? `<h2>아직 예약하지 않은 것</h2><ul>${open.map((b) => `<li><button class="ex" data-act="booking" data-id="${esc(b.id)}"><span><b>${esc(b.title)}</b><br><span class="sub">${label(b.date)}</span></span><span>입력</span></button></li>`).join('')}</ul>` : ''}
    ${todo.length ? `<h2>다음 할 일</h2>${todo.slice(0, 5).map(check).join('')}<p style="margin-top:.8rem"><a class="btn" href="#check">준비물과 할 일 전체 보기 (${todo.length}개 남음)</a></p>` : '<h2>준비를 모두 마쳤습니다</h2>'}
    ${((l) => l.length ? `<h2>여행지 날씨</h2>${l.map((d) => `<h3 style="margin-top:.8rem">${label(d.date)}</h3>${weather(d)}`).join('')}` : '')(chosenDays().filter((d) => weather(d)).slice(0, 3))}
    <h2>꼭 기억할 것</h2><p class="note warn">돌아오는 비행기는 30일 새벽 2시입니다. <b>29일(금) 밤 9시 40분</b>에 숙소에서 공항으로 출발합니다.</p>
    <p style="margin-top:.8rem"><a class="btn" style="width:100%" href="#kit">날짜별 챙길 것과 유의사항</a></p>`;
}

let packing = 'all', who = 'mine'; // 준비물 보기: 전체·필수만·안 한 것만, 내 것·총무
// 추천 장소 찾기
const plain = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s/g, '');
const F = { q: '', area: today() >= '2027-01-25' ? 'nt' : 'dn', cat: 'all' };
const GLYPH = { sight: '볼', park: '놀', food: '식', cafe: '카', snack: '간', money: '환', spa: '쉼', shop: '쇼', stay: '숙' };
const chip = (k, v, n, on) => `<button class="${on ? 'on' : ''}" aria-pressed="${on}" data-act="filter" data-id="${k}:${v}">${n}</button>`;
// 이 장소를 언제 가는지. 숙소는 묵는 기간, 나머지는 일정의 날짜와 시각
function visitsOf(id) {
  const b = S.bookings.find((x) => x.pid === id);
  if (b) return [{ date: b.date, time: '', text: `${label(b.date)}부터 숙박` }];
  const all = chosenDays().flatMap((d) => sorted(d).filter((x) => x.p === id && !x.stay).map((x) => ({ date: d.date, time: timeOf(x), title: x.title, text: `${label(d.date)} ${timeOf(x) || '시각 미정'} 방문` })));
  // 같은 날 같은 곳에서 이어지는 일정은 처음 시각만 보여준다
  return all.filter((v, i) => i === 0 || all[i - 1].date !== v.date);
}
const maybeOf = (id) => chosenDays().flatMap((d) => d.items.filter((x) => x.p !== id && x.opts?.includes(id)).map((x) => ({ date: d.date, text: `${label(d.date)} ${x.title} 후보` })));
const visitTags = (id) => {
  const v = visitsOf(id), m = v.length ? [] : maybeOf(id);
  return v.map((x) => `<span class="visit">${esc(x.text)}</span>`).join('') + (m.length ? `<span class="visit maybe">${esc(m.map((x) => x.text).join(', '))}</span>` : '');
};
const firstVisit = (p) => { const v = visitsOf(p.id)[0]; return v ? v.date + (v.time || '00') : '9'; };
const found = () => Object.keys(PLACES).map(PL).filter((p) => p.cat !== 'etc' && (F.q ? plain([p.ko, p.vi, p.desc, p.addr, PLACE_CATS[p.cat], p.badge, AREAS[p.area]].join(' ')).includes(plain(F.q)) : p.area === F.area && (F.cat === 'all' || (F.cat === 'mine' ? visitsOf(p.id).length : p.cat === F.cat)))).sort((a, b) => F.cat === 'mine' ? firstVisit(a).localeCompare(firstVisit(b)) : 0);
function fromStay(p) {
  const s = spotOf({ stay: p.area === 'nt' ? 'h2' : 'h1' }), g = s && legBetween(s, p);
  return g ? `${s.guess ? '해변 호텔가' : '숙소'}에서 ${g.walk ? `걸어서 ${g.min}` : `차로 ${g.drive}`}분` : PLACE_CATS[p.cat];
}

// 찾는 말을 띄어 쓴 낱말로 나눠, 모두 들어 있는 것을 고른다. 비슷한 말(more)도 함께 찾는다
const finder = (q, more) => {
  const words = q.split(/\s+/).map(plain).filter(Boolean);
  return (key, ...texts) => {
    const all = [key, ...texts, ...more.filter(([w]) => key.includes(w)).flatMap(([, x]) => x.split(' '))].map(plain);
    return words.every((w) => all.some((t) => /^\d+$/.test(w) ? t === w : t.includes(w)));
  };
};
let packQ = '';
const packRow = (x) => /^(add|my)-/.test(x[0]) && !(common(x[0]) && !chief()) ? `<div class="own">${check(x)}<button data-act="delAdd" data-id="${esc(x[0])}" aria-label="${x[1]} 삭제">삭제</button></div>` : common(x[0]) ? check(x) : `<div class="own">${check(x)}<button class="no-need" data-act="skip" data-id="${x[0]}" aria-label="${x[1]} ${skipped(x) ? '다시 챙기기' : '필요 없음으로 표시'}">${skipped(x) ? '되돌리기' : '필요 없음'}</button></div>`;
// 준비물은 내 것과 총무 것을 가리지 않고 모두 찾고, 가져가면 안 되는 것도 함께 찾는다
function packHits() {
  const has = finder(esc(packQ), CHECK_WORDS);
  const list = [added(), ...CHECKS].map((g) => [g.group, g.items.filter((x) => has(x[1], x[3], g.group))]).filter((x) => x[1].length), ban = FORBIDDEN.filter(([t, x]) => has(t, x));
  return `${ban.length ? `<div class="note warn" style="margin-top:.8rem">${ban.map(([t, x]) => `<p><b>${t}</b><br>${x}</p>`).join('')}</div>` : ''}${list.map(([name, l]) => `<h2>${name}</h2>${l.map(packRow).join('')}`).join('')}
    ${list.length || ban.length ? '' : `<p style="margin-top:1rem">‘${esc(packQ)}’ 항목이 준비물에 없습니다.</p><p style="margin-top:.8rem"><button data-act="addFound">내 준비물에 추가</button></p>`}`;
}
function packs() {
  if (packQ) return packHits();
  const lead = who === 'lead', look = lead && !chief(), groups = [added(), ...CHECKS], mine = (x) => common(x[0]) === lead, done = (l) => l.filter(ok).length;
  const all = groups.flatMap((g) => g.items).filter((x) => mine(x) && !skipped(x)), must = all.filter((x) => x[2]);
  const show = { all: () => true, must: (x) => x[2], left: (x) => !ok(x) && !skipped(x) }[packing];
  const body = groups.map((g) => { const part = g.items.filter(mine), l = part.filter(show); return l.length ? `<h2>${g.group} <span class="sub">${look ? `${part.length}개` : `${done(part)}/${part.filter((x) => !skipped(x)).length}`}</span></h2>${l.map(packRow).join('')}` : ''; }).join('');
  const note = look ? `총무가 ${all.length}개 중 <b>${done(all)}개</b>를 마쳤습니다.${S.boss ? ' 체크는 총무만 할 수 있습니다.' : ''}`
    : `필수 <b>${must.length}개 중 ${done(must)}개</b>, 전체 ${all.length}개 중 ${done(all)}개를 마쳤습니다.`;
  const group = (name, act, now, list, cls) => `<div class="${cls}" role="group" aria-label="${name}">${list.map(([k, n]) => `<button class="${now === k ? 'on' : ''}" aria-pressed="${now === k}" data-act="${act}" data-id="${k}">${n}</button>`).join('')}</div>`;
  return `${group('누가', 'whose', who, [['mine', '내가 챙길 것'], ['lead', '총무가 챙길 것']], 'who-tabs two')}
    ${look && !S.boss ? '<section class="card" style="margin-top:.8rem"><h3>아직 총무가 정해지지 않았습니다</h3><p>예약, 환전, 상비약처럼 한 사람이 일행 몫까지 챙길 일입니다. 맡은 사람만 한 번 누르세요. 다른 가족은 보기만 하게 됩니다.</p><p style="margin-top:.7rem"><button class="btn main" style="width:100%" data-act="beChief">제가 총무입니다</button></p></section>' : ''}
    <p class="note" style="margin:.8rem 0">${note}</p>${group('보기', 'packing', packing, [['all', '전체'], ['must', '필수만'], ['left', '안 한 것만']], 'chips')}
    ${look ? '' : `<p><button data-act="addCheck">${lead ? '총무 항목' : '내 준비물'} 직접 추가</button></p>`}
    ${body || '<p>모두 마쳤습니다.</p>'}
    <h2>가져가면 안 되는 것</h2><dl class="ban">${FORBIDDEN.map(([t, x]) => `<dt>${t}</dt><dd>${x}</dd>`).join('')}</dl>`;
}
let talkQ = '';
function talkHits() {
  const has = finder(talkQ, PHRASE_WORDS);
  const list = PHRASES.map((g, i) => [g.group, phrases(i, ([ko, vi, say]) => has(ko, vi, say, g.group))]).filter((x) => x[1]);
  if (list.length) return list.map(([name, html]) => `<h2>${name}</h2>${html}`).join('');
  return `<p style="margin-top:1rem">‘${esc(talkQ)}’에 맞는 문장이 없습니다. 짧은 낱말로 찾아보세요.</p><p style="margin-top:.8rem"><a class="btn" href="https://translate.google.com/?sl=ko&tl=vi&op=translate&text=${encodeURIComponent(talkQ)}" target="_blank" rel="noopener">구글 번역에서 보기</a></p><p class="sub" style="margin-top:.4rem">구글 번역은 인터넷이 필요합니다.</p>`;
}
function hits() {
  const list = found();
  return `<h2>${F.q ? `‘${esc(F.q)}’ 찾은 곳` : `${AREAS[F.area]} ${F.cat === 'all' ? '추천' : F.cat === 'mine' ? '내 일정' : PLACE_CATS[F.cat]}`} ${list.length}곳</h2>
      ${F.cat === 'mine' && !F.q ? '<p class="sub">가는 순서대로 나옵니다. 지도의 숫자는 1월의 날짜입니다.</p>' : ''}
      ${list.length ? `<p class="sub">왼쪽 동그라미를 누르면 위 지도에서 그곳을 보여 줍니다.</p><ul>${list.map((p) => `<li class="spot"><button class="dot ${p.cat}" data-act="spot" data-id="${p.id}" aria-label="${p.ko} 위 지도에서 보기">${GLYPH[p.cat]}</button><button class="pl" data-act="place" data-id="${p.id}"><span><b>${p.ko}</b>${dokTag(p)}${p.badge ? `<span class="badge">${p.badge}</span>` : ''}${visitTags(p.id)}<span class="desc">${p.desc}</span>${glanceOf(p)}<span class="sub">${fromStay(p)}</span></span></button><div class="gline"><p>${stars(p.id)}${openMap(p)}</p>${placeCost(p.id)}</div></li>`).join('')}</ul>` : `<p>${F.q ? '찾는 장소가 없습니다. 다른 낱말로 찾거나, 일정에서 직접 추가하세요.' : '이 지역에는 해당하는 장소가 없습니다. 위에서 다른 종류를 골라보세요.'}</p>`}
      <p class="sub" style="margin-top:1rem">${CHECKED_AT}에 조사했습니다. 직접 가본 후기가 아니라 미쉐린 가이드 목록, 공개 지도, 여행 안내 글을 바탕으로 골랐습니다. 평점과 후기 수는 ${RATED_AT} 구글 지도 기준입니다. 가기 전에 구글 지도에서 영업 여부를 확인하세요.</p>`;
}
const drawPlaces = () => showMap($('#slot'), found().map((p) => ({ ll: coordOf(p), text: F.cat === 'mine' && !F.q ? at(visitsOf(p.id)[0].date).getDate() : GLYPH[p.cat], cls: p.cat, name: [p.ko, ...visitsOf(p.id).map((x) => x.text)].join(', '), onClick: () => acts.place(p.id) })), { key: `map-${F.area}-${F.cat}-${F.q}` });

// ---------- 경비 ----------
let purse = 'sum', expQ = '', expCat = ''; // 경비에서 보고 있는 곳, 기록에서 찾는 말과 분류
const PAYS = { cash: '현금', card: '카드', pre: '미리 결제' };
const spentRow = (e) => `<li><button class="ex" data-act="expense" data-id="${esc(e.id)}"><span><b>${esc(e.title || e.cat)}</b><br><span class="sub">${[label(e.date), esc(e.cat), PAYS[e.pay], e.by && esc(e.by)].filter(Boolean).join(' · ')}</span></span><span><b>${e.cur === 'KRW' ? won(e.amount) : dong(e.amount)}</b>${e.cur === 'KRW' ? '' : `<br><span class="sub">${won(inWon(e))}</span>`}</span></button></li>`;
const newest = () => S.expenses.map((e, i) => [e, i]).sort((a, b) => b[0].date.localeCompare(a[0].date) || b[1] - a[1]).map((x) => x[0]);
// 예상 비용의 이름표. 입장권은 한 번만 사므로 장소 이름, 식사와 마사지는 갈 때마다 내므로 장소@일정, 장소로 알 수 없는 식사는 i:일정
const FEE = Object.fromEntries(FEES.map(([p, vnd, note]) => [p, { vnd, note }]));
const EVERY = { food: '식비', cafe: '식비', snack: '식비', spa: '마사지' };
function feeKey(it) {
  if (MEALS[it.id] && it.p === ORIGIN[it.id]) return 'i:' + it.id;
  const p = TICKET[it.p] ?? it.p;
  return it.stay || !FEE[p] ? '' : EVERY[PLACES[p].cat] ? `${p}@${it.id}` : p;
}
function feeOf(key, date) {
  const m = key.startsWith('i:') && MEALS[key.slice(2)], p = key.split('@')[0], cat = EVERY[PLACES[p]?.cat];
  if (!m && !FEE[p]) return null;
  const [title, vnd, note] = m || [p === 'phucKien' ? '호이안 구시가 입장권' : PLACES[p].ko + (cat ? '' : ' 입장료'), FEE[p].vnd, FEE[p].note];
  return { id: key, date, vnd, note, title, cat: m ? '식비' : cat ?? '관광', won: vnd * S.rate / 100 };
}
const paidFor = (key) => S.expenses.filter((e) => e.ref === key);
// 그날(보고 있는 안)까지 넣은 전체 일정에서 돈을 내는 항목만. 같은 입장권은 처음 쓰는 곳에만 넣는다
function feeRows(day) {
  const seen = new Set();
  return chosenDays().map((x) => x?.date === day?.date ? day : x).filter(Boolean).flatMap((x) => sorted(x).flatMap((it) => {
    const key = feeKey(it);
    if (!key || seen.has(key)) return [];
    seen.add(key);
    return [{ it, ...feeOf(key, x.date) }];
  }));
}
const dueFees = () => feeRows().filter((x) => !paidFor(x.id).length);
const man = (n) => n >= 1e4 ? (n / 1e4).toLocaleString('ko-KR') + '만 동' : dong(n);
const about = (n) => won(Math.round(n / 1000) * 1000); // 어림값은 천 원 단위로
const sumWon = (l) => l.reduce((n, e) => n + inWon(e), 0);
// 그날 쓸 돈: 적은 것은 적은 금액으로, 나머지는 예상 금액으로
const dayCost = (day) => feeRows(day).filter((x) => x.date === day.date).reduce((n, x) => n + (paidFor(x.id).length ? sumWon(paidFor(x.id)) : x.won), 0);
// 일정 한 줄의 금액. 누르면 지출 기록이 열린다
function costTag(it, day) {
  const key = it.kind === '숙소' && it.stay ? 'b:' + it.stay : feeKey(it), paid = key ? paidFor(key) : [];
  if (paid.length) return `<button class="cost paid" data-act="expense" data-id="${esc(paid[0].id)}">쓴 돈 ${won(sumWon(paid))}</button>`;
  if (!key || key.startsWith('b:')) return '';
  const x = feeRows(day).find((y) => y.id === key);
  return x?.it === it ? `<button class="cost" data-act="expense" data-id="new:${esc(key)}" aria-label="${esc(x.title)} 5명 약 ${man(x.vnd)}, 지출로 적기">5명 약 ${man(x.vnd)} · ${about(x.won)}</button>` : '<span class="cost in">입장권에 포함</span>';
}
// 장소의 금액. 이미 적었으면 쓴 돈을 보여준다
function placeCost(id) {
  const p = TICKET[id] ?? id, paid = S.expenses.filter((e) => e.ref === p || e.ref?.startsWith(p + '@'));
  return paid.length ? `<span class="cost paid">쓴 돈 ${won(sumWon(paid))}</span>` : FEE[p] ? `<span class="cost">5명 약 ${man(FEE[p].vnd)} · ${about(FEE[p].vnd * S.rate / 100)}</span>` : '';
}
// 예약했는데 비용을 적지 않은 것
const dueBooks = () => S.bookings.filter((b) => b.booked && !S.expenses.some((e) => e.ref === 'b:' + b.id));
const barList = (list) => { const top = Math.max(...list.map((x) => x[1])); return list.map(([n, v]) => `<div class="bar"><span>${esc(n)}</span><i style="width:${v / top * 100}%"></i><span>${won(v)}</span></div>`).join(''); };
function groupSum(list, name) { const m = new Map(); for (const e of list) m.set(name(e), (m.get(name(e)) ?? 0) + inWon(e)); return [...m]; }

function spentHits() {
  const has = finder(expQ, []), rows = newest().filter((e) => (!expCat || e.cat === expCat) && has([e.title, e.cat, e.by, PAYS[e.pay], label(e.date)].filter(Boolean).join(' ')));
  if (!S.expenses.length) return '<p style="margin-top:1rem">아직 기록이 없습니다. 위의 지출 기록을 누르세요.</p>';
  if (!rows.length) return '<p style="margin-top:1rem">맞는 기록이 없습니다.</p>';
  return `${expQ || expCat ? `<p style="margin-top:1rem">${rows.length}건, 합계 <b>${won(rows.reduce((a, e) => a + inWon(e), 0))}</b></p>` : ''}${[...new Set(rows.map((e) => e.date))].map((d) => { const l = rows.filter((e) => e.date === d); return `<h2 class="dayhead"><span>${label(d)}</span><span class="sub">${won(l.reduce((a, e) => a + inWon(e), 0))}</span></h2><ul>${l.map(spentRow).join('')}</ul>`; }).join('')}`;
}
const PURSE = {
  sum() {
    const rows = newest(), trip = rows.filter((e) => e.date >= DAYS[0].date && e.date <= DAYS.at(-1).date), add = (l) => l.reduce((a, e) => a + inWon(e), 0), days = new Set(trip.map((e) => e.date)).size;
    const cats = groupSum(rows, (e) => e.cat).sort((a, b) => b[1] - a[1]), by = groupSum(rows.filter((e) => e.by), (e) => e.by), fees = dueFees(), books = dueBooks();
    return `<h2>얼마인지 바로 계산</h2><section class="card"><div class="two"><label class="f" style="margin:0">동<input id="cv" inputmode="numeric" autocomplete="off" placeholder="예: 150,000"></label><label class="f" style="margin:0">원<input id="ck" inputmode="numeric" autocomplete="off" placeholder="예: 10,000"></label></div>
      <p class="sub" style="margin-top:.7rem">어느 쪽에 넣어도 계산됩니다. 100동 = ${S.rate}원${S.rate === 5.5 ? ' (예시 환율이니 바꾸세요)' : ''}</p><p style="margin-top:.6rem"><button data-act="rate">환율, 인원, 예산 바꾸기</button></p></section>
      ${rows.length ? `<h2>분류별</h2>${barList(cats)}<h2>언제 썼나</h2><dl class="sums"><div><dt>출발 전</dt><dd>${won(add(rows.filter((e) => e.date < DAYS[0].date)))}</dd></div><div><dt>여행 중${days ? ` (하루 평균 ${won(add(trip) / days)})` : ''}</dt><dd>${won(add(trip))}</dd></div></dl>
      <h2>날짜별</h2>${barList(groupSum(rows, (e) => { const d = at(e.date); return `${d.getMonth() + 1}/${d.getDate()} ${wk(e.date)}`; }).reverse())}
      ${by.length ? `<h2>낸 사람별</h2><dl class="sums">${by.map(([n, v]) => `<div><dt>${esc(n)}</dt><dd>${won(v)}</dd></div>`).join('')}</dl>` : ''}
      <h2>최근 기록</h2><ul>${rows.slice(0, 3).map(spentRow).join('')}</ul>` : ''}
      ${fees.length || books.length ? `<h2>아직 안 적은 비용</h2><p class="sub">낸 뒤에 누르면 금액이 채워진 기록 창이 열립니다. 5명 기준 어림값이며 교통비, 숙소, 쇼핑은 빠져 있습니다.</p>${fees.length ? `<p style="margin-top:.5rem">모두 약 <b>${about(fees.reduce((n, x) => n + x.won, 0))}</b></p>` : ''}<ul>${books.map((b) => `<li><button class="ex" data-act="expense" data-id="new:b:${esc(b.id)}"><span><b>${esc(b.title)}</b><br><span class="sub">${esc(b.type)} 예약 비용</span></span><span>적기</span></button></li>`).join('')}</ul>${[...new Set(fees.map((x) => x.date))].map((d) => { const l = fees.filter((x) => x.date === d); return `<details class="due"><summary>${label(d)} <span class="sub">${l.length}건, 약 ${about(l.reduce((n, x) => n + x.won, 0))}</span></summary><ul>${l.map((x) => `<li><button class="ex" data-act="expense" data-id="new:${esc(x.id)}"><span><b>${x.title}</b><br><span class="sub">${x.cat} · ${x.note}</span></span><span><b>${dong(x.vnd)}</b><br><span class="sub">${won(x.won)}</span></span></button></li>`).join('')}</ul></details>`; }).join('')}` : ''}`;
  },
  list() {
    const cats = CATS.filter((c) => S.expenses.some((e) => e.cat === c));
    return `<label class="f">기록 찾기<input id="findExp" type="search" value="${esc(expQ)}" placeholder="예: 커피, 택시, 카드" autocomplete="off" enterkeyhint="search"></label>
      ${cats.length > 1 ? `<div class="chips" role="group" aria-label="분류" style="margin-top:.7rem">${[['', '전체'], ...cats.map((c) => [c, c])].map(([k, n]) => `<button class="${expCat === k ? 'on' : ''}" aria-pressed="${expCat === k}" data-act="expCat" data-id="${k}">${n}</button>`).join('')}</div>` : ''}
      <div id="exps">${spentHits()}</div>${S.expenses.length ? '<p style="margin-top:1.2rem"><button data-act="getFile" data-id="csv"><span>엑셀용 파일</span>&nbsp;<span>받기</span></button></p>' : ''}`;
  },
  cash() {
    const got = S.cash.reduce((a, c) => a + c.vnd, 0), used = S.expenses.filter((e) => e.cur !== 'KRW' && e.pay === 'cash').reduce((a, e) => a + e.amount, 0), rest = got - used;
    const priced = S.cash.filter((c) => c.krw > 0), avg = priced.length ? Math.round(priced.reduce((a, c) => a + c.krw, 0) / priced.reduce((a, c) => a + c.vnd, 0) * 1e4) / 100 : 0;
    return `<h2>남은 베트남 현금</h2>${S.cash.length ? `<section class="card"><p class="sum">${dong(rest)}</p><p class="sub">약 ${won(rest * S.rate / 100)}</p><dl class="sums" style="margin-top:.7rem"><div><dt>바꾼 돈</dt><dd>${dong(got)}</dd></div><div><dt>현금으로 쓴 돈</dt><dd>${dong(used)}</dd></div></dl></section>
      ${rest < 0 ? '<p class="note warn" style="margin-top:.8rem">바꾼 돈보다 많이 썼습니다. 빠뜨린 환전이나 카드로 낸 지출이 있는지 보세요.</p>' : rest < 1e6 ? '<p class="note" style="margin-top:.8rem">현금이 100만 동 아래입니다. 택시와 시장에서 쓸 돈을 준비하세요.</p>' : ''}
      ${avg && avg !== S.rate ? `<p style="margin-top:.8rem">실제로 바꾼 환율은 100동에 <b>${avg}원</b>입니다.</p><p style="margin-top:.5rem"><button data-act="useRate" data-id="${avg}">이 환율로 계산하기</button></p>` : ''}` : '<p>환전하거나 현금인출기에서 찾은 돈을 적으면, 현금으로 낸 지출을 빼고 얼마가 남았는지 알려 줍니다.</p>'}
      <p style="margin-top:.8rem"><button data-act="cash">환전·인출 적기</button></p>
      ${S.cash.length ? `<h2>환전 기록</h2><ul>${[...S.cash].sort((a, b) => b.date.localeCompare(a.date)).map((c) => `<li><button class="ex" data-act="cash" data-id="${esc(c.id)}"><span><b>${dong(c.vnd)}</b><br><span class="sub">${label(c.date)}${c.note ? ' · ' + esc(c.note) : ''}</span></span><span>${c.krw ? won(c.krw) : ''}</span></button></li>`).join('')}</ul>` : ''}`;
  },
};

// 전체 일정에 쓰는 그림: 선으로 그린 아이콘과 날짜마다 사진 한 장
const ICONS = {
  sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>',
  food: '<path d="M6 3v6a2.500 2.500 0 0 0 5 0V3M8.500 11.500V21M17.500 21v-7H14c0-5 1-9 3.500-11z"/>', cafe: '<path d="M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10.500h1.500a2.500 2.500 0 0 1 0 5H16M8.500 3v2.500M12.500 3v2.500"/>',
  sight: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13.200" r="3.200"/>', spa: '<path d="M12 19c-5 0-8.500-2.500-9.500-7 3 0 5 .8 6.700 2.600C9.300 11 10.300 8 12 5c1.700 3 2.700 6 2.800 9.600C16.500 12.800 18.500 12 21.500 12c-1 4.500-4.500 7-9.500 7z"/>',
  shop: '<path d="M5 8h14l-1 12.500H6zM9 10.500V7a3 3 0 0 1 6 0v3.500"/>', bed: '<path d="M3 6v13M3 16h18v3M21 16v-2.500a3 3 0 0 0-3-3h-7V16"/><circle cx="7" cy="12" r="1.800"/>', car: '<path d="M4 17v-4l2-6h12l2 6v4zM4 13h16M7 17v2M17 17v2"/>',
  plane: '<path d="M10.500 13.500 3 11l1.500-1.500 7 .5 4.500-4.500c1-1 2.500-1.500 3.500-1 .5 1 0 2.500-1 3.500L14 12.500l.5 7L13 21l-2.500-7.500zM7.500 13.500 5 16l-2 .5L7.500 21l.5-2 2.500-2.500"/>',
  rise: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 5v4M5 10l1.800 1.800M19 10l-1.800 1.800"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400"/>', moon: '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>',
};
const icon = (k) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;
const bitOf = (x) => x.kind === '항공' ? 'plane' : x.stay && x.kind !== '식사' ? 'bed' : x.kind === '이동' ? 'car' : x.kind === '식사' ? (['cafe', 'snack'].includes(PLACES[x.p]?.cat) ? 'cafe' : 'food') : { spa: 'spa', shop: 'shop' }[PLACES[x.p]?.cat] ?? (x.kind === '쇼핑' ? 'shop' : 'sight');
const COVER = { '2027-01-21': 'icn', '2027-01-22': 'dragon', '2027-01-23': 'bana', '2027-01-24': 'boat', '2027-01-25': 'cham', '2027-01-26': 'ponagar', '2027-01-27': 'vinwonders', '2027-01-28': 'damMarket', '2027-01-29': 'honchong', '2027-01-30': 'icn' };
// 그날 가는 곳의 실제 사진. 대표로 정한 곳이 일정에서 빠졌으면 다른 곳에서 고른다
function dayPhoto(d) {
  const real = (p) => (PHOTOS[p] ?? []).find((n) => !IMAGES[n].ex), here = d.items.filter((x) => !x.stay).map((x) => x.p), c = COVER[d.date];
  return c === 'icn' ? (d.date === '2027-01-21' ? 'icn-0' : 'icn-4') : here.includes(c) ? real(c) : here.map(real).find(Boolean) ?? real(d.date < '2027-01-25' ? 'myKhe' : 'promenade');
}
const views = {
  today() {
    const t = today();
    if (t < DAYS[0].date) return beforeTrip(t);
    const day = chosen(t);
    if (!day) return `<header class="hero"><h1>여행을 잘 마쳤습니다</h1>${route()}</header><h2>총 경비</h2><p class="sum">${won(total())}</p><p style="margin-top:1rem"><a class="btn" href="#backup">기록 백업하기</a></p>`;
    const rows = schedule(day), list = rows.map((r) => r.it);
    const limit = Math.max(0, toMin(nowTime()) - 30);
    const next = list.find((x) => !S.done[x.id] && timeOf(x) && toMin(timeOf(x)) >= limit);
    const stay = t < '2027-01-30' && booking(t < '2027-01-25' ? 'h1' : 'h2');
    const sp = stay && placeOf({ stay: stay.id });
    return `<header class="hero">${heroTop(`${label(t)} · ${esc(day.city)}`, `${esc(day.title)}`)}${isB(day) ? '<p class="sub">2안(비 올 때)으로 가는 날</p>' : ''}${route()}</header>
      ${weather(day)}
      <h2>다음 일정</h2>${next ? `<section class="card next"><p class="time">${esc(timeOf(next))}</p><h3>${esc(nameOf(next))}</h3>
        ${legLine(rows.find((r) => r.it === next))}${tentative(next) ? `<p>${hot}</p>` : ''}${next.note ? `<p>${esc(next.note)}</p>` : ''}${PL(next.p)?.tip ? `<p>${PL(next.p).tip}</p>` : ''}<div class="row">${placeButtons(placeOf(next), next.id)}<button class="grow" data-act="item" data-id="${esc(next.id)}">자세히</button></div></section>`
        : '<p class="card">오늘 남은 일정이 없습니다. 편히 쉬세요.</p>'}
      ${day.tip ? `<p class="note" style="margin-top:.8rem">${esc(day.tip)}</p>` : ''}
      ${DAY_KIT[t] ? `<h2>오늘 챙길 것과 유의사항</h2>${kitCard(t)}<p style="margin-top:.6rem"><a class="btn" href="#kit">모든 날짜 보기</a></p>` : ''}
      ${stay ? `<h2>숙소</h2><section class="card"><h3>${esc(stay.vi || stay.title)}</h3>${sp ? `<p class="sub">${esc(stay.addr)}</p><div class="row" style="margin-top:.7rem">${placeButtons(sp, 'b:' + stay.id)}</div>` : `<p class="sub">주소를 넣어두면 택시에서 바로 보여줄 수 있습니다.</p><p style="margin-top:.7rem"><button data-act="booking" data-id="${esc(stay.id)}">숙소 주소 넣기</button></p>`}</section>` : ''}
      <h2>오늘 동선</h2>${rows.some((r) => r.spot) ? dayMap(day) : ''}<ul class="line">${rows.map(itemRow).join('')}</ul>
      <h2>오늘 쓴 돈</h2><section class="card"><div class="row" style="align-items:center;justify-content:space-between"><b>${won(spentOn(t))}</b><button data-act="expense">지출 기록</button></div></section>
      ${tomorrow(t)}
      ${dayB(t) ? `<p style="margin-top:1.4rem"><button style="width:100%" data-act="goPlan" data-id="${t}|${isB(day) ? 'a' : 'b'}">${isB(day) ? '원래 일정(1안)' : '비 올 때 일정(2안)'} 보기</button></p>` : ''}`;
  },

  plan() {
    const day = shown(), b = isB(day), picked = Boolean(S.use[selected]) === b;
    const swap = !b && ['dn', 'nt'].includes(day.area), rows = schedule(day);
    return `${head('일정')}<div class="days">${S.days.map((d) => `<button data-act="day" data-id="${d.date}" ${d.date === selected ? 'aria-current="date"' : ''} aria-label="${label(d.date)} ${esc(d.city)}"><small>${wk(d.date)}</small>${at(d.date).getDate()}</button>`).join('')}</div>
      <p class="sub dayline"><span>${label(day.date)} · ${esc(day.city)}</span><span class="swipe">옆으로 밀어 날짜 넘기기</span></p>
      ${!dayB(selected) ? '' : `<div class="who-tabs two" role="group" aria-label="일정 안" style="margin:.6rem 0 .8rem">${[['a', '1안'], ['b', '2안 · 비 올 때']].map(([k, n]) => `<button class="${(k === 'b') === b ? 'on' : ''}" aria-pressed="${(k === 'b') === b}" data-act="planTab" data-id="${k}"><span>${n}${(k === 'b') === Boolean(S.use[selected]) ? '<small>고!</small>' : ''}</span></button>`).join('')}</div>`}<h2 style="margin:.1rem 0 .6rem;font-size:1.4rem">${esc(day.title)}</h2>
      ${((n) => n ? `<p class="sub daycost">이날 비용 <b>약 ${about(n)}</b> (5명 입장료·식사·마사지)</p>` : '')(dayCost(day))}
      ${day.tip ? `<p class="note">${esc(day.tip)}</p>` : ''}
      ${picked ? '' : `<p style="margin-top:.8rem"><button class="btn main" style="width:100%" data-act="pickPlan">이날은 ${b ? '2안' : '1안'}으로 가기</button></p>`}
      ${weather(day)}
      ${rows.some((r) => r.spot) ? dayMap(day) : ''}${guessNote(rows)}
      <ul class="line">${rows.map(itemRow).join('') || '<li>일정이 없습니다. 아래에서 추가하세요.</li>'}</ul>
      <div class="row" style="margin-top:1rem"><button class="btn main grow" data-act="find">추천 장소에서 추가</button><button class="grow" data-act="add">직접 추가</button>${swap ? '<button class="grow" data-act="swap">다른 날과 맞바꾸기</button>' : ''}<button class="grow" data-act="ask">AI에게 물어보기</button><a class="btn grow" href="#plans">모든 날짜의 1안·2안(비 올 때) 보기</a></div>`;
  },

  // 가기로 한 일정만 열흘치를 한 화면에. 하루를 오전·오후·저녁으로 묶는다
  whole() {
    const t = today(), part = (m) => m < 720 ? 0 : m < 1050 ? 1 : 2, days = chosenDays(), pics = new Set(), cost = days.reduce((n, d) => n + dayCost(d), 0);
    const day = (d) => {
      const rows = [[], [], []], past = d.date < t, pic = dayPhoto(d);
      for (const x of sorted(d)) if (timeOf(x) && !(x.stay && !x.dur) && !(x.stay && x.kind === '휴식' && !/휴식/.test(x.title))) rows[part(toMin(timeOf(x)))].push(x);
      const name = (x) => `<span class="bit ${bitOf(x)}">${icon(bitOf(x))}<span>${x.kind === '항공' || x.ref ? `<b>${esc(timeOf(x))}</b> ` : ''}${esc(x.opts && PL(x.p) ? PL(x.p).ko : x.title)}</span></span>`, n = dayCost(d);
      if (pic) pics.add(pic);
      return `<li><button class="wday ${d.date === t ? 'on' : past ? 'past' : ''}" data-act="goDay" data-id="${d.date}">
        <span class="wtop">${pic ? `<img src="img/${pic}.webp" alt="" width="${IMAGES[pic].w}" height="${IMAGES[pic].h}">` : ''}<span class="wdate"><b>${at(d.date).getDate()}</b>${wk(d.date)}</span><span class="wname"><b>${esc(d.title)}</b><span>${esc(d.city)}</span></span>${d.date === t ? '<span class="tag now">오늘</span>' : ''}${isB(d) ? '<span class="tag now">2안</span>' : ''}</span>
        ${past ? '' : `<span class="wbody">${rows.map((l, i) => l.length ? `<span class="wpart"><span class="wwhen">${icon(['rise', 'sun', 'moon'][i])}${['오전', '오후', '저녁'][i]}</span><span class="bits">${l.map(name).join('')}</span></span>` : '').join('')}${n ? `<span class="wcost">5명 약 ${about(n)}</span>` : ''}</span>`}</button></li>`;
    };
    const list = days.map(day).join('');
    return `<p style="padding-top:calc(.8rem + env(safe-area-inset-top))"><a class="btn" href="#today">오늘로</a></p>${head('전체 일정', '날짜를 누르면 그날의 자세한 일정이 열립니다.')}${cost ? `<p class="note" style="margin-top:.8rem">5명 입장료·식사·마사지 <b>약 ${about(cost)}</b>. 교통비, 숙소, 쇼핑은 빠진 어림값입니다.</p>` : ''}<ul class="wlist">${list}</ul>
      <div class="row" style="margin-top:1rem"><a class="btn grow" href="#plans">비 올 때 일정(2안)과 비교</a></div>
      <details><summary>사진 출처</summary><p class="sub">${[...pics].filter((n) => mustCredit(IMAGES[n])).map((n) => `${esc(IMAGES[n].cap)}: <a href="${esc(IMAGES[n].src)}" target="_blank" rel="noopener">${esc(IMAGES[n].by)}</a>, ${esc(IMAGES[n].lic)}`).join('<br>')}</p></details>`;
  },

  // 열흘의 1안과 2안을 나란히 보여준다
  plans() {
    const side = (d, k, n) => { const on = Boolean(S.use[d.date]) === (k === 'b'), go = sorted(d).filter((x) => !x.stay); return `<button class="side ${on ? 'on' : ''}" data-act="goPlan" data-id="${d.date}|${k}"><span class="tag">${n}${on ? ' · 고!' : ''}</span><b>${esc(d.title)}</b><span class="sub">${go.map((x) => esc(nameOf(x))).join(' → ')}</span><span class="sub">가장 많이 걸을 때: ${WALK[Math.max(0, ...d.items.map((x) => Number(x.walk) || 0))]}</span></button>`; };
    return `<p style="padding-top:calc(.8rem + env(safe-area-inset-top))"><a class="btn" href="#plan">일정으로</a></p>${head('1안과 2안 한눈에', '2안은 비 올 때 일정입니다. 누르면 그날의 자세한 일정이 열립니다.')}${S.days.map((d) => `<h2>${label(d.date)} <span class="sub">${esc(d.city)}</span></h2><div class="sides">${side(d, 'a', '1안')}${dayB(d.date) ? side(dayB(d.date), 'b', '2안 · 비 올 때') : ''}</div>`).join('')}`;
  },

  book() {
    const order = (b) => b.date + (b.time || '98');
    return `${back('예약', share.secret() ? '가족과 함께 보는 내용입니다.' : '입력한 내용은 이 휴대폰에만 저장됩니다.')}${[...S.bookings].sort((a, b) => order(a).localeCompare(order(b))).map((b) => `<section class="card"><p class="sub">${esc(b.type)} · ${label(b.date)} ${esc(b.time || (b.type === '항공' ? '시각 미정' : ''))}</p><h3 style="font-size:1.2rem">${esc(b.title)}</h3>
        <p><span class="tag ${b.booked ? '' : 'hot'}">${b.booked ? '예약됨' : '예약 전'}</span>${b.code ? `예약번호 <b>${esc(b.code)}</b>` : ''}</p>
        ${placeOf({ stay: b.id }) ? `<p>${esc([placeOf({ stay: b.id }).vi, placeOf({ stay: b.id }).addr].filter(Boolean).join(', '))}</p>` : ''}${b.memo ? `<p class="sub">${esc(b.memo)}</p>` : ''}
        <div class="row" style="margin-top:.75rem">${placeButtons(placeOf({ stay: b.id }), 'b:' + b.id)}${b.phone ? `<a class="btn grow" href="tel:${esc(b.phone.replace(/[^\d+]/g, ''))}">전화</a>` : ''}<button class="grow" data-act="booking" data-id="${esc(b.id)}">수정</button>${b.type === '숙소' ? `<button class="grow" data-act="findStay" data-id="${esc(b.id)}">추천 숙소 보기</button>` : ''}</div></section>`).join('')}
      <p style="margin-top:1rem"><button class="btn main" data-act="booking">예약 추가</button></p>
      ${((l) => l.length ? `<h2>빠뜨리기 쉬운 예약</h2><p class="sub">누르면 위 목록에 ‘예약 전’으로 들어갑니다.</p><ul>${l.map((x) => `<li><button class="ex" data-act="suggest" data-id="${x[0]}"><span><b>${x[2]}</b><br><span class="sub">${label(x[3])} · ${x[5]}</span></span><span>추가</span></button></li>`).join('')}</ul>` : '')(SUGGEST.filter((x) => !booking(x[0])))}`;
  },

  map() {
    return `${head('장소')}<label class="f" style="margin:0 0 .8rem">장소 찾기<input id="find" type="search" value="${esc(F.q)}" placeholder="예: 쌀국수, 마사지, 호이안" autocomplete="off" enterkeyhint="search"></label><div class="chips" role="group" aria-label="지역">${Object.entries(AREAS).map(([k, n]) => chip('area', k, n, F.area === k)).join('')}</div>
      <div class="chips" role="group" aria-label="종류">${[['all', '전체'], ...Object.entries(PLACE_CATS), ['mine', '내 일정']].map(([k, n]) => chip('cat', k, n, F.cat === k)).join('')}</div>
      ${mapBox('tall')}<p style="margin-top:.6rem"><button data-act="locate">내 위치 보기</button></p>
      <div id="hits">${hits()}</div>`;
  },

  money() {
    const sum = total(), t = today(), due = dueFees(), dueSum = due.filter((x) => x.date >= t).reduce((a, x) => a + x.won, 0), left = S.budget - sum;
    const days = DAYS.filter((d) => d.date >= t).length, allow = days ? (left + spentOn(t) - dueSum) / days : 0, spent = spentOn(t);
    return `${head('경비')}<section class="card"><p class="sub">지금까지 쓴 돈</p><p class="sum">${won(sum)}</p><p class="sub">${S.people}명, 한 사람당 ${won(sum / S.people)}</p>
      ${S.budget ? `<div class="budget" aria-hidden="true"><i style="width:${Math.min(100, sum / S.budget * 100)}%"></i></div><p>${left < 0 ? `예산 ${won(S.budget)}보다 <b>${won(-left)}</b> 더 썼습니다.` : `예산 ${won(S.budget)} 중 <b>${won(left)}</b> 남았습니다.`}</p>
        ${left >= 0 && days ? `<p>${allow < 0 ? '앞으로 낼 돈까지 치면 예산이 모자랍니다.' : t < DAYS[0].date ? `여행 ${days}일 동안 하루 <b>${won(allow)}</b>씩 쓸 수 있습니다.` : `오늘은 <b>${won(allow)}</b>까지, 지금 ${won(spent)} 썼습니다.`}</p>${dueSum ? `<p class="sub">앞으로 낼 입장료·식사·마사지 약 ${won(dueSum)}을 빼고 계산했습니다.</p>` : ''}` : ''}`
        : '<p class="sub" style="margin-top:.5rem">예산을 넣으면 남은 돈과 하루에 쓸 돈을 알려 줍니다.</p>'}</section>
      <p style="margin-top:.8rem"><button class="btn main" style="width:100%" data-act="expense">지출 기록</button></p>
      <div class="seg" role="group" aria-label="경비 보기">${Object.entries({ sum: '요약', list: '기록', cash: '현금' }).map(([k, n]) => `<button class="${purse === k ? 'on' : ''}" aria-pressed="${purse === k}" data-act="purse" data-id="${k}">${n}</button>`).join('')}</div>
      ${PURSE[purse]()}`;
  },

  more() {
    const menu = [['share', '가족과 실시간 공유', share.secret() ? '공유하는 중' : '일정과 예약을 함께 보기, 내 PC 연결'], ['book', '예약', '항공, 숙소, 차량, 입장권'], ['sos', '비상 연락처', '가족, 경찰, 병원, 상황별 대처법'], ['talk', '베트남어 회화', '검색하고 소리로 들려주기'], ['kit', '날짜별 챙길 것', '그날 꼭 챙길 것과 유의사항'], ['dok', '도깨비 할인 매장', '다낭·호이안 제휴 식당, 마사지, 기념품'], ['check', '준비물과 할 일', '출발 전 확인 목록'], ['guide', '여행 안내', '공항, 날씨, 음식, 돈, 건강, 사기 예방'], ['down', '내려받기', '오프라인 준비, 일정표 PDF, 달력, 연락처'], ['backup', '백업', '일정과 기록을 파일로 저장']];
    return `${head('더보기')}<div class="menu">${menu.map(([h, a, b]) => `<a href="#${h}"><span><b>${a}</b><span class="sub">${b}</span></span></a>`).join('')}</div>
      <h2>글자 크기</h2><div class="row" role="group" aria-label="글자 크기">${['보통', '크게', '아주 크게'].map((n, i) => `<button class="btn ${S.size === i ? 'main' : ''}" style="flex:1" aria-pressed="${S.size === i}" data-act="size" data-id="${i}">${n}</button>`).join('')}</div>
      <h2>휴대폰에 설치</h2><p><b>아이폰:</b> Safari 공유 버튼 → 홈 화면에 추가</p><p><b>안드로이드:</b> Chrome 메뉴 → 홈 화면에 추가</p><p class="sub" style="margin-top:.4rem">설치한 뒤 홈 화면 아이콘으로 열어 내용을 입력하세요. 아이폰은 Safari에서 입력한 내용이 옮겨지지 않을 수 있습니다.</p><p class="note" id="off" style="margin-top:.8rem">오프라인 준비 상태를 확인하는 중입니다.</p>`;
  },

  // 날짜와 상관없이 모든 날의 챙길 것과 유의사항
  kit() {
    const t = today();
    return `${back('날짜별 챙길 것', '그날 꼭 챙길 것과 조심할 것입니다. 여행 중에는 오늘 화면에 그날 것이 나옵니다.')}
      ${DAYS.filter((d) => DAY_KIT[d.date]).map((d) => `<h2 id="kit-${d.date}">${label(d.date)}${d.date === t ? ' <span class="tag now">오늘</span>' : ''}</h2><p class="sub">${esc(d.city)} · ${esc(d.title)}</p>${kitCard(d.date)}`).join('')}`;
  },

  // 다낭도깨비 카페 제휴 매장 (도깨비카드 할인)
  dok() {
    return `${back('도깨비 할인 매장', '다낭도깨비 카페 제휴 매장입니다. 도깨비카드나 카페 쿠폰을 보여 주면 할인됩니다.')}
      <section class="card kitcard"><h3>할인 받는 법</h3><ul class="kit">${DOK_HOW.map((x) => `<li>${x}</li>`).join('')}</ul>
      <h3>이렇게 말하세요</h3>${DOK_SAY.map(([k, v]) => `<p class="dsay"><span class="sub">${esc(k)}</span><b lang="vi">${esc(v)}</b></p>`).join('')}</section>
      ${DOK.map(([t, list]) => `<details class="dgroup"><summary>${esc(t)} <span class="sub">${list.length}곳</span></summary><ul class="dlist">${list.map(([n, desc, at, h, off]) => `<li><b>${esc(n)}</b> <span class="badge dok">${esc(off)}</span><span class="desc">${esc(desc)} · ${esc(at)}</span><span class="sub">${esc(h)}</span></li>`).join('')}</ul></details>`).join('')}
      <p class="sub" style="margin-top:1rem">다낭도깨비 카페 글을 ${DOK_AT}에 옮겨 적었습니다. 제휴 매장은 자주 바뀌니 가기 전에 <a href="${DOK_URL}" target="_blank" rel="noopener">카페 글</a>에서 다시 확인하세요.</p>`;
  },

  sos() {
    return `${back('비상 연락처')}<p class="note warn">생명이 위급하면 115(구급차)에 먼저 전화하고, 숙소 직원에게 통역을 부탁하세요.</p>
      <div style="margin-top:1rem">${CONTACTS.map(([n, s, tel]) => `<section class="card"><div class="row" style="align-items:center;justify-content:space-between;flex-wrap:nowrap"><span><b>${n}</b><br>${s}</span><a class="btn main" style="flex:none" href="tel:${tel}" aria-label="${n} 전화 걸기">전화</a></div></section>`).join('')}</div>
      <h2>가족과 보험 연락처</h2>${S.kin.map((k) => `<section class="card"><div class="row" style="align-items:center;justify-content:space-between;flex-wrap:nowrap"><button class="plain" data-act="kin" data-id="${esc(k.id)}" aria-label="${esc(k.name)} 수정"><b>${esc(k.name)}</b><br>${esc(k.tel)}${k.note ? `<br><span class="sub">${esc(k.note)}</span>` : ''}</button><a class="btn main" style="flex:none" href="tel:${esc(String(k.tel).replace(/[^\d+]/g, ''))}" aria-label="${esc(k.name)} 전화 걸기">전화</a></div></section>`).join('') || '<p>가족, 여행자보험, 카드사 번호를 넣어 두면 급할 때 바로 걸 수 있습니다.</p>'}<p style="margin-top:.8rem"><button data-act="kin">연락처 추가</button></p>
      <h2>이럴 때는 이렇게</h2>${SITUATIONS.map(([t, l]) => `<details><summary>${t}</summary><ol>${l.map((x) => `<li>${x}</li>`).join('')}</ol></details>`).join('')}
      <h2>병원</h2>${HOSPITALS.map(([c, id]) => `<section class="card"><h3>${c} · ${PLACES[id].ko}</h3><p class="sub">${PLACES[id].addr}</p><div class="row" style="margin-top:.7rem">${placeButtons(PLACES[id], 'p:' + id)}</div></section>`).join('')}
      <h2>급할 때 쓰는 말</h2>${phrases(PHRASES.length - 1)}
      <p class="sub" style="margin-top:1rem">나트랑에는 영사관이 없습니다. 호치민 총영사관이나 영사안전콜센터에 전화하세요. 연락처는 출발 전에 한 번 더 확인하세요.</p>`;
  },
  talk() { return `${back('베트남어 회화', '오른쪽 스피커를 누르면 바로 들립니다. 한글 발음은 대략적인 표기입니다.')}<label class="f" style="margin:0">문장 찾기<input id="findTalk" type="search" value="${esc(talkQ)}" placeholder="예: 얼마, 화장실, 약" autocomplete="off" enterkeyhint="search"></label><div id="talkHits">${talkHits()}</div>`; },
  check() { return `${back('준비물과 할 일')}<label class="f" style="margin:0 0 .8rem">준비물 찾기<input id="findPack" type="search" value="${esc(packQ)}" placeholder="예: 우산, 약, 배터리" autocomplete="off" enterkeyhint="search"></label><div id="packs">${packs()}</div>`; },
  guide() { return `${back('여행 안내', `${CHECKED_AT}에 정리했습니다. 요금과 규정은 바뀔 수 있습니다.`)}${GUIDE.map(([t, ps, links = []]) => `<details><summary>${t}</summary><ul class="tips">${ps.map((p) => `<li>${p}</li>`).join('')}</ul>${links.map(([n, u]) => `<p><a class="btn" href="${u}" target="_blank" rel="noopener">${n}</a></p>`).join('')}</details>`).join('')}`; },
  share() {
    const on = share.secret(), mineOn = my.secret();
    return `${back('가족과 실시간 공유')}${on ? `<p class="note" id="sync" role="status">${SYNC[share.status()]}</p>
      <p style="margin-top:1rem"><button class="btn main" style="width:100%" data-act="invite">가족에게 링크 보내기</button></p>
      <p class="note warn" style="margin-top:.8rem">링크를 가진 사람은 누구나 보고 고칠 수 있습니다. 가족에게만 보내세요.</p>`
      : `<p>한 사람이 고치면 다른 가족의 휴대폰에도 바로 나옵니다.</p>
      <p style="margin-top:1rem"><button class="btn main" style="width:100%" data-act="shareStart">공유 시작하기</button></p>
      <p class="sub" style="margin-top:.5rem">한 사람만 누르세요. 이 휴대폰의 일정과 예약이 가족에게 보이게 됩니다.</p>
`}
      <h2>내 PC와 휴대폰 연결</h2>${mineOn ? `<p class="note" id="mysync" role="status">${SYNC[my.status()]}</p>` : '<p>‘내가 챙길 것’ 체크를 내 기기끼리 똑같이 맞춥니다. 가족에게는 보이지 않습니다.</p>'}
      <p style="margin-top:.8rem"><button class="btn" style="width:100%" data-act="myLink">내 다른 기기로 링크 보내기</button></p>
      <p class="sub" style="margin-top:.5rem">나에게만 보내세요. 가족이 열면 내 체크와 섞입니다.</p>
      ${on && mineOn ? '' : `<h2>링크를 받았다면</h2><form data-form="joinLink"><label class="f">받은 링크 붙여넣기<input name="link" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://"></label><button class="btn" type="submit" style="margin-top:.6rem">연결하기</button></form>`}
      <h2>가족과 함께 보는 것</h2><p>일정, 다녀온 표시, 예약, 총무가 챙길 것, 경비와 예산, 가족 연락처</p>
      <h2>가족에게 안 보이는 것</h2><p>내가 챙길 것, 글자 크기</p>
      ${S.boss ? `<h2>총무</h2><p>${chief() ? '이 휴대폰이 총무입니다.' : '다른 휴대폰이 총무입니다. 총무가 휴대폰을 바꿨거나 맡을 사람이 바뀌었을 때만 누르세요.'}</p><p style="margin-top:.7rem">${chief() ? '<button data-act="quitChief">총무 그만두기</button>' : '<button data-act="beChief">이 휴대폰을 총무로 바꾸기</button>'}</p>` : ''}
      ${on ? '<h2>공유 끊기</h2><p class="sub">이 휴대폰만 공유에서 빠집니다. 지금까지의 내용은 남습니다.</p><p style="margin-top:.7rem"><button class="btn del" data-act="shareStop">공유 끊기</button></p>' : ''}${mineOn ? '<h2>내 기기 연결 끊기</h2><p class="sub">이 기기만 연결에서 빠집니다. 체크한 내용은 남습니다.</p><p style="margin-top:.7rem"><button class="btn del" data-act="myStop">내 기기 연결 끊기</button></p>' : ''}`;
  },
  down() {
    return `${back('내려받기')}<h2 style="margin-top:0">인터넷 없이 쓸 준비</h2><p class="note" id="ready" role="status">확인하는 중입니다.</p>
      <p style="margin-top:.8rem"><button class="btn main" style="width:100%" data-act="getAll">앱과 사진 모두 받기</button></p><p class="sub" style="margin-top:.4rem">사진까지 약 16MB입니다. 와이파이에서 받으세요.</p>
      <h2>길을 잃었을 때 보여 줄 카드</h2><p>이름, 가족 번호, 숙소를 베트남어로 적은 사진입니다. 부모님 휴대폰에 저장하거나 뽑아서 지갑에 넣어 드리세요.</p><p style="margin-top:.7rem"><button data-act="lostCard">카드 만들기</button></p>
      <h2>파일로 받기</h2><p class="sub">지금 앱에 있는 내용으로 만듭니다. 일정을 고치면 다시 받으세요. 일정표와 연락처에는 예약번호와 가족 번호가 들어갑니다.</p><ul>${Object.entries(FILES).map(([k, [n, d]]) => `<li><button class="ex" data-act="getFile" data-id="${k}"><span><b>${n}</b><br><span class="sub">${d}</span></span><span>받기</span></button></li>`).join('')}</ul>
      <p class="sub" style="margin-top:.6rem">안드로이드와 PC는 다운로드 폴더에 저장됩니다. 아이폰은 공유 창에서 ‘파일에 저장’을 누르세요.</p>
      <h2>미리 깔아 둘 앱</h2>${APPS.map(([n, d, g, a]) => `<section class="card"><h3>${n}</h3><p>${d}</p><div class="row" style="margin-top:.7rem"><a class="btn grow" href="https://play.google.com/store/apps/details?id=${g}" target="_blank" rel="noopener" aria-label="${n} 안드로이드용">안드로이드</a><a class="btn grow" href="https://apps.apple.com/kr/app/id${a}" target="_blank" rel="noopener" aria-label="${n} 아이폰용">아이폰</a></div></section>`).join('')}`;
  },
  backup() {
    return `${back('백업')}<p>만일에 대비해 파일로 저장해 두고, 필요할 때 다시 불러옵니다.</p><p style="margin-top:.6rem">가족과 함께 보려면 <a href="#share">실시간 공유</a>를 쓰세요.</p>
      <p class="note warn" style="margin-top:.8rem">파일에는 예약번호와 경비도 들어갑니다. 가족에게만 보내세요.</p>
      <div class="row" style="margin-top:1rem"><button class="btn main grow" data-act="export">파일로 내보내기</button><button class="grow" data-act="pick">파일 불러오기</button></div><input type="file" id="file" accept=".json,application/json" aria-label="백업 파일" hidden>
      <h2>처음 상태로</h2><p class="sub">내가 고친 일정, 예약, 경비와 준비물 체크가 모두 지워집니다. 가족 연락처와 직접 추가한 준비물은 남습니다.</p><p style="margin-top:.7rem"><button class="btn del" data-act="reset">모두 지우고 초기화</button></p>`;
  },
};

// ---------- 내려받기 ----------
// 파일에 넣을 내용을 만든다. 종류: [이름, 설명, 파일 이름, 만드는 함수]
const line = (look, text) => [look, text ? textOf(text) : ''];
const telOf = (t) => String(t).replace(/[^\d+]/g, '');
// 출발하는 날 인천에서의 일정과 돌아온 날 인천 도착은 한국 시각, 나머지는 베트남 시각이다
function koreanTime(date, it) {
  const t = timeOf(it);
  if (date === DAYS[0].date) return it.p !== 'dad' && !it.stay && t <= (booking('f1')?.time || '20:55');
  return date === DAYS.at(-1).date && t > (booking('f3')?.time || '02:00');
}
const stays = () => S.bookings.filter((b) => b.type === '숙소');
const stayPlace = (b) => PL(b.pid) ?? { ko: b.title, vi: b.vi, addr: b.addr };
const FILES = {
  plan: ['일정표', '날짜별 1안과 2안, 예약, 연락처를 종이로 뽑거나 부모님께 보내기 좋습니다. PDF', '베트남여행-일정표.pdf', () => pdf('베트남 가족여행 일정표', [
    { lines: [['h1', '베트남 가족여행'], ['p', `${label(DAYS[0].date)} ~ ${label(DAYS.at(-1).date)} · ${S.people}명`], ['sub', '시각은 베트남 기준이고, 인천에서의 시각만 한국 기준입니다.']] },
    ...[...chosenDays(), ...S.days.map((d) => S.use[d.date] ? d : dayB(d.date)).filter(Boolean)].flatMap((d, i) => [
      ...(i === S.days.length ? [{ page: true, stick: true, lines: [['h1', '다른 안'], ['sub', '2안은 비 올 때 일정입니다.']] }] : []),
      { stick: true, rule: true, gap: 34, lines: [['h2', `${label(d.date)} ${isB(d) ? '2안(비 올 때)' : '1안'}: ${d.title}`], ['sub', d.city], ['p', d.tip]] },
      ...sorted(d).map((it) => { const p = placeOf(it); return { left: timeOf(it) || '미정', lines: [['h3', nameOf(it)], ['p', it.note], ['p', it.easy && '힘들면: ' + it.easy], ['sub', p && [p.vi, p.addr].filter(Boolean).join(', ')]] }; }),
      ]),
    { page: true, stick: true, lines: [['h1', '예약']] },
    ...[...S.bookings].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map((b) => ({ rule: true, lines: [['h3', `${b.type} · ${b.title}${b.booked ? '' : ' (예약 전)'}`], ['p', [label(b.date), b.time, b.code && '예약번호 ' + b.code, b.phone].filter(Boolean).join(' · ')], ['sub', [stayPlace(b).vi, stayPlace(b).addr].filter(Boolean).join(', ')], ['p', b.memo]] })),
    { stick: true, gap: 44, lines: [['h1', '급할 때 연락처']] },
    ...[...S.kin.map((k) => [k.name, k.tel, k.note]), ...CONTACTS].map(([n, t, m]) => ({ lines: [['h3', `${n}  ${t}`], ['sub', S.kin.some((k) => k.name === n) ? m : '']] })),
    ...HOSPITALS.map(([c, id]) => ({ lines: [['h3', `${c} 병원: ${PLACES[id].ko}`], ['sub', [PLACES[id].vi, PLACES[id].addr].filter(Boolean).join(', ')]] })),
  ])],
  pack: ['준비물 목록', '체크 칸이 있는 목록입니다. 내 것과 총무가 챙길 것 모두. PDF', '베트남여행-준비물.pdf', () => {
    const part = (lead) => [{ text: 1, items: (lead ? S.adds : S.myAdds).map((x) => [x.id, esc(x.text), 0, '']), group: '직접 추가한 것' }, ...CHECKS].flatMap((g) => {
      const l = g.items.filter((x) => common(x[0]) === lead && !skipped(x));
      return l.length ? [{ stick: true, gap: 26, lines: [['h2', g.group]] }, ...l.map((x) => ({ box: true, on: ok(x), gap: 8, lines: [line('p', x[1] + (x[2] ? ' (필수)' : '')), line('sub', x[3])] }))] : [];
    });
    return pdf('베트남 가족여행 준비물', [{ stick: true, lines: [['h1', '내가 챙길 것']] }, ...part(false), { page: true, stick: true, lines: [['h1', '총무가 챙길 것']] }, ...part(true),
      { stick: true, gap: 40, lines: [['h1', '가져가면 안 되는 것']] }, ...FORBIDDEN.map(([t, x]) => ({ lines: [line('h3', t), line('p', x)] }))]);
  }],
  talk: ['베트남어 회화', '문장을 손가락으로 짚어 보여 주기 좋습니다. PDF', '베트남여행-회화.pdf', () => pdf('베트남어 회화', [{ stick: true, lines: [['h1', '베트남어 회화']] },
    ...PHRASES.flatMap((g) => [{ stick: true, gap: 34, lines: [['h2', g.group]] }, ...g.items.map(([ko, vi, say]) => ({ rule: true, lines: [['sub', ko], ['h3', vi], ['sub', say]] }))])])],
  guide: ['여행 안내와 대처법', '공항 순서, 음식, 돈, 여권 분실 같은 상황별 대처법. PDF', '베트남여행-안내.pdf', () => pdf('베트남 여행 안내', [{ stick: true, lines: [['h1', '여행 안내'], ['sub', `${CHECKED_AT}에 정리했습니다. 요금과 규정은 바뀔 수 있습니다.`]] },
    ...GUIDE.flatMap(([t, ps]) => [{ stick: true, gap: 34, lines: [line('h2', t)] }, ...ps.map((p) => ({ lines: [line('p', '· ' + p)] }))]),
    { page: true, stick: true, lines: [['h1', '이럴 때는 이렇게']] }, ...SITUATIONS.flatMap(([t, l]) => [{ stick: true, gap: 34, lines: [line('h2', t)] }, ...l.map((x, i) => ({ lines: [line('p', `${i + 1}. ${x}`)] }))])])],
  ics: ['달력에 넣기', '가기로 정한 안을 휴대폰 달력에 넣습니다. 시각은 한국과 베트남 시차에 맞춰집니다.', '베트남여행-일정.ics', () => ics(chosenDays().flatMap((d) => sorted(d).filter(timeOf).map((it) => {
    const p = placeOf(it);
    return { id: it.id, start: Date.parse(`${d.date}T${timeOf(it)}:00+0${koreanTime(d.date, it) ? 9 : 7}:00`), min: it.dur, title: nameOf(it) + (tentative(it) ? ' (시각 미정)' : ''), place: p && [p.vi, p.addr].filter(Boolean).join(', '), note: it.note };
  })))],
  vcf: ['연락처에 넣기', '영사관, 병원, 가족·보험 번호를 휴대폰 연락처에 넣습니다.', '베트남여행-연락처.vcf', () => vcf([
    ...CONTACTS.map(([n, , tel]) => ['베트남 ' + n, tel]), ...S.bookings.filter((b) => b.phone && telOf(b.phone)).map((b) => ['베트남 ' + b.title, telOf(b.phone), b.memo]), ...S.kin.map((k) => [k.name, telOf(k.tel), k.note])])],
  kml: ['지도 앱용 장소', '추천 장소와 병원을 오프라인 지도 앱 Organic Maps나 구글 내 지도에 넣습니다. KML', '베트남여행-장소.kml', () => kml(Object.entries(AREAS).map(([a, n]) => [n, Object.keys(PLACES).map(PL).filter((p) => p.area === a && coordOf(p)).map((p) => ({ name: `${p.ko} ${p.vi ?? ''}`.trim(), note: textOf([p.desc, p.addr].filter(Boolean).join(' / ')), ll: coordOf(p) }))]))],
  csv: ['경비 내역', '엑셀에서 볼 수 있습니다. CSV', '베트남여행-경비.csv', () => csv([['날짜', '분류', '내용', '낸 사람', '결제', '금액', '통화', '원으로'], ...[...S.expenses].sort((a, b) => a.date.localeCompare(b.date)).map((e) => [e.date, e.cat, e.title, e.by, PAYS[e.pay] ?? '', e.amount, e.cur === 'KRW' ? '원' : '동', Math.round(inWon(e))])])],
};
// 미리 깔아 둘 앱: [이름, 할 일, 안드로이드 번호, 아이폰 번호]
const APPS = [
  ['구글 지도', '설치한 뒤 프로필 → 오프라인 지도 → 나만의 지도 선택에서 <b>다낭·호이안</b>과 <b>나트랑</b>을 각각 내려받으세요.', 'com.google.android.apps.maps', 585027354],
  ['구글 번역', '언어 목록에서 <b>베트남어</b>와 <b>한국어</b> 옆의 내려받기를 누르세요.', 'com.google.android.apps.translate', 414706506],
  ['Grab', '차를 부르는 앱입니다. 한국에서 문자 인증과 카드 등록까지 마치세요.', 'com.grabtaxi.passenger', 647268330],
  ['Green SM', '전기 택시 앱입니다. 예전 이름은 Xanh SM입니다.', 'com.gsm.customer', 6446425595],
  ['Organic Maps', '인터넷 없이 길을 찾는 지도입니다. 베트남 지도를 받은 뒤 위의 ‘지도 앱용 장소’ 파일을 여세요. 선택 사항입니다.', 'app.organicmaps', 1567437057],
];
async function showOffline() {
  const s = await offlineState().catch(() => null), box = $('#ready');
  if (!box) return;
  if (!s) { box.textContent = '이 브라우저에서는 확인할 수 없습니다. 크롬이나 Safari로 열어 주세요.'; return; }
  const all = s.app && s.photos === s.all;
  box.innerHTML = `<b>${all ? '오프라인 준비가 끝났습니다.' : '아직 덜 받았습니다.'}</b><br>앱 화면과 일정: ${s.app ? '저장됨' : '아직'}<br>사진: ${s.all}장 중 ${s.photos}장 저장됨<br>날씨: ${forecastAt() ? new Date(forecastAt()).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric' }) + '에 받음' : '1월 6일부터 받을 수 있음'}`;
}

const SYNC = { off: '', on: '<b>연결됨.</b> 모두 최신 내용입니다.', sending: '<b>보내는 중입니다.</b>', connecting: '<b>연결하는 중입니다.</b> 고친 내용은 저장해 두었다가 보냅니다.', offline: '<b>인터넷이 끊겼습니다.</b> 고친 내용은 연결되면 자동으로 보냅니다.' };
const current = () => { const h = location.hash.slice(1); return Object.hasOwn(views, h) ? h : 'today'; };
let shownMinute = '';
function render(top = false) {
  const v = current();
  const tab = TABS.some((t) => t[0] === v) ? v : v === 'plans' ? 'plan' : v === 'whole' ? 'today' : 'more';
  const strip = $('.days')?.scrollLeft;
  document.documentElement.dataset.size = S.size;
  // 같은 구글 동선이면 지도는 그대로 두고 앞뒤만 새로 그린다(다시 불러오지 않게)
  const next = document.createElement('template');
  next.innerHTML = views[v]();
  if (next.querySelector('.say')) loadClips();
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
  if (v === 'down') showOffline();
  if ($('#slot')) {
    if (v === 'map') drawPlaces();
    else routeMap(v === 'today' ? chosen(today()) : shown());
  }
  shownMinute = nowTime();
  if (top) { $('#view').scrollTop = 0; $('#view').focus({ preventScroll: true }); }
}

// 맨 위로 버튼: 조금 내렸을 때만 하단 메뉴 바로 위에 나온다
$('#view').addEventListener('scroll', (e) => { $('#top').hidden = e.target.scrollTop < 400; }, { passive: true });
$('#top').addEventListener('click', () => {
  $('#view').scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  $('#view').focus({ preventScroll: true });
});

// 일정에서 옆으로 밀면 전날이나 다음 날로 넘어간다
const view = $('#view');
let swipe = null;
function turn(step) {
  const i = S.days.findIndex((d) => d.date === selected) + step;
  if (!S.days[i]) return toast(step < 0 ? '여행 첫날입니다' : '여행 마지막 날입니다');
  selected = S.days[i].date; tab = null;
  render(); view.scrollTop = 0;
  const strip = $('.days'), c = strip.querySelector('[aria-current]');
  strip.scrollTo({ left: c.offsetLeft - (strip.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let x = strip.nextElementSibling; x; x = x.nextElementSibling) x.animate([{ transform: `translateX(${step * 3}rem)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: 'ease-out' });
}
view.addEventListener('touchstart', (e) => {
  const { clientX: x, clientY: y } = e.touches[0];
  // 화면 양 끝은 휴대폰의 뒤로 가기 동작이 쓴다. 지도와 날짜 줄은 자기 움직임이 있다
  const strip = e.target.closest('.days'), own = e.target.closest('#slot') && !e.target.closest('.shield');
  swipe = current() === 'plan' && e.touches.length === 1 && x > 20 && x < innerWidth - 20 && !own ? { x, y, at: e.timeStamp, strip } : null;
}, { passive: true });
// 가로로 밀기 시작하면 브라우저의 뒤로 가기가 함께 움직이지 않게 막는다
view.addEventListener('touchmove', (e) => {
  if (!swipe || !e.cancelable) return;
  const dx = e.touches[0].clientX - swipe.x, dy = e.touches[0].clientY - swipe.y, b = swipe.strip;
  // 날짜 줄은 끝에 닿았을 때만 막고, 그 전에는 줄이 움직이게 둔다
  if (Math.abs(dx) > Math.abs(dy) && (!b || (dx > 0 ? b.scrollLeft <= 0 : b.scrollLeft >= b.scrollWidth - b.clientWidth - 1))) e.preventDefault();
}, { passive: false });
view.addEventListener('touchend', (e) => {
  if (!swipe || swipe.strip) { swipe = null; return; }
  const dx = e.changedTouches[0].clientX - swipe.x, dy = e.changedTouches[0].clientY - swipe.y, ms = e.timeStamp - swipe.at;
  swipe = null;
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.8 && ms < 800) turn(dx < 0 ? 1 : -1);
}, { passive: true });
view.addEventListener('touchcancel', () => { swipe = null; });

// ---------- 시트 ----------
const sheet = $('#sheet');
function open(html, full = false) {
  sheet.className = full ? 'full' : '';
  settle();
  sheet.innerHTML = `${full ? '' : '<div class="grab" aria-hidden="true"></div>'}<div class="sheet">${html}</div>`;
  if (!sheet.open) {
    sheet.showModal();
    if (!history.state?.sheet) history.pushState({ sheet: true }, '');
  }
  sheet.scrollTop = 0;
}
const close = () => { settle(); sheet.close(); };
// 뒤로 가기로 상세 닫기. 상세를 열 때 방문 기록을 한 칸 쌓아 두고, 뒤로 가면 화면은 그대로 둔 채 상세만 닫는다.
// 닫기 단추로 닫았을 때는 쌓아 둔 칸을 되돌려, 뒤로 가기를 두 번 누르지 않게 한다
let unwinding = false;
const unwind = () => { if (!unwinding && history.state?.sheet && !sheet.open) { unwinding = true; history.back(); } };
history.scrollRestoration = 'manual';
if (history.state?.sheet) history.replaceState(null, '');
sheet.addEventListener('close', unwind);
// 닫힌 상세 안의 구글 지도는 내려서 뒤에서 데이터와 배터리를 쓰지 않게 한다
sheet.addEventListener('close', () => sheet.querySelectorAll('.gmap iframe').forEach((f) => f.remove()));
addEventListener('popstate', () => {
  if (viewer.open) { unwinding = false; if (!history.state?.photo) viewer.close(); return; } // 사진만 닫고 상세는 남긴다
  const ours = unwinding; unwinding = false;
  if (history.state?.sheet) return unwind();
  if (!sheet.open) return;
  if (ours) history.pushState({ sheet: true }, ''); // 되돌리는 사이 다른 상세가 열렸다
  else close();
});

// 사진 크게 보기. 좌우로 넘기고, 닫기나 뒤로 가기, 아래로 쓸기로 닫는다
const viewer = $('#viewer');
let figsNow = null;
const slideAt = () => { const t = viewer.querySelector('.slides'); return Math.round(t.scrollLeft / t.clientWidth); };
const slideTo = (i, behavior = 'smooth') => { const t = viewer.querySelector('.slides'); t.scrollTo({ left: i * t.clientWidth, behavior }); };
function showPhotos(el) {
  const figs = [...(el.closest('.gallery, .dishes ul') ?? el.closest('figure').parentNode).querySelectorAll('figure')], n = figs.length;
  figsNow = figs;
  viewer.innerHTML = `<div class="vtop"><span class="vno" role="status"></span><button data-v="close" aria-label="사진 닫기">✕</button></div>
    <div class="slides" tabindex="0">${figs.map((f) => `<figure><div><img src="${f.querySelector('img').getAttribute('src')}" alt="${esc(f.querySelector('img').alt)}"></div><figcaption>${f.querySelector('figcaption').innerHTML}</figcaption></figure>`).join('')}</div>
    ${n > 1 ? '<button class="vgo" data-v="prev" aria-label="이전 사진">‹</button><button class="vgo next" data-v="next" aria-label="다음 사진">›</button>' : ''}`;
  viewer.showModal();
  history.pushState({ sheet: sheet.open, photo: true }, '');
  const count = () => {
    const i = slideAt();
    viewer.querySelector('.vno').textContent = n > 1 ? `${i + 1} / ${n}` : '';
    viewer.querySelector('[data-v=prev]')?.toggleAttribute('disabled', i === 0);
    viewer.querySelector('[data-v=next]')?.toggleAttribute('disabled', i === n - 1);
  };
  viewer.querySelector('.slides').addEventListener('scroll', count, { passive: true });
  slideTo(figs.indexOf(el.closest('figure')), 'instant'); count();
  viewer.querySelector('.slides').focus();
}
viewer.addEventListener('click', (e) => {
  const v = e.target.closest('[data-v]')?.dataset.v;
  if (v === 'close') viewer.close();
  else if (v) slideTo(slideAt() + (v === 'next' ? 1 : -1));
});
viewer.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault(); slideTo(slideAt() + (e.key === 'ArrowRight' ? 1 : -1));
});
let pull = null;
viewer.addEventListener('touchstart', (e) => { pull = e.touches.length === 1 && (window.visualViewport?.scale ?? 1) < 1.05 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
viewer.addEventListener('touchend', (e) => {
  const t = e.changedTouches[0];
  if (pull && t.clientY - pull.y > 80 && Math.abs(t.clientX - pull.x) < 60) viewer.close();
  pull = null;
});
viewer.addEventListener('close', () => {
  // 크게 본 마지막 사진이 작은 사진 줄에서도 보이게 맞춘다
  const g = figsNow?.[0]?.closest('.gallery.many'), f = figsNow?.[slideAt()];
  if (g && f) g.scrollTo({ left: f.offsetLeft - figsNow[0].offsetLeft, behavior: 'instant' });
  viewer.innerHTML = ''; figsNow = null;
  if (history.state?.photo && !unwinding) { unwinding = true; history.back(); }
});
addEventListener('resize', () => { if (viewer.open) slideTo(slideAt(), 'instant'); });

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
// 일정 상세에서 고를 수 있는 장소 버튼. 추천 후보와, 같은 지역의 같은 종류 장소 전체(평점 높은 순)
const CAT_NAME = { food: '식당', cafe: '카페', snack: '간식', money: '환전·ATM', spa: '마사지', shop: '쇼핑', sight: '명소', park: '놀거리' };
const pickBtn = (it, o) => `<button class="pl" data-act="pick2" data-id="${esc(it.id)}|${o}"><i class="dot ${PLACES[o].cat}">${GLYPH[PLACES[o].cat]}</i><span><b>${PLACES[o].ko}</b>${dokTag(PLACES[o])}${PLACES[o].badge ? `<span class="badge">${PLACES[o].badge}</span>` : ''}${stars(o, false)}<span class="desc">${PLACES[o].desc}</span></span></button>`;
const sameKind = (it, p) => Object.keys(PLACES).filter((k) => k !== it.p && !it.opts.includes(k) && PLACES[k].area === p.area && PLACES[k].cat === p.cat).sort((a, b) => (RATING[b]?.[0] ?? 0) - (RATING[a]?.[0] ?? 0) || (RATING[b]?.[1] ?? 0) - (RATING[a]?.[1] ?? 0));
const KIND_OF = { sight: '관광', park: '관광', food: '식사', cafe: '식사', snack: '식사', money: '쇼핑', spa: '휴식', shop: '쇼핑' };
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
const ORIGIN = Object.fromEntries([...DAYS, ...PLAN_B].flatMap((d) => d.items.map((x) => [x.id, x.p])));
// 그곳 사진 뒤에 주변 풍경을 잇는다. 주변 풍경은 이름 앞에 ~를 붙여 구분한다
const photosOf = (id) => [...(PHOTOS[id] ?? []), ...(NEAR[id] ?? []).map((n) => '~' + n)];
const itemPhotos = (it) => ITEM_PHOTOS[it.like ?? it.id] && it.p === ORIGIN[it.id] ? ITEM_PHOTOS[it.like ?? it.id] : photosOf(it.stay ? booking(it.stay)?.pid : it.p);
// CC BY, CC BY-SA 사진은 촬영자와 조건 표시가 의무다. 저작권이 없는 사진(CC0, 퍼블릭 도메인)만 생략한다
const mustCredit = (f) => f.lic.startsWith('CC BY');
function gallery(names) {
  if (!names?.length) return '';
  return `${names.length > 1 ? `<p class="sub count">사진 ${names.length}장. 옆으로 넘겨 보세요.</p>` : ''}<div class="gallery${names.length > 1 ? ' many' : ''}" ${names.length > 1 ? 'tabindex="0" role="group" aria-label="사진"' : ''}>${names.map((name) => {
    const near = name[0] === '~', n = near ? name.slice(1) : name, f = IMAGES[n];
    return `<figure class="photo"><button class="zoom" data-act="photo" aria-label="${esc(f.cap)} 사진 크게 보기"><img src="img/${n}.webp" width="${f.w}" height="${f.h}" alt="${esc(f.cap)}"></button><figcaption>${f.ex ? `<b>${esc(f.cap)} 예시이며 이곳 사진이 아닙니다.</b>` : near ? `<b>주변 풍경: ${esc(f.cap)}</b>` : esc(f.cap)}${!mustCredit(f) ? '' : `<br>사진: <a href="${esc(f.src)}" target="_blank" rel="noopener">${esc(f.by)}</a>, ${f.licUrl ? `<a href="${esc(f.licUrl)}" target="_blank" rel="noopener">${esc(f.lic)}</a>` : esc(f.lic)}`}</figcaption></figure>`;
  }).join('')}</div>`;
}
const rateLine = (id) => stars(id) && `<p class="rated">${stars(id)} <span class="sub">${RATED_AT} 구글 기준</span></p>`;
const googleSlot = '<section class="rating"><h3>구글 지도와 평점</h3><div class="gmap"></div></section>';
const fillGoogle = (p) => p && showGoogle(sheet.querySelector('.gmap'), googleName(p), p.ko);
// 환전소 상세에 붙는 공통 안내. 베트남가이드(2026년 12월 3일 수정) 글을 바탕으로 정리했다
const MONEY_TIPS = `<section class="mtips"><h3>환전할 때 알아둘 것</h3><ul class="tips">
<li><b>2026년 2월부터 단속이 세졌습니다.</b> 허가 없는 곳의 환전은 벌금 대상입니다(시행령 340/2025). 금은방이 허가를 받았는지는 알기 어렵습니다. 여행 경비 정도의 소액은 경고 수준이고 처벌 사례는 거의 없다고 하지만, 1,000달러가 넘는 큰돈은 은행에서 바꾸세요.</li>
<li><b>무엇을 가져갈까:</b> 원화 5만원권도 받지만 깨끗한 100달러권을 더 잘 쳐줍니다. 접히거나 낙서된 지폐는 덜 쳐주거나 안 받습니다.</li>
<li><b>바꾸기 전에:</b> 계산기로 받을 금액을 먼저 보여 달라고 하세요. 받은 돈은 자리를 뜨기 전에 세어 보세요. 나간 뒤에는 따질 수 없습니다.</li>
<li><b>찢어진 지폐:</b> 찢어지거나 낡은 동 지폐는 다른 가게에서 안 받으니 그 자리에서 바꿔 달라고 하세요.</li>
<li><b>공항:</b> 시내보다 약 4% 불리합니다. 첫날 쓸 돈만 바꾸세요.</li>
<li><b>시세 참고:</b> 2026년 7월 다낭 시내 기준 100달러가 약 264만 동, 5만 원이 약 85만 동이었습니다. 은행은 여권을 요구할 수 있습니다.</li>
</ul><p class="sub"><a href="https://vietnamguide.co.kr/%EB%B2%A0%ED%8A%B8%EB%82%A8-%ED%99%98%EC%A0%84-%EC%96%B4%EB%94%94%EC%97%90%EC%84%9C-%ED%99%98%EC%A0%84%EC%9D%84-%ED%95%B4%EC%95%BC%EB%90%A0%EA%B9%8C/" target="_blank" rel="noopener">베트남가이드 환전 안내</a> (2026년 12월 3일 수정)를 바탕으로 정리했습니다.</p></section>`;
// ATM 상세에 붙는 공통 안내. 트래블카드 ATM 안내 글들(2025~2026년)을 바탕으로 정리했다
const ATM_TIPS = `<section class="mtips"><h3>ATM 쓸 때 알아둘 것</h3><ul class="tips">
<li><b>어떤 카드:</b> 트래블로그·트래블월렛 같은 트래블카드는 TPBank, VPBank ATM에서 현지 수수료가 없다는 후기가 많습니다. 화면에 수수료가 나오면 취소하고 다른 은행 ATM을 쓰세요.</li>
<li><b>꼭 고를 것:</b> 화면에 '환전하여 출금(With conversion)'과 '환전 없이 출금(Without conversion)'이 나오면 <b>Without conversion</b>을 고르세요. 원화로 바꿔 주는 쪽은 환율이 나쁩니다.</li>
<li><b>한도:</b> 트래블카드마다 한 달 무료 인출 한도가 있습니다(예: 월 500달러). 넘으면 수수료가 붙으니 앱에서 확인하세요.</li>
<li><b>안전:</b> 밤에는 밝은 곳이나 건물 안 ATM을 쓰고, 비밀번호 누를 때 손으로 가리세요. 돈과 카드를 챙겼는지 꼭 확인하세요.</li>
<li><b>창구 시간:</b> 은행 창구는 평일 오전에만 여는 곳이 많습니다. 카드가 기계에 먹히면 창구가 열 때 여권을 들고 찾아가야 하니, 가능하면 창구가 열린 시간에 쓰세요.</li>
</ul><p class="sub"><a href="https://sudanghelp.co.kr/blog/atm-guide-2026/" target="_blank" rel="noopener">ATM 수수료 안내 (2026)</a>, <a href="https://www.tripstore.kr/blog/%EB%B2%A0%ED%8A%B8%EB%82%A8-%ED%99%98%EC%A0%84-%ED%8A%B8%EB%9E%98%EB%B8%94%EC%B9%B4%EB%93%9C-atm" target="_blank" rel="noopener">트래블카드 ATM 안내</a>를 바탕으로 정리했습니다. 은행 정책은 바뀔 수 있습니다.</p></section>`;
// 추천 메뉴. 메뉴판 이름은 직원에게 보여 주는 용도이고, 사진은 그 가게가 아닌 같은 요리의 예시다
const dishPic = (ko, n) => { const f = IMAGES[n]; return `<figure class="dpic"><button class="zoom" data-act="photo" aria-label="${esc(ko)} 예시 사진 크게 보기"><img src="img/${n}.webp" width="${f.w}" height="${f.h}" alt="${esc(f.cap)}" loading="lazy"></button><figcaption class="vh"><b>${esc(ko)}: ${esc(f.cap)}이며 이 가게 사진이 아닙니다.</b>${!mustCredit(f) ? '' : `<br>사진: <a href="${esc(f.src)}" target="_blank" rel="noopener">${esc(f.by)}</a>, <a href="${esc(f.licUrl)}" target="_blank" rel="noopener">${esc(f.lic)}</a>`}</figcaption></figure>`; };
// CC BY 사진은 목록 아래에 촬영자와 조건을 보이게 적는다
const dishCredit = (l) => { const c = [...new Set(l.map((m) => m[3]).filter((n) => n && mustCredit(IMAGES[n])))]; return c.length ? `<p class="sub credit">예시 사진: ${c.map((n) => `${esc(IMAGES[n].cap.replace(' 예시 사진', ''))} <a href="${esc(IMAGES[n].src)}" target="_blank" rel="noopener">${esc(IMAGES[n].by)}</a>, <a href="${esc(IMAGES[n].licUrl)}" target="_blank" rel="noopener">${esc(IMAGES[n].lic)}</a>`).join(' · ')}</p>` : ''; };
// 상세 창 아래 현지 이름과 주소: 기사님께 보여 줄 때도 무엇인지 알 수 있게 이름표를 붙인다
// 목록에 바로 보일 한 줄: 영업시간을 맨 앞에 두고, 한눈 정보에 이미 적힌 시간은 빼서 겹치지 않게 한다
const glanceOf = (p) => { const h = p.hours && p.cat !== 'stay', g = (p.glance ?? '').split(' · ').filter((x, i) => x && !(h && !i && /\d:\d\d|24시간/.test(x))); return h || g.length ? `<span class="glance">${h ? `영업시간: ${esc(p.hours)}${g.length ? ' · ' : ''}` : ''}${esc(g.join(' · '))}</span>` : ''; };
const addrLine = (p) => p && (p.vi || p.addr) ? `<p class="sub paddr"><b>${p.addr ? '주소' : '현지 이름'}</b> <span lang="vi">${esc([p.vi, p.addr].filter(Boolean).join(', '))}</span></p>` : '';
const menuOf = (p) => !MENU[p.id] ? '' : `<section class="dishes"><h3>추천 메뉴</h3><p class="sub">한국 사람 입맛에 잘 맞는다는 후기가 많은 메뉴입니다. 주문할 때 아래 베트남어·영어 이름을 직원에게 보여 주세요.</p><ul>${MENU[p.id].map(([ko, vi, why, pic]) => `<li class="${pic ? '' : 'np'}">${pic ? dishPic(ko, pic) : ''}<div><b>${esc(ko)}</b><span class="mvi" lang="vi">${esc(vi)}</span>${why ? `<span class="why">${esc(why)}</span>` : ''}</div></li>`).join('')}</ul>${dishCredit(MENU[p.id])}</section>`;
const facts = (p) => `<p style="margin-top:.7rem">${p.desc ?? ''}</p>${p.tip ? `<p class="note" style="margin-top:.7rem"><b>부모님과 갈 때:</b> ${p.tip}</p>` : ''}${p.hours || p.price || p.shows ? `<dl class="facts">${p.hours ? `<dt>영업시간</dt><dd>${p.hours}</dd>` : ''}${p.price ? `<dt>가격</dt><dd>${p.price}</dd>` : ''}${p.shows ? `<dt>공연</dt><dd>${p.shows}</dd>` : ''}</dl>` : ''}${p.cat === 'money' ? (p.badge === 'ATM' ? ATM_TIPS : MONEY_TIPS) : ''}${menuOf(p)}`;

// 받침에 맞춰 '로/으로'를 붙인다
const ro = (s) => { const c = (s.charCodeAt(s.length - 1) - 0xac00) % 28; return s + (c > 0 && c !== 8 && /[가-힣]$/.test(s) ? '으로' : '로'); };

// ---------- AI에게 물어보기 ----------
// 답은 휴대폰에 설치된 AI 앱에서 본다. 여기서는 일정과 조건을 붙인 질문만 만들어 넘긴다.
let asking;
const PARTY = '성인 5명(60세 이상 3명, 최고령 70대)이 베트남 여행을 합니다.';
const dayText = (day) => `${label(day.date)} ${day.city} 일정:\n${sorted(day).map((i) => `- ${timeOf(i) || '시간 미정'} ${nameOf(i)} (${i.dur ? spend(i.dur) + ', ' : ''}${WALK[i.walk] ?? WALK[0]})`).join('\n')}`;
function askAbout(id) {
  if (!id) {
    const day = shown();
    return { about: `${label(day.date)} ${day.city} ${isB(day) ? '2안' : '1안'}`, context: `${PARTY}\n\n${dayText(day)}`,
      ideas: ['이 일정에서 부모님께 무리한 부분과 대안을 알려주세요.', '비가 오면 어떻게 바꾸면 좋을까요?', '이 날 무엇을 입고 챙겨야 할까요?'] };
  }
  const [d, it] = id.startsWith('i:') ? findItem(id.slice(2)) : [], p = it ? placeOf(it) : PL(id.slice(2));
  const name = it ? nameOf(it) : p.ko, food = ['food', 'cafe', 'snack'].includes(p?.cat);
  const day = d ?? chosenDays().find((x) => x.date === visitsOf(p.id)[0]?.date);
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

// 회화 음성: 베트남어 문장 → 소리 파일. 누르는 즉시 나오도록 회화 화면을 열 때 미리 불러 둔다
const VOICE_FILE = 'voice/vi-1.json', player = new Audio();
let clips = null, clipJob = null;
const loadClips = () => clipJob ??= fetch(VOICE_FILE).then((res) => { if (!res.ok) throw Error(res.status); return res.json(); }).then(async (all) => {
  const made = {};
  for (const [vi, b64] of Object.entries(all)) made[vi] = URL.createObjectURL(new Blob([Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0))], { type: 'audio/mpeg' }));
  return clips = made;
}).catch(() => { clipJob = null; return {}; });
function hush() {
  player.pause(); window.speechSynthesis?.cancel();
  document.querySelectorAll('.say.on').forEach((x) => x.classList.remove('on'));
}

const acts = {
  close,
  planTab(id) { tab = id; render(); document.querySelector(`[data-act=planTab][data-id=${id}]`)?.focus({ preventScroll: true }); },
  goPlan(id) { const [d, k] = id.split('|'); close(); selected = d; tab = k; if (location.hash === '#plan') render(true); else location.hash = 'plan'; },
  pickPlan() { const b = isB(shown()); if (b) S.use[selected] = true; else delete S.use[selected]; tab = null; save(); render(); toast(`${label(selected)}은 ${b ? '2안' : '1안'}으로 정했습니다. 예약도 확인하세요.`); },
  day: (id) => { selected = id; tab = null; render(); $('.days [aria-current]').focus({ preventScroll: true }); },
  done: (id, el) => { S.done[id] = el.checked; save(); render(); },
  whose: (id) => { who = id; render(); document.querySelector(`[data-act=whose][data-id=${id}]`)?.focus({ preventScroll: true }); },
  packing: (id) => { packing = id; render(); document.querySelector(`[data-act=packing][data-id=${id}]`)?.focus({ preventScroll: true }); },
  mapKind(k) {
    if (k === 'google' && !navigator.onLine) return toast('구글 지도는 인터넷이 연결되면 볼 수 있습니다.');
    numbered = k === 'number'; render(); document.querySelector(`[data-act=mapKind][data-id=${k}]`)?.focus({ preventScroll: true });
  },
  beChief() {
    if (S.boss && !chief() && !confirm('이미 총무가 있습니다. 이 휴대폰을 총무로 바꿀까요?\n\n지금 총무의 휴대폰에서는 더 이상 체크할 수 없게 됩니다.')) return;
    claim(); save(); render(true); toast('이제 총무가 챙길 것을 체크할 수 있습니다');
  },
  quitChief() { if (!confirm('총무를 그만둘까요? 체크한 내용은 그대로 남고, 다른 가족이 총무를 맡을 수 있습니다.')) return; S.boss = ''; save(); render(true); toast('총무를 내려놓았습니다'); },
  addFound() { const text = packQ.slice(0, 60); if (!text) return; S.myAdds.push({ id: 'my-' + uid(), text }); save(); render(); toast('내 준비물에 추가했습니다'); },
  addCheck: () => form('addCheck', '', who === 'lead' ? '총무 항목 추가' : '내 준비물 추가', field('text', '무엇을 챙길까요?', '', 'required maxlength="60" autocomplete="off"')),
  skip(id) { if (S.skip[id]) delete S.skip[id]; else { S.skip[id] = true; delete S.mine[id]; } save(); render(); document.querySelector(`[data-act=skip][data-id="${id}"]`)?.focus({ preventScroll: true }); },
  delAdd(id) { if (!confirm('이 항목을 삭제할까요?')) return; for (const k of ['adds', 'myAdds']) S[k] = S[k].filter((x) => x.id !== id); delete S.checks[id]; delete S.mine[id]; save(); render(); },
  check(id, el) { if (common(id) && !chief()) return render(); (common(id) ? S.checks : S.mine)[id] = el.checked; save(); render(); },
  size: (id) => { S.size = Number(id); save(); render(); },
  item(id) {
    const [d, it] = findItem(id); if (!it) return;
    const p = placeOf(it);
    open(`<p class="sub">${label(d.date)} ${esc(timeOf(it))}</p><h2 id="sheet-title">${esc(nameOf(it))}</h2><p><span class="tag">${esc(it.kind)}</span><span class="tag">${WALK[it.walk] ?? WALK[0]}</span>${it.dur ? `<span class="tag">${spend(it.dur)}</span>` : ''}${tentative(it) ? hot : ''}</p>${((c) => c ? `<p class="rated">${c}</p>` : '')(costTag(it, d))}${rateLine(it.stay ? booking(it.stay)?.pid : it.p)}
      ${it.note ? `<p style="margin-top:.7rem">${esc(it.note)}</p>` : ''}${it.easy ? `<p class="easy"><b>힘들면</b> ${esc(it.easy)}</p>` : ''}${p?.dok ? `<p class="easy"><b>도깨비 할인</b> ${esc(p.dok)} <a href="#dok">제휴 매장 전체</a></p>` : ''}${gallery(itemPhotos(it))}${photoLink(p, itemPhotos(it).length)}${p ? googleSlot : ''}${p?.id ? facts(p) : ''}${addrLine(p)}
      ${it.stay && !p ? '<p class="note" style="margin-top:.7rem">숙소를 정하면 지도와 택시 카드가 생깁니다.</p>' : ''}
      <div class="row">${placeButtons(p, it.id)}<button class="grow" data-act="editItem" data-id="${esc(it.id)}">수정·날짜 이동</button><button class="grow" data-act="ask" data-id="i:${esc(it.id)}">AI에게 물어보기</button><button class="grow" data-act="close">닫기</button></div>
      ${it.opts?.length > 1 ? `<h3 style="margin-top:1.4rem">다른 추천으로 바꾸기</h3>${it.opts.filter((o) => o !== it.p && PL(o)).map((o) => pickBtn(it, o)).join('')}` : ''}${it.opts && p ? ((l) => l.length ? `<details class="more"><summary>같은 지역 다른 ${CAT_NAME[p.cat] ?? '곳'} ${l.length}곳</summary>${l.map((o) => pickBtn(it, o)).join('')}</details>` : '')(sameKind(it, p)) : ''}`);
    fillGoogle(p);
  },
  pick2(id) { const [i, o] = id.split('|'), it = findItem(i)[1]; it.p = o; if (Array.isArray(it.opts) && !it.opts.includes(o)) it.opts.push(o); save(); close(); render(); toast(`${ro(PLACES[o].ko)} 바꿨습니다`); },
  filter(id) { const [k, v] = id.split(':'); F[k] = v; render(); document.querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true }); },
  find() { const d = S.days.find((x) => x.date === selected); F.area = selected >= '2027-01-25' ? 'nt' : d.city.includes('호이안') ? 'ha' : 'dn'; F.cat = 'all'; location.hash = 'map'; },
  findStay(id) { F.area = (id ? id === 'h2' : (current() === 'today' ? today() : selected) >= '2027-01-25') ? 'nt' : 'dn'; F.cat = 'stay'; if (location.hash === '#map') render(); else location.hash = 'map'; },
  locate: () => locate(() => toast('위치를 찾지 못했습니다. 휴대폰의 위치 권한을 확인하세요.')),
  place(id) {
    const p = PL(id), stay = p.area === 'nt' ? 'h2' : 'h1';
    open(`<p class="sub">${AREAS[p.area]} · ${PLACE_CATS[p.cat]} · ${fromStay(p)}</p><h2 id="sheet-title">${p.ko}</h2>${p.badge ? `<p><span class="badge">${p.badge}</span></p>` : ''}${p.dok ? `<p class="easy"><b>도깨비 할인</b> ${esc(p.dok)} <a href="#dok">제휴 매장 전체</a></p>` : ''}${rateLine(id)}${placeCost(id) ? `<p class="rated">${placeCost(id)}${FEE[TICKET[id] ?? id] ? `<br><span class="sub">${FEE[TICKET[id] ?? id].note}</span>` : ''}</p>` : ''}
      ${visitsOf(id).map((v) => `<button class="when" data-act="goDay" data-id="${v.date}"><span><b>${esc(v.text)}</b>${v.title ? `<br>${esc(v.title)}` : ''}</span><span>그날 일정 보기</span></button>`).join('') || `<p class="sub">${esc(maybeOf(id).map((v) => v.text).join(', ') || '아직 일정에 없습니다.')}</p>`}${gallery(photosOf(id))}${photoLink(p, photosOf(id).length)}${googleSlot}${facts(p)}${addrLine(p)}
      <div class="row">${p.cat === 'stay' ? `<button class="btn main grow" data-act="setStay" data-id="${stay}|${id}">우리 숙소로 정하기</button>` : `<button class="btn main grow" data-act="addPlace" data-id="${id}">일정에 추가</button>`}${placeButtons(p, 'p:' + id)}<button class="grow" data-act="zoom" data-id="${id}">지도에서 크게 보기</button><button class="grow" data-act="ask" data-id="p:${id}">AI에게 물어보기</button><button class="grow" data-act="close">닫기</button></div>`);
    fillGoogle(p);
  },
  goDay(id) { close(); selected = id; tab = null; if (location.hash === '#plan') render(true); else location.hash = 'plan'; },
  // 일정의 번호: 지도로 올라가 그 장소만 크게 보여준다
  pin(id) {
    const [d] = findItem(id), r = schedule(d).find((x) => x.it.id === id), slot = $('#slot'), name = r.it.stay ? nameOf(r.it) : r.spot.ko;
    if (slot.dataset.key) {
      slot.innerHTML = `<div class="pinned"><b>${r.no}. ${esc(name)}</b><button data-act="wholeDay" data-id="${d.date}">하루 동선 보기</button></div><div class="gmap"></div>`;
      showGoogle(slot.lastElementChild, askName(r.spot), name);
    } else focusOn(coordOf(r.spot), name);
    slot.scrollIntoView({ block: 'center' });
  },
  wholeDay() { $('#slot').replaceChildren(); render(); },
  // 장소 목록의 동그라미: 상세를 열지 않고 위 지도를 그곳으로 옮긴다
  spot(id) { focusOn(coordOf(PL(id)), PLACES[id].ko); $('#slot')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); },
  zoom(id) { close(); focusOn(coordOf(PL(id)), PLACES[id].ko); $('#slot')?.scrollIntoView({ block: 'center' }); },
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
    for (const k of ['items', 'city', 'title', 'tip']) [a[k], b[k]] = [b[k], a[k]];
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
  photo(id, el) { showPhotos(el); },
  async speak(id, el) {
    const [g, i] = id.split('-').map(Number), vi = PHRASES[g].items[i][1], again = el.classList.contains('on');
    hush();
    if (again) return; // 나오는 중에 다시 누르면 멈춘다
    el.classList.add('on');
    const clip = (clips ?? await loadClips())[vi];
    if (!el.classList.contains('on')) return; // 불러오는 사이 다른 문장을 눌렀다
    if (clip) {
      player.src = clip; player.onended = hush;
      try { await player.play(); } catch (err) { if (err.name !== 'AbortError') { hush(); toast('소리를 내지 못했습니다. 다시 눌러 주세요.'); } }
      return;
    }
    // 만들어 둔 음성이 없으면 휴대폰에 있는 베트남어 음성으로 읽는다
    const voice = window.speechSynthesis?.getVoices().find((v) => v.lang.toLowerCase().startsWith('vi'));
    if (!voice) { hush(); toast('음성을 받지 못했습니다. 인터넷에 연결한 뒤 다시 눌러 주세요.'); return; }
    const u = new SpeechSynthesisUtterance(vi.replace(/\s*\(.*?\)/g, ''));
    u.voice = voice; u.lang = voice.lang; u.rate = .8; u.onend = () => { if (el.classList.contains('on')) hush(); };
    speechSynthesis.speak(u);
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
  suggest(id) {
    const [, type, title, date, time, memo] = SUGGEST.find((x) => x[0] === id);
    if (!booking(id)) S.bookings.push({ id, code: '', vi: '', addr: '', phone: '', type, title, date, time, memo, booked: false });
    save(); render(); toast('예약 목록에 넣었습니다');
  },
  kin(id) {
    const k = S.kin.find((x) => x.id === id);
    form('kin', id, k ? '연락처 수정' : '연락처 추가', `${field('name', '이름', k?.name, 'required maxlength="30" placeholder="예: 엄마, 여행자보험, 호텔"')}${field('tel', '전화번호', k?.tel, 'type="tel" required placeholder="+82 10 1234 5678"')}${field('note', '메모 (선택)', k?.note, 'maxlength="120" placeholder="예: 혈압약 복용"')}<p class="sub" style="margin-top:.6rem">베트남에서 한국 번호로 걸 때는 +82를 쓰고 맨 앞 0을 뺍니다.</p>`, k && ['delKin', k.id]);
  },
  delKin(id) { if (!confirm('이 연락처를 삭제할까요?')) return; S.kin = S.kin.filter((k) => k.id !== id); save(); close(); render(); },
  async marketRate(_, el) {
    el.disabled = true;
    try { const r = await marketRate(), box = sheet.querySelector('[name=rate]'); if (box) { box.value = r; toast(`오늘 환율은 100동에 ${r}원입니다. 저장을 눌러 주세요.`); } }
    catch { toast('환율을 가져오지 못했습니다. 직접 입력해 주세요.'); }
    el.disabled = false;
  },
  delBooking(id) { if (!confirm('이 예약을 삭제할까요?')) return; S.bookings = S.bookings.filter((b) => b.id !== id); save(); close(); render(); },
  expense(id) {
    const ref = id?.startsWith('new:') ? id.slice(4) : '', fee = ref && feeOf(ref, [...S.days, ...S.alts].find((d) => d.items.some((x) => feeKey(x) === ref))?.date ?? today()), book = ref.startsWith('b:') && booking(ref.slice(2));
    const old = S.expenses.find((x) => x.id === id), last = S.expenses.at(-1);
    const e = old ?? (fee ? { amount: fee.vnd, cat: fee.cat, title: fee.title, date: today() > DAYS[0].date ? today() : fee.date } : book ? { cur: 'KRW', cat: CATS.includes(book.type) ? book.type : book.type === '차량' ? '교통' : '관광', title: book.title, pay: 'card' } : undefined);
    const names = [...new Set([...S.expenses.map((x) => x.by), '공동 경비'].filter(Boolean))];
    // 자주 쓰는 것만 위에 두고 나머지는 접는다. 결제 방법과 낸 사람은 지난번 것을 그대로 쓴다
    const pay = old ? old.pay ?? '' : e?.pay ?? (fee ? 'cash' : last?.pay || 'cash'), by = old ? old.by ?? '' : last?.by ?? '', date = e?.date ?? today();
    const radios = (name, title, list, v) => `<fieldset class="taps"><legend>${title}</legend>${list.map(([k, n]) => `<label><input type="radio" name="${name}" value="${esc(k)}" ${k === v ? 'checked' : ''}><span>${esc(n)}</span></label>`).join('')}</fieldset>`;
    form('expense', id, old ? '지출 수정' : '지출 기록', `<div class="two wide">${field('amount', '금액', e?.amount?.toLocaleString('ko-KR'), 'inputmode="decimal" required autocomplete="off"')}${select('cur', '통화', [['VND', '동'], ['KRW', '원']], e?.cur ?? 'VND')}</div>
      <div class="keys" role="group" aria-label="금액 빨리 넣기">${[[1e4, '+1만'], [5e4, '+5만'], [1e5, '+10만'], [5e5, '+50만'], ['000', '000'], [0, '지우기']].map(([v, n]) => `<button type="button" data-act="amt" data-id="${v}">${n}</button>`).join('')}</div><p class="sub" id="pv" role="status" style="margin-top:.4rem;min-height:1.5em"></p>
      ${radios('cat', '분류', same(CATS), e?.cat ?? '식비')}
      ${field('title', '내용 (선택)', e?.title, 'maxlength="80" autocomplete="off" placeholder="예: 점심, 택시"')}
      <details><summary>${date === today() ? '오늘' : label(date)} · ${PAYS[pay] ?? '결제 방법 안 적음'}${by ? ' · ' + esc(by) : ''} <span class="sub">바꾸기</span></summary>
      <div class="two">${field('date', '날짜', date, 'type="date" required')}${select('pay', '어떻게 냈나요?', [...(pay ? [] : [['', '적지 않음']]), ...Object.entries(PAYS)], pay)}</div>
      ${field('by', '낸 사람 (선택)', by, 'maxlength="20" list="payers" autocomplete="off"')}<datalist id="payers">${names.map((n) => `<option value="${esc(n)}"></option>`).join('')}</datalist></details>`, old && ['delExpense', old.id]);
    sheet.querySelector('[name=amount]').dispatchEvent(new Event('input', { bubbles: true }));
  },
  purse(id) { purse = id; render(); document.querySelector(`[data-act=purse][data-id=${id}]`)?.focus({ preventScroll: true }); },
  expCat(id) { expCat = id; render(); document.querySelector(`[data-act=expCat][data-id="${id}"]`)?.focus({ preventScroll: true }); },
  amt(v) {
    const box = sheet.querySelector('[name=amount]'), n = number(box.value) || 0, next = v === '0' ? 0 : v === '000' ? n * 1000 : n + Number(v);
    if (next < 1e12) box.value = next ? next.toLocaleString('ko-KR') : '';
    box.dispatchEvent(new Event('input', { bubbles: true }));
  },
  cash(id) {
    const c = S.cash.find((x) => x.id === id);
    form('cash', id, c ? '환전 수정' : '환전·인출 적기', `${field('vnd', '받은 베트남 동', c?.vnd?.toLocaleString('ko-KR'), 'inputmode="numeric" required autocomplete="off" placeholder="예: 5,000,000"')}${field('krw', '낸 원화 (선택)', c?.krw ? c.krw.toLocaleString('ko-KR') : '', 'inputmode="numeric" autocomplete="off" placeholder="예: 270,000"')}${field('date', '날짜', c?.date ?? today(), 'type="date" required')}${field('note', '메모 (선택)', c?.note, 'maxlength="60" autocomplete="off" placeholder="예: 공항 환전소, 현금인출기"')}`, c && ['delCash', c.id]);
  },
  delCash(id) { if (!confirm('이 환전 기록을 삭제할까요?')) return; S.cash = S.cash.filter((c) => c.id !== id); save(); close(); render(); },
  useRate(id) { S.rate = Number(id); save(); render(); toast(`100동 = ${id}원으로 계산합니다`); },
  delExpense(id) { if (!confirm('이 지출을 삭제할까요?')) return; S.expenses = S.expenses.filter((e) => e.id !== id); save(); close(); render(); },
  rate: () => form('rate', '', '환율, 인원, 예산', `${field('rate', '100동은 몇 원인가요?', S.rate, 'inputmode="decimal" required')}<p style="margin-top:.5rem"><button type="button" data-act="marketRate">오늘 환율 가져오기</button></p>${field('budget', '전체 예산 (원, 선택)', S.budget || '', 'inputmode="numeric" placeholder="예: 5,000,000"')}${field('people', '여행 인원', S.people, 'type="number" min="1" max="30" required')}`),
  async getAll(_, el) {
    if (!navigator.onLine) return toast('인터넷에 연결한 뒤 다시 눌러 주세요.');
    if (!('caches' in window) || !('serviceWorker' in navigator)) return toast('이 브라우저에서는 저장할 수 없습니다. 크롬이나 Safari로 열어 주세요.');
    const name = el.textContent;
    el.disabled = true;
    try {
      const reg = await navigator.serviceWorker.register('sw.js'); reg.update().catch(() => {});
      const bad = await fetchPhotos((n, all) => { el.textContent = `사진 받는 중 ${n}/${all}`; });
      freshWeather();
      toast(bad ? `사진 ${bad}장을 받지 못했습니다. 다시 눌러 주세요.` : '모두 받았습니다');
    } catch { toast('받지 못했습니다. 인터넷과 휴대폰의 남은 공간을 확인해 주세요.'); }
    el.disabled = false; el.textContent = name; showOffline();
  },
  async getFile(id, el) {
    const [, , name, make] = FILES[id], mark = el.lastElementChild;
    if (id === 'csv' && !S.expenses.length) return toast('아직 적은 지출이 없습니다');
    el.disabled = true; mark.textContent = '만드는 중';
    try { if (await saveFile(await make(), name) === 'saved') toast('다운로드 폴더에 저장했습니다'); } catch { toast('파일을 만들지 못했습니다. 다시 눌러 주세요.'); }
    el.disabled = false; mark.textContent = '받기';
  },
  lostCard: () => open(`<form data-form="lostCard"><h2 id="sheet-title">길을 잃었을 때 카드</h2>${S.kin.length ? `<p>전화번호: ${esc(S.kin.slice(0, 3).map((k) => k.name).join(', '))}</p>` : '<p class="note warn"><a href="#sos">비상 연락처</a>에 가족 번호를 먼저 넣으세요. 지금 만들면 가족 번호 없이 나옵니다.</p>'}${stays().some((b) => stayPlace(b).vi || b.addr) ? '' : '<p class="note" style="margin-top:.6rem">숙소를 정하면 숙소 이름과 주소도 들어갑니다.</p>'}
    ${field('name', '이름 (여권 영문)', '', 'required maxlength="40" autocomplete="off" placeholder="예: KIM YEONGHUI"')}${field('ill', '병이나 먹는 약 (선택, 영어로)', '', 'maxlength="80" autocomplete="off" placeholder="예: High blood pressure"')}<p class="sub" style="margin-top:.5rem">적은 내용은 카드에만 들어가고 앱에 저장되지 않습니다.</p>
    <div class="row"><button class="btn main grow" type="submit">카드 받기</button><button class="grow" type="button" data-act="close">취소</button></div></form>`),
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
  async shareStart(_, el) {
    if (!navigator.onLine) return toast('인터넷에 연결한 뒤 다시 눌러 주세요.');
    el.disabled = true; if (!S.boss) { claim(); save(); } await share.start(); render(true); toast('공유를 시작했습니다. 가족에게 링크를 보내세요.');
  },
  invite: () => sendLink(`#join=${share.secret()}`, '베트남 가족여행 일정입니다. 열어서 참여하기를 눌러 주세요.', '가족 링크'),
  async myLink(_, el) {
    if (!navigator.onLine) return toast('인터넷에 연결한 뒤 다시 눌러 주세요.');
    if (!my.secret()) { el.disabled = true; await my.start(); render(); }
    // 가족 공유 중이면 새 기기가 한 번에 둘 다 연결되게 한다
    await sendLink(`#my=${my.secret()}${share.secret() ? '.' + share.secret() : ''}`, '내 기기 연결용 링크입니다. 나만 여세요.', '내 기기 링크');
  },
  myStop() { if (!confirm('이 기기를 내 기기 연결에서 뺄까요? 다시 연결하려면 링크가 필요합니다.')) return; my.leave(); render(true); toast('연결을 끊었습니다'); },
  shareStop() { if (!confirm('이 휴대폰에서 공유를 끊을까요? 다시 참여하려면 가족 링크가 필요합니다.')) return; share.leave(); render(true); toast('공유를 끊었습니다'); },
  async joinNow(id, el) {
    const [fam, me] = id.split('.'), name = el.textContent;
    el.disabled = true; el.textContent = '받는 중입니다';
    try {
      if ((!fam || await share.join(fam)) && (!me || await my.join(me, true))) { close(); location.hash = 'today'; render(true); return toast(me ? '내 기기를 연결했습니다' : '참여했습니다. 이제 함께 봅니다.'); }
      toast('아직 올라온 내용이 없습니다. 링크를 보낸 기기에서 앱을 열어 주세요.');
    } catch { toast('연결하지 못했습니다. 인터넷을 확인하고 다시 눌러 주세요.'); }
    el.disabled = false; el.textContent = name;
  },
  reset() { if (!confirm(`고친 일정, 예약, 경비와 준비물 체크를 모두 지울까요? 되돌릴 수 없습니다.${share.secret() ? '\n\n공유 중이라 가족 휴대폰에서도 일정, 예약, ' + (S.boss && !chief() ? '경비가 지워집니다. 총무의 준비물 체크는 남습니다.' : '경비, 총무의 준비물 체크가 지워집니다.') : ''}${my.secret() ? '\n\n연결한 내 다른 기기의 준비물 체크도 지워집니다.' : ''}`)) return; S = { ...fresh(), ...Object.fromEntries(['boss', 'bossKey', 'size', 'kin', 'adds', 'myAdds', ...(S.boss && !chief() ? ['checks'] : [])].map((k) => [k, S[k]])) }; save(); render(); toast('처음 상태로 되돌렸습니다'); },
};

// 저장할 내용을 S에 반영한다. 문제가 있으면 안내 문구를 돌려준다.
const parseLL = (s) => { if (!s?.trim()) return null; const v = s.replace(/[()]/g, '').split(',').map(Number); return isLL(v) && Math.abs(v[0]) <= 90 && Math.abs(v[1]) <= 180 ? v : undefined; };
const BAD_LL = '좌표는 16.0683, 108.2249 같은 모양으로 넣어주세요.';
const forms = {
  addCheck(f) {
    const text = f.text.trim(), lead = who === 'lead';
    if (!text) return '내용을 적어 주세요.';
    S[lead ? 'adds' : 'myAdds'].push({ id: (lead ? 'add-' : 'my-') + uid(), text });
  },
  kin(f, id) {
    const tel = f.tel.trim();
    if (!/^[+\d][\d\s()-]{2,}$/.test(tel)) return '전화번호를 숫자로 적어 주세요.';
    const k = S.kin.find((x) => x.id === id) ?? { id: uid() };
    Object.assign(k, { name: f.name.trim(), tel, note: f.note.trim() });
    if (!S.kin.includes(k)) S.kin.push(k);
  },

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
    // 고치던 안에 그대로 넣는다. 새로 추가할 때는 보고 있던 안, 다른 날이면 가기로 정한 안
    (old ? (isB(old) && dayB(f.date)) || dayA(f.date) : f.date === selected ? shown() : chosen(f.date)).items.push(next);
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
    Object.assign(e, { amount, cur: f.cur, cat: f.cat, date: f.date, title: f.title.trim(), by: f.by.trim() });
    if (f.pay) e.pay = f.pay;
    if (id?.startsWith('new:')) e.ref = id.slice(4);
    if (!S.expenses.includes(e)) S.expenses.push(e);
  },
  cash(f, id) {
    const vnd = number(f.vnd), krw = f.krw.trim() ? number(f.krw) : 0;
    if (!(vnd > 0 && Number.isFinite(vnd) && krw >= 0 && Number.isFinite(krw))) return '금액을 숫자로 입력하세요.';
    const c = S.cash.find((x) => x.id === id) ?? { id: uid() };
    Object.assign(c, { vnd, krw, date: f.date, note: f.note.trim() });
    if (!S.cash.includes(c)) S.cash.push(c);
  },
  rate(f) {
    const r = number(f.rate), p = Math.floor(Number(f.people));
    if (!(r > 0 && Number.isFinite(r) && p >= 1)) return '0보다 큰 숫자를 입력하세요.';
    const b = f.budget.trim() ? number(f.budget) : 0;
    if (!(b >= 0 && Number.isFinite(b))) return '예산을 숫자로 입력하세요.';
    S.rate = r; S.people = p; S.budget = b;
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
    if (confirm(`지금 휴대폰에 있는 내용을 이 파일 내용으로 바꿀까요?${share.secret() ? '\n\n공유 중이라 가족 휴대폰의 내용도 바뀝니다.' : ''}`)) {
      const next = party({ ...s, size: S.size });
      // 가족이 보낸 파일이면 내 준비물은 그대로 두고, 내 백업을 되살릴 때만 바꾼다
      if (!Object.values(next.mine).some(Boolean) || !confirm('내 준비물 체크도 파일에 있는 것으로 바꿀까요?\n\n내가 저장한 파일이면 확인, 가족이 보낸 파일이면 취소를 누르세요.')) Object.assign(next, { mine: S.mine, skip: S.skip, myAdds: S.myAdds, bossKey: S.bossKey });
      if (S.boss && !chief()) Object.assign(next, { checks: S.checks, adds: S.adds });
      if (S.boss) next.boss = S.boss;
      if (chief()) next.bossKey = S.bossKey;
      S = next;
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
  if (e.target.id === 'findPack') { packQ = e.target.value.trim(); $('#packs').innerHTML = packs(); }
  if (e.target.id === 'findTalk') { talkQ = e.target.value.trim(); $('#talkHits').innerHTML = talkHits(); }
  if (e.target.id === 'find') { F.q = e.target.value.trim(); $('#hits').innerHTML = hits(); drawPlaces(); }
  if (e.target.id === 'findExp') { expQ = e.target.value.trim(); $('#exps').innerHTML = spentHits(); }
  if (e.target.id === 'cv') { const n = number(e.target.value); $('#ck').value = n > 0 ? Math.round(n * S.rate / 100).toLocaleString('ko-KR') : ''; }
  if (e.target.id === 'ck') { const n = number(e.target.value); $('#cv').value = n > 0 ? Math.round(n / S.rate * 100).toLocaleString('ko-KR') : ''; }
  const f = e.target.closest('[data-form=expense]');
  if (f) { const n = number(f.amount.value); $('#pv').textContent = n > 0 && f.cur.value === 'VND' ? `${dong(n)}, 약 ${won(n * S.rate / 100)}` : ''; }
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target, { form: kind, id } = f.dataset;
  if (kind === 'lostCard') {
    const ink = '#14211f', soft = '#566663', hotels = stays().map((b) => [b, stayPlace(b)]).filter(([, p]) => p.vi || p.addr);
    card([[46, 700, ink, f.name.value.trim(), 4], [30, 400, soft, 'Người Hàn Quốc · 한국인', 26], [40, 400, ink, 'Tôi bị lạc và không nói được tiếng Việt. Xin gọi điện cho gia đình tôi.', 4], [28, 400, soft, '길을 잃었고 베트남어를 못합니다. 가족에게 전화해 주세요.', 20],
      ...S.kin.slice(0, 3).map((k) => [50, 700, '#b3261e', `${k.name}  ${k.tel}`, 10]),
      ...(hotels.length ? [[34, 700, ink, '\nKhách sạn của tôi (숙소)', 6], ...hotels.flatMap(([b, p]) => [[34, 400, ink, p.vi || p.ko, 2], [28, 400, soft, [p.addr, b.phone].filter(Boolean).join(' · '), 12]])] : []),
      ...(f.ill.value.trim() ? [[34, 700, ink, '\nBệnh / Thuốc (병, 먹는 약)', 6], [34, 400, ink, f.ill.value.trim(), 10]] : []),
      [34, 700, ink, '\nCấp cứu 115 · Công an 113', 6], [28, 400, soft, '영사안전콜센터 +82-2-3210-0404 (24시간)', 0]])
      .then((b) => saveFile(b, `비상카드-${f.name.value.trim().replace(/[^\p{L}\d]+/gu, '-')}.jpg`)).then((r) => { if (r === 'cancel') return; close(); toast(r === 'saved' ? '다운로드 폴더에 저장했습니다' : '카드를 만들었습니다'); }).catch(() => toast('카드를 만들지 못했습니다. 다시 눌러 주세요.'));
    return;
  }
  if (kind === 'joinLink') { const link = readLink(f.link.value); if (link) askJoin(link); else toast('링크를 다시 확인해 주세요.'); return; }
  const err = forms[kind](Object.fromEntries(new FormData(f)), id);
  if (err) {
    f.querySelector('.err')?.remove();
    f.lastElementChild.insertAdjacentHTML('beforebegin', `<p class="note warn err" role="alert" style="margin-top:.8rem">${err}</p>`);
    return;
  }
  const ok = save(); close(); render(); if (ok) toast('저장했습니다');
});
// 가족 링크로 들어오면 참여할지 먼저 묻는다. 주소창에는 열쇠를 남기지 않는다
const readLink = (text) => {
  const m = text.match(/#my=([\w-]{32})(?:\.([\w-]{32}))?(?![\w-])/), f = text.match(/#join=([\w-]{32})(?![\w-])/);
  return m ? { me: m[1], fam: m[2] ?? '' } : f ? { me: '', fam: f[1] } : null;
};
function askJoin({ me, fam }) {
  if (fam === share.secret()) fam = '';
  if (me === my.secret()) me = '';
  if (!me && !fam) return toast('이미 연결되어 있습니다');
  const warn = '이 기기에 따로 적어 둔 일정, 예약, 경비가 있다면 가족 것으로 바뀝니다.';
  open(me ? `<h2 id="sheet-title">내 기기로 연결할까요?</h2><p>‘내가 챙길 것’ 체크가 내 다른 기기와 똑같이 맞춰집니다. 두 기기의 체크는 합쳐집니다.</p><p class="note warn" style="margin-top:.8rem">본인 기기에서만 누르세요.${fam ? ` 가족 공유도 함께 연결됩니다. ${warn}` : ''}</p>${joinRow(fam, me, '내 기기로 연결')}`
    : `<h2 id="sheet-title">가족 여행에 참여할까요?</h2><p>일정, 예약, 총무 준비물, 경비를 가족과 함께 보고 고칩니다.</p><p class="note warn" style="margin-top:.8rem">${warn} ‘내가 챙길 것’ 체크는 그대로입니다.</p>${joinRow(fam, '', '참여하기')}`);
}
const joinRow = (fam, me, name) => `<div class="row"><button class="btn main grow" data-act="joinNow" data-id="${fam}.${me}">${name}</button><button class="grow" data-act="close">나중에</button></div>`;
async function sendLink(hash, text, title) {
  const url = location.origin + location.pathname + hash;
  try { if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text, url }); await navigator.clipboard.writeText(url); toast('링크를 복사했습니다. 카카오톡 등에 붙여넣으세요.'); }
  catch (e) { if (e.name !== 'AbortError') open(`<h2 id="sheet-title">아래 링크를 길게 눌러 복사하세요</h2><label class="f">${title}<textarea rows="4" readonly>${esc(url)}</textarea></label><div class="row"><button class="grow" data-act="close">닫기</button></div>`); }
}
function invited() {
  const link = readLink(location.hash);
  if (!link) return;
  history.replaceState(null, '', '#today'); render(true); askJoin(link);
}
addEventListener('hashchange', () => { packQ = ''; if (sheet.open) close(); if (readLink(location.hash)) return invited(); render(true); });
// 다른 휴대폰에서 바뀐 것을 반영한다
function refresh() {
  const a = document.activeElement;
  if (a?.closest('#view') && a.matches('input:not([type=checkbox]), textarea, select')) return setTimeout(refresh, 1500); // 입력 중이면 기다린다
  const { act, id } = a?.closest('#view') ? a.dataset : {};
  render();
  if (act) document.querySelector(`#view [data-act="${act}"]${id == null ? '' : `[data-id="${CSS.escape(id)}"]`}`)?.focus({ preventScroll: true });
}
const hooks = (ch, el) => ({
  get: () => S,
  apply(list, quiet) {
    const all = clone(S);
    for (const [n, v] of list) ch.patch(all, n, v);
    if (valid(all)) S = party(all);
    else for (const [n, v] of list) { const one = clone(S); try { ch.patch(one, n, v); if (valid(one)) S = one; } catch { /* 잘못된 기록은 건너뛴다 */ } }
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 저장소를 쓸 수 없음 */ }
    if (quiet) return;
    refresh();
    if (list.some(([n]) => /^(item|day)\//.test(n))) toast('가족이 일정을 고쳤습니다'); else if (list.some(([n]) => n.startsWith('book/'))) toast('가족이 예약을 고쳤습니다');
  },
  onStatus(s) { const box = $(el); if (box && box.innerHTML !== SYNC[s]) box.innerHTML = SYNC[s]; },
});
share.init(hooks(share, '#sync'));
my.init(hooks(my, '#mysync'));
// 같은 브라우저의 다른 탭에서 고친 것을 따라간다
addEventListener('storage', (e) => {
  if (e.key !== KEY || !e.newValue) return;
  try { const s = JSON.parse(e.newValue); if (!valid(s)) return; S = party(s); } catch { return; }
  refresh(); share.touch(); my.touch();
});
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
invited();
if ('serviceWorker' in navigator) {
  // 새 버전이 올라오면 한 번만 새로 고친다
  if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { if (!sheet.open) location.reload(); }, { once: true });
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { if (current() === 'more') offlineStatus(); }).catch(() => {});
}
navigator.storage?.persist?.().catch(() => {});
// 예보가 나오는 때(출발 16일 전)부터만 날씨를 받는다
const freshWeather = () => { if (!document.hidden && today() >= '2027-01-06' && today() <= DAYS.at(-1).date) loadWeather(() => { if (!sheet.open && ['today', 'plan'].includes(current())) refresh(); }); };
freshWeather();
addEventListener('online', freshWeather);
document.addEventListener('visibilitychange', freshWeather);
