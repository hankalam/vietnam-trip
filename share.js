// 실시간 공유. 가족과 함께 보는 것(family)과 내 기기끼리만 보는 것(mine)은 열쇠가 다르다.
// 일정 하나, 체크 하나를 각각 암호화해 Firebase에 두고 바뀐 것만 주고받는다.
// 열쇠는 가족 링크의 # 뒤에만 있어 서버로 전송되지 않는다. 서버에는 암호문만 남는다.
const DB = 'https://family-trip-2a1bf-default-rtdb.asia-southeast1.firebasedatabase.app';
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (u) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');
export const validKey = (k) => /^[A-Za-z0-9_-]{32}$/.test(k ?? '');
const newKey = () => b64(crypto.getRandomValues(new Uint8Array(24)));

async function keys(secret, room) {
  const base = await crypto.subtle.importKey('raw', un64(secret), 'HKDF', false, ['deriveBits', 'deriveKey']);
  const opt = (info) => ({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: enc.encode(info) });
  return {
    url: `${DB}/trips/${hex(await crypto.subtle.deriveBits(opt(room), base, 128))}/r.json`,
    aes: await crypto.subtle.deriveKey(opt('data'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']),
    mac: await crypto.subtle.deriveKey(opt('name'), base, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign']),
    ids: new Map(),
  };
}
async function idOf(k, name) {
  if (!k.ids.has(name)) k.ids.set(name, hex(await crypto.subtle.sign('HMAC', k.mac, enc.encode(name))).slice(0, 24));
  return k.ids.get(name);
}
async function seal(k, name, json) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k.aes, enc.encode(JSON.stringify([name, json])));
  return `${b64(iv)}.${b64(new Uint8Array(body))}`;
}
async function unseal(k, text) {
  const [iv, body] = text.split('.').map(un64);
  return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k.aes, body)));
}

// ---------- 앱 내용 ↔ 낱개 기록 ----------
const stable = (v) => JSON.stringify(v, (_, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((n) => [n, x[n]])) : x);
function splitFamily(S) {
  const out = new Map(), put = (n, v) => out.set(n, stable(v));
  for (const { items, date, ...d } of S.days) {
    put('day/' + date, d);
    for (const it of items) put('item/' + it.id, { on: date, it });
  }
  for (const b of S.bookings) put('book/' + b.id, b);
  for (const e of S.expenses) put('exp/' + e.id, e);
  for (const kind of ['checks', 'done']) for (const [id, v] of Object.entries(S[kind])) if (v) put(`${kind}/${id}`, true);
  put('set/rate', S.rate); put('set/people', S.people);
  return out;
}
function patchFamily(S, name, json) {
  const i = name.indexOf('/'), kind = name.slice(0, i), id = name.slice(i + 1), v = json == null ? null : JSON.parse(json);
  const list = (arr, x) => { const at = arr.findIndex((y) => y.id === id); if (!x) { if (at >= 0) arr.splice(at, 1); } else if (at >= 0) arr[at] = x; else arr.push(x); };
  if (kind === 'day' && v) { const d = S.days.find((x) => x.date === id); if (d) { const { items, date } = d; for (const n of Object.keys(d)) delete d[n]; Object.assign(d, v, { date, items }); } }
  if (kind === 'item') for (const d of S.days) list(d.items, v && d.date === v.on ? v.it : null);
  if (kind === 'book') list(S.bookings, v);
  if (kind === 'exp') list(S.expenses, v);
  if (kind === 'checks' || kind === 'done') { if (v) S[kind][id] = true; else delete S[kind][id]; }
  if (kind === 'set' && v != null && ['rate', 'people'].includes(id)) S[id] = v;
}

// 내가 챙길 것과 '공통 항목도 체크하기' 설정. me는 체크가 하나도 없어도 연결을 알아보게 하는 표시다
const splitMine = (S) => new Map([['me', 'true'], ...(S.lead ? [['lead', 'true']] : []), ...Object.keys(S.mine).filter((id) => S.mine[id]).map((id) => ['mine/' + id, 'true'])]);
function patchMine(S, name, json) {
  if (name === 'lead') S.lead = json != null;
  if (name.startsWith('mine/')) { if (json != null) S.mine[name.slice(5)] = true; else delete S.mine[name.slice(5)]; }
}

// 나중에 생긴 기록. 예전 버전 앱이 모르는 기록을 지우지 못하게 방을 따로 쓴다
const splitPlus = (S) => new Map([...S.kin.map((x) => ['kin/' + x.id, stable(x)]), ...S.adds.map((x) => ['add/' + x.id, stable(x)]), ...(S.budget ? [['budget', stable(S.budget)]] : [])]);
const splitMyPlus = (S) => new Map(S.myAdds.map((x) => ['myadd/' + x.id, stable(x)]));
function patchPlus(S, name, json) {
  const i = name.indexOf('/'), list = { kin: 'kin', add: 'adds', myadd: 'myAdds' }[name.slice(0, i)], v = json == null ? null : JSON.parse(json);
  if (name === 'budget') S.budget = v ?? 0;
  if (!list) return;
  const id = name.slice(i + 1), at = S[list].findIndex((x) => x.id === id);
  if (!v) { if (at >= 0) S[list].splice(at, 1); } else if (at >= 0) S[list][at] = v; else S[list].push(v);
}

// ---------- 주고받기 ----------
// kinds: 이 버전이 아는 기록 종류. 모르는 것은 건드리지 않는다
function channel(STORE, split, patch, room, kinds) {
// base: 서버와 마지막으로 맞춘 내용 { 기록 번호: [이름, 내용] }. 지금 내용과 다르면 아직 보내지 않은 것이다
let app, conf = null, k = null, es = null, ready = false, heard = 0, sending = false, timer = 0, chain = Promise.resolve(), run = 0;
const keep = () => { try { localStorage.setItem(STORE, JSON.stringify(conf)); } catch { /* 저장소를 쓸 수 없음 */ } };
const secret = () => conf?.key ?? null;
function status() {
  if (!conf) return 'off';
  if (!navigator.onLine) return 'offline';
  return ready ? (changed().length || sending ? 'sending' : 'on') : 'connecting';
}
function changed() {
  const mine = split(app.get()), old = new Map(Object.values(conf.base));
  return [...new Set([...mine.keys(), ...old.keys()])].filter((n) => mine.get(n) !== old.get(n)).map((n) => [n, mine.get(n) ?? null]);
}
const tell = () => app.onStatus(status());

async function receive(entries, whole) {
  // 먼저 모두 풀어 두고, 비교와 반영은 끊김 없이 한 번에 한다. 그 사이 내가 고친 것을 덮지 않기 위해서다
  const me = conf, got = [];
  for (const [id, rec] of entries) {
    try { got.push([id, rec?.v ? await unseal(k, rec.v) : null]); } catch { got.push([id]); } // 열쇠가 다른 기록은 무시
  }
  if (me !== conf) return;
  const mine = split(app.get()), take = [], seen = new Set();
  for (const [id, rec] of got) {
    seen.add(id);
    const old = conf.base[id], name = rec?.[0] ?? old?.[0], json = rec?.[1] ?? null;
    if (rec === undefined || !name || !kinds.includes(name.split('/')[0])) continue;
    const now = mine.get(name) ?? null;
    if (now === (old?.[1] ?? null) && now !== json) take.push([name, json]); // 아직 못 보낸 내 변경은 지킨다
    if (json == null) delete conf.base[id]; else conf.base[id] = [name, json];
  }
  // 내가 끊겨 있는 동안 다른 사람이 지운 것
  if (whole) for (const [id, [name, json]] of Object.entries(conf.base)) if (!seen.has(id)) { if (mine.get(name) === json) take.push([name, null]); delete conf.base[id]; }
  if (take.length) app.apply(take);
  keep();
}
function onEvent(e, mark) {
  heard = Date.now();
  const { path, data } = JSON.parse(e.data);
  chain = chain.then(async () => {
    if (mark !== run || !conf) return;
    const parts = path.split('/').filter(Boolean);
    if (!parts.length && e.type === 'put') {
      if (!data) conf.base = {}; // 서버가 비었으면 지우지 않고 내 것을 다시 올린다
      else await receive(Object.entries(data), true);
      ready = true;
    } else if (!parts.length) await receive(Object.entries(data ?? {}), false);
    else if (parts.length === 1) await receive([[parts[0], data]], false);
    tell(); later(0);
  }).catch(() => {});
}
function connect() {
  es?.close(); ready = false; heard = Date.now();
  if (!conf || !k) return;
  const mark = ++run;
  es = new EventSource(k.url);
  for (const t of ['put', 'patch']) es.addEventListener(t, (e) => onEvent(e, mark));
  es.addEventListener('keep-alive', () => { heard = Date.now(); });
  es.onerror = () => { if (mark === run) { ready = false; tell(); } };
  tell();
}
async function flush() {
  if (!conf || !ready || sending || !navigator.onLine) return;
  const list = changed();
  if (!list.length) return;
  sending = true; tell();
  const me = conf;
  try {
    const body = {}, done = [];
    for (const [name, json] of list) {
      const id = await idOf(k, name);
      body[id] = json == null ? null : { v: await seal(k, name, json) };
      done.push([id, name, json, conf.base[id]?.[1]]);
    }
    const res = await fetch(k.url + '?print=silent', { method: 'PATCH', body: JSON.stringify(body) });
    if (!res.ok) throw new Error(res.status);
    if (me === conf) {
      for (const [id, name, json, was] of done) if (conf.base[id]?.[1] === was) { if (json == null) delete conf.base[id]; else conf.base[id] = [name, json]; }
      keep();
    }
    sending = false; later(50);
  } catch { sending = false; later(8000); }
  tell();
}
function later(ms = 300) { clearTimeout(timer); timer = setTimeout(flush, ms); }
const touch = () => { if (conf) { tell(); later(); } };

async function start(key = newKey()) { conf = { key, base: {} }; k = await keys(key, room); keep(); connect(); }
// 올라와 있는 것을 받아 이 기기의 내용을 바꾼다. 아직 올라온 것이 없으면 false
// merge면 이 기기에만 있던 것을 지우지 않고 합친다
async function join(key, merge = false) {
  const nk = await keys(key, room), res = await fetch(nk.url);
  if (!res.ok) throw new Error(res.status);
  const data = await res.json();
  if (!data) return false;
  const base = {};
  for (const [id, rec] of Object.entries(data)) { try { base[id] = await unseal(nk, rec.v); } catch { /* 읽을 수 없는 기록 */ } }
  if (!Object.keys(base).length) return false;
  const theirs = new Map(Object.values(base)), mine = split(app.get());
  conf = null; // 바꾸는 동안 예전 공유로 보내지 않는다
  app.apply([...[...mine.keys()].filter((n) => !merge && !theirs.has(n)).map((n) => [n, null]), ...theirs], true);
  conf = { key, base }; k = nk; keep(); connect();
  return true;
}
function leave() { conf = null; k = null; run++; es?.close(); es = null; ready = false; clearTimeout(timer); try { localStorage.removeItem(STORE); } catch { /* 없음 */ } tell(); }

async function init(hooks) {
  app = hooks;
  try { const c = JSON.parse(localStorage.getItem(STORE)); if (validKey(c?.key) && c.base) conf = c; } catch { /* 공유하지 않음 */ }
  addEventListener('online', () => connect());
  addEventListener('offline', tell);
  // 화면을 껐다 켜면 연결이 끊겨 있을 수 있다
  document.addEventListener('visibilitychange', () => { if (!document.hidden && conf && (Date.now() - heard > 40000 || es?.readyState === 2)) connect(); });
  setInterval(() => { if (!document.hidden && conf && navigator.onLine && (Date.now() - heard > 75000 || es?.readyState === 2)) connect(); }, 10000);
  if (conf) { k = await keys(conf.key, room); connect(); }
}
return { secret, status, touch, start, join, leave, init, patch };
}
// 같은 열쇠를 쓰는 두 방을 하나처럼 다룬다
function pair(a, b) {
  const both = {
    secret: a.secret,
    status: () => a.status() === 'on' ? b.status() : a.status(),
    touch() { a.touch(); b.touch(); },
    async start() { await a.start(); await b.start(a.secret()); },
    async join(key, merge) { if (!await a.join(key, merge)) return false; if (!await b.join(key, merge)) await b.start(key); return true; },
    leave() { a.leave(); b.leave(); },
    patch(S, n, v) { a.patch(S, n, v); b.patch(S, n, v); },
    async init(hooks) {
      const h = { ...hooks, onStatus: () => hooks.onStatus(both.status()) };
      await Promise.all([a.init(h), b.init(h)]);
      if (a.secret() && b.secret() !== a.secret()) await b.start(a.secret()); // 예전 버전에서 이미 연결한 기기
    },
  };
  return both;
}
export const family = pair(
  channel('vietnam-trip-share', splitFamily, patchFamily, 'room', ['day', 'item', 'book', 'exp', 'checks', 'done', 'set']),
  channel('vietnam-trip-share2', splitPlus, patchPlus, 'room2', ['kin', 'add', 'budget']));
export const mine = pair(
  channel('vietnam-trip-mine', splitMine, patchMine, 'room', ['me', 'lead', 'mine']),
  channel('vietnam-trip-mine2', splitMyPlus, patchPlus, 'room2', ['myadd']));
