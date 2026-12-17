// 내려받기: 일정표 같은 내용을 PDF, 사진, 달력, 연락처 파일로 만들고, 오프라인용 사진을 미리 받는다.
// PDF는 화면에 그린 쪽을 사진으로 넣는다. 글꼴 파일 없이 한글과 베트남어가 어느 휴대폰에서나 똑같이 보인다.
import { IMAGES } from './photos.js';

// ---------- PDF ----------
const W = 1240, H = 1754, EDGE = 90, SANS = 'system-ui, -apple-system, "Noto Sans KR", "Malgun Gothic", sans-serif';
const LOOK = { h1: [50, 700, '#0b4f47', 20], h2: [35, 700, '#0b4f47', 12], h3: [28, 700, '#14211f', 6], p: [26, 400, '#14211f', 6], sub: [22, 400, '#566663', 4], warn: [26, 700, '#a3301c', 6] };
export const textOf = (html) => new DOMParser().parseFromString(String(html ?? ''), 'text/html').body.textContent;

function wrap(g, text, width) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(/(?<=\s)/)) {
      if (g.measureText(line + word.trimEnd()).width <= width) { line += word; continue; }
      if (line.trim()) { out.push(line.trimEnd()); line = ''; }
      for (const ch of word) { if (line && g.measureText(line + ch).width > width) { out.push(line); line = ''; } line += ch; }
    }
    out.push(line.trimEnd());
  }
  return out;
}
// 한 덩어리: { lines: [[모양, 글]], left: 왼쪽 글, box: 체크 칸, on: 체크됨, rule: 윗줄, page: 새 쪽에서 시작, stick: 다음 덩어리와 붙임 }
function measure(g, b) {
  const x = EDGE + (b.left != null ? 120 : b.box ? 50 : 0), rows = [];
  let h = b.gap ?? 14;
  for (const [look, text] of b.lines) {
    if (!text) continue;
    const [size, weight, color, after] = LOOK[look];
    g.font = `${weight} ${size}px ${SANS}`;
    for (const line of wrap(g, text, W - EDGE - x)) { h += size * 1.42; rows.push([line, x, h - size * 0.35, g.font, color]); }
    h += after;
  }
  return { b, rows, h };
}
function paint(g, { b, rows }, y) {
  if (b.rule) { g.fillStyle = '#cfdad7'; g.fillRect(EDGE, y + 4, W - EDGE * 2, 2); }
  for (const [line, x, dy, font, color] of rows) { g.font = font; g.fillStyle = color; g.fillText(line, x, y + dy); }
  const [, , first] = rows[0] ?? [0, 0, 40];
  if (b.left != null) { g.font = `700 26px ${SANS}`; g.fillStyle = '#0b4f47'; g.fillText(b.left, EDGE, y + first); }
  if (b.box) {
    g.strokeStyle = '#14211f'; g.lineWidth = 2.5; g.strokeRect(EDGE, y + first - 23, 26, 26);
    if (b.on) { g.lineWidth = 4; g.beginPath(); g.moveTo(EDGE + 5, y + first - 10); g.lineTo(EDGE + 11, y + first - 3); g.lineTo(EDGE + 22, y + first - 18); g.stroke(); }
  }
}
const jpeg = (c, q = 0.85) => new Promise((ok, no) => c.toBlob((b) => b ? ok(b) : no(new Error('그림을 만들지 못함')), 'image/jpeg', q));
export async function pdf(title, blocks) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = W; c.height = H;
  const all = blocks.filter((b) => b.lines.some((l) => l[1])).map((b) => measure(g, b)), pages = [[]], bottom = H - 110;
  let y = EDGE;
  all.forEach((m, i) => {
    // 제목만 쪽 끝에 남지 않게 다음 덩어리와 함께 센다
    let need = m.h;
    for (let j = i; all[j]?.b.stick && all[j + 1]; j++) need += all[j + 1].h;
    if (pages.at(-1).length && (m.b.page || y + need > bottom)) { pages.push([]); y = EDGE; }
    pages.at(-1).push([m, y]); y += m.h;
  });
  const images = [];
  for (const [i, page] of pages.entries()) {
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    for (const [m, top] of page) paint(g, m, top);
    g.font = `400 20px ${SANS}`; g.fillStyle = '#566663'; g.fillText(title, EDGE, H - 55);
    const no = `${i + 1} / ${pages.length}`; g.fillText(no, W - EDGE - g.measureText(no).width, H - 55);
    images.push(await jpeg(c));
  }
  c.width = c.height = 0;
  const parts = [], at = [];
  let size = 0;
  const put = (x) => { parts.push(x); size += typeof x === 'string' ? x.length : x.size; };
  const obj = (n, ...body) => { at[n] = size; put(`${n} 0 obj\n`); body.forEach(put); put('\nendobj\n'); };
  put('%PDF-1.4\n');
  obj(1, '<</Type/Catalog/Pages 2 0 R>>');
  obj(2, `<</Type/Pages/Count ${images.length}/Kids[${images.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  const draw = 'q 595 0 0 842 0 0 cm /I Do Q';
  images.forEach((img, i) => {
    const n = 3 + i * 3;
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`);
    obj(n + 1, `<</Length ${draw.length}>>stream\n${draw}\nendstream`);
    obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${img.size}>>stream\n`, img, '\nendstream');
  });
  const start = size;
  put(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${at.length}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

// 길을 잃었을 때 보여 줄 카드(사진 한 장)
export async function card(rows) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), w = 1080, pad = 70;
  c.width = w; c.height = 10;
  const list = [];
  let y = 250;
  for (const [size, weight, color, text, gap = 12] of rows) {
    if (!text) continue;
    g.font = `${weight} ${size}px ${SANS}`;
    for (const line of wrap(g, text, w - pad * 2)) { y += size * 1.35; list.push([g.font, color, line, y - size * 0.3]); }
    y += gap;
  }
  c.height = y + 60;
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, c.height);
  g.fillStyle = '#b3261e'; g.fillRect(0, 0, w, 220);
  g.fillStyle = '#fff'; g.font = `700 76px ${SANS}`; g.fillText('XIN GIÚP TÔI', pad, 110); g.font = `700 42px ${SANS}`; g.fillText('도와주세요', pad, 178);
  for (const [font, color, line, top] of list) { g.font = font; g.fillStyle = color; g.fillText(line, pad, top); }
  return jpeg(c, 0.92);
}

// ---------- 글자 파일 ----------
const safe = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
// 달력·연락처 파일은 한 줄이 75바이트를 넘으면 나눠 적는다
const fold = (line) => { let out = '', n = 0; for (const ch of line) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += ch; n += b; } return out; };
const file = (lines, type) => new Blob([lines.map(fold).join('\r\n') + '\r\n'], { type });
const utc = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, '');
// list: [{ id, start: 시각(ms), min, title, place, note }]
export const ics = (list) => file(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//vietnam-trip//KO', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:베트남 가족여행',
  ...list.flatMap((e) => ['BEGIN:VEVENT', `UID:${safe(e.id)}@vietnam-trip`, `DTSTAMP:${utc(Date.now())}`, `DTSTART:${utc(e.start)}`, `DTEND:${utc(e.start + (e.min || 15) * 6e4)}`, `SUMMARY:${safe(e.title)}`, ...(e.place ? [`LOCATION:${safe(e.place)}`] : []), ...(e.note ? [`DESCRIPTION:${safe(e.note)}`] : []), 'END:VEVENT']), 'END:VCALENDAR'], 'text/calendar');
export const vcf = (list) => file(list.flatMap(([name, tel, note]) => ['BEGIN:VCARD', 'VERSION:3.0', `N:${safe(name)};;;;`, `FN:${safe(name)}`, `TEL;TYPE=VOICE:${tel}`, ...(note ? [`NOTE:${safe(note)}`] : []), 'END:VCARD']), 'text/vcard');
// 앞의 표시는 엑셀이 한글을 바로 읽게 한다. =로 시작하는 글이 수식으로 실행되지 않게 막는다
export const csv = (rows) => new Blob(['\ufeff' + rows.map((r) => r.map((v) => typeof v === 'number' ? v : `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`).join(',')).join('\r\n')], { type: 'text/csv' });
const xml = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export const kml = (groups) => new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>베트남 가족여행</name>${groups.map(([name, list]) => `<Folder><name>${xml(name)}</name>${list.map((p) => `<Placemark><name>${xml(p.name)}</name><description>${xml(p.note)}</description><Point><coordinates>${p.ll[1]},${p.ll[0]}</coordinates></Point></Placemark>`).join('')}</Folder>`).join('')}</Document></kml>`], { type: 'application/vnd.google-earth.kml+xml' });

// ---------- 저장하기 ----------
// 안드로이드와 PC는 다운로드 폴더로, 아이폰은 공유 창(파일에 저장, 이미지 저장)으로 보낸다
const apple = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export async function saveFile(blob, name) {
  const f = new File([blob], name, { type: blob.type });
  if (apple() && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancel'; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(f); a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
  return 'saved';
}

// ---------- 오프라인 준비 ----------
const PHOTO_CACHE = 'vietnam-trip-photos', photoUrls = () => Object.keys(IMAGES).map((n) => new URL(`img/${n}.webp`, location.href).href);
const missing = async (c) => { const have = new Set((await c.keys()).map((r) => r.url)); return photoUrls().filter((u) => !have.has(u)); };
export async function offlineState() {
  const all = photoUrls().length;
  if (!('caches' in window)) return { app: false, photos: 0, all };
  const app = Boolean(navigator.serviceWorker?.controller) && Boolean(await caches.match(new URL('app.js', location.href).href));
  return { app, photos: all - (await missing(await caches.open(PHOTO_CACHE))).length, all };
}
// 못 받은 사진만 받는다. 실패한 장수를 돌려준다
export async function fetchPhotos(progress) {
  const c = await caches.open(PHOTO_CACHE), left = await missing(c), all = photoUrls().length;
  let have = all - left.length, bad = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (left.length) { try { await c.add(left.pop()); have++; } catch { bad++; } progress(have, all); } }));
  return bad;
}
