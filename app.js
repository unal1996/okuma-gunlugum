'use strict';
(() => {
/* ============ Yardımcılar ============ */
const LS_OLD = 'okuma-gunlugum:v1';
const LS_PROFILES = 'okuma-gunlugum:profiles';
const PCOLORS = ['#4a6fc9', '#d0607a', '#3f9b6b', '#c9862f', '#8a5cc7', '#2f9bb3'];
// Profiller: her kişinin verisi ayrı anahtarda
let PR = (() => {
  try { const x = JSON.parse(localStorage.getItem(LS_PROFILES)); if (x && Array.isArray(x.list) && x.list.length) return x; } catch (e) {}
  const first = { id: 'p' + Date.now().toString(36), name: '', color: PCOLORS[0], pin: '' };
  try {
    const old = localStorage.getItem(LS_OLD);
    if (old) {
      localStorage.setItem('okuma-gunlugum:p:' + first.id, old);
      try { first.name = (JSON.parse(old).profile || {}).name || ''; } catch (e) {}
      const t = localStorage.getItem('okuma-gunlugum:timer');
      if (t) localStorage.setItem('okuma-gunlugum:timer:' + first.id, t);
    }
  } catch (e) {}
  const x = { list: [first], active: first.id };
  try { localStorage.setItem(LS_PROFILES, JSON.stringify(x)); localStorage.removeItem(LS_OLD); localStorage.removeItem('okuma-gunlugum:timer'); } catch (e) {}
  return x;
})();
if (!PR.list.some(p => p.id === PR.active)) PR.active = PR.list[0].id;
const saveProfiles = () => { try { localStorage.setItem(LS_PROFILES, JSON.stringify(PR)); } catch (e) {} };
const dataKey = id => 'okuma-gunlugum:p:' + id;
let LS = dataKey(PR.active);
let LS_TIMER = 'okuma-gunlugum:timer:' + PR.active;
const activeProfile = () => PR.list.find(p => p.id === PR.active) || PR.list[0];
const multi = () => PR.list.length > 1;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const todayKey = () => keyOf(new Date());
const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); };
const diffDays = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 864e5);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const num = v => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const isKey = k => /^\d{4}-\d{2}-\d{2}$/.test(k || '');
const MONTHS = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const DAYS = ['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'];
const hue = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const fmt = n => Number(n).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
const lower = s => String(s || '').toLocaleLowerCase('tr');

function fmtDate(k, withYear) {
  const t = todayKey();
  if (k === t) return 'Bugün';
  if (k === addDays(t, -1)) return 'Dün';
  const d = parseKey(k);
  const y = (withYear || d.getFullYear() !== new Date().getFullYear()) ? ' ' + d.getFullYear() : '';
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${y}`;
}
function fmtLong(k) {
  const d = parseKey(k);
  const dn = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'][d.getDay()];
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${dn}`;
}
function fmtMin(m) {
  m = Math.round(m || 0);
  if (!m) return '0 dk';
  const h = Math.floor(m / 60), r = m % 60;
  return h ? (r ? `${h} sa ${r} dk` : `${h} sa`) : `${r} dk`;
}
function fmtHours(h) {
  if (h < 1) return `${Math.max(5, Math.round(h * 60 / 5) * 5)} dk`;
  return `${fmt(Math.round(h * 2) / 2)} saat`;
}

/* ============ İkonlar ============ */
const P = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01"/>',
  book: '<path d="M2.5 5.5C4.5 4.5 7.5 4 12 6c4.5-2 7.5-1.5 9.5-.5V19c-2-1-5-1.5-9.5.5-4.5-2-7.5-1.5-9.5-.5z"/><path d="M12 6v13.5"/>',
  note: '<path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/><path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2h5"/>',
  pencil: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  flame: '<path d="M12 22c3.9 0 7-2.9 7-6.8 0-3.7-2.6-5.7-3.7-8.7-1.2 1.6-2.2 2.6-3.6 2.8.2-2.6-.6-5.1-2.6-7.3-.6 4.3-5.1 6.6-5.1 13.2C4 19.1 8.1 22 12 22z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  play: '<path d="M7 4.5v15l12.5-7.5z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 21h16"/>',
  upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 21h16"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  bookOpen: '<path d="M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
};
const icon = (n, s = 22, w = 1.8) => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

/* ============ Android (Capacitor) ============ */
const Cap = window.Capacitor;
const isNative = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
const plugins = {};
const AB = window.OkumaAndroid || null; // Android Studio sürümündeki köprü
const plug = n => plugins[n] || (plugins[n] = Cap && Cap.registerPlugin ? Cap.registerPlugin(n) : (Cap && Cap.Plugins && Cap.Plugins[n]));

const logoSVG = (size = 48) => `<svg class="i" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="22" fill="#4a6fc9"/><g transform="translate(0 2.5)"><g stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity=".35"><path d="M33 14h42v58"/></g><g stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity=".6"><path d="M30 17h42v60"/></g><rect x="25" y="20" width="44" height="62" rx="3" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M25 32h44" stroke="#ffffff" stroke-width="2.4" opacity=".7"/><path d="M40.5 51.5 47 46.5V69" stroke="#ffffff" stroke-width="4.6" stroke-linecap="square" stroke-linejoin="miter" fill="none"/><path d="M55 16h9v26l-4.5-4-4.5 4z" fill="#f0a35b"/></g></svg>`;

/* ============ Veri ============ */
function defaults() {
  return { v: 1, profile: { name: '', dailyGoal: 40, yearGoal: 12, theme: 'system', onboarded: false, lastBackup: null, notifAsked: false,
    notif: { daily: true, streak: true, inactivity: true, goal: true, want: true, summary: true, time: '21:00', inactivityDays: 3 } }, books: {}, entries: [], authors: {} };
}
function load() {
  try {
    const raw = localStorage.getItem(LS);
    if (raw) return normalize(JSON.parse(raw));
  } catch (e) { console.warn(e); }
  return defaults();
}
function normalize(d) {
  const df = defaults();
  const out = { v: 1, profile: { ...df.profile, ...(d && d.profile) }, books: {}, entries: [], authors: { ...((d && d.authors) || {}) } };
  out.profile.notif = { ...df.profile.notif, ...((d && d.profile && d.profile.notif) || {}) };
  for (const [id, b] of Object.entries((d && d.books) || {})) {
    if (b && b.title) out.books[id] = { ...b, id };
  }
  out.entries = ((d && d.entries) || []).filter(e => e && e.id && isKey(e.date) && e.bookId);
  return out;
}
let S = load();
let persistAsked = false;
let pushT;
function save() {
  try { localStorage.setItem(LS, JSON.stringify(S)); }
  catch (e) { toast('Kaydedilemedi: depolama dolu olabilir. Ayarlar’dan yedek alıp bazı kapak fotoğraflarını kaldır.'); }
  clearTimeout(pushT); pushT = setTimeout(() => { pushReminders(); checkBadges(); }, 600);
  if (!persistAsked && navigator.storage && navigator.storage.persist) {
    persistAsked = true;
    navigator.storage.persist().catch(() => {});
  }
}

const ui = {
  view: 'home',
  calMonth: (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })(),
  booksTab: 'reading',
  notesBook: 'all',
  sumType: 'month',
  sumAnchor: (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })(),
};

/* ============ Hesaplamalar ============ */
const booksArr = () => Object.values(S.books);
function entriesByDate() {
  const m = {};
  for (const e of S.entries) (m[e.date] || (m[e.date] = [])).push(e);
  for (const k in m) m[k].sort((a, b) => (a.at || 0) - (b.at || 0));
  return m;
}
const sumPages = es => es.reduce((a, e) => a + (e.pages || 0), 0);
const sumMin = es => es.reduce((a, e) => a + (e.minutes || 0), 0);
const countsAsRead = es => es && es.some(e => (e.pages || 0) > 0 || (e.minutes || 0) > 0);

function streak(map) {
  let k = todayKey();
  if (!countsAsRead(map[k])) k = addDays(k, -1);
  let n = 0;
  while (countsAsRead(map[k])) { n++; k = addDays(k, -1); }
  return n;
}
function syncBook(id) {
  const b = S.books[id];
  if (!b) return;
  const es = S.entries.filter(e => e.bookId === id);
  let m = b.basePage || 0;
  for (const e of es) m = Math.max(m, e.to || 0);
  if (b.pages) m = Math.min(m, b.pages);
  b.currentPage = b.status === 'done' ? (b.pages || m) : m;
}
function bookStats(b) {
  const t = todayKey();
  const es = S.entries.filter(e => e.bookId === b.id);
  const pagesRead = sumPages(es);
  const minutes = sumMin(es);
  const days = new Set(es.filter(e => e.pages > 0 || e.minutes > 0).map(e => e.date)).size;
  // Tempo: son 14 gün (kitap daha yeni başladıysa başlangıçtan beri)
  const since = addDays(t, -13);
  let start = since;
  const firstDate = es.length ? es.reduce((a, e) => e.date < a ? e.date : a, es[0].date) : null;
  if (b.startedAt && b.startedAt > since) start = b.startedAt;
  if (firstDate && firstDate > start) start = firstDate;
  const recent = es.filter(e => e.date >= start);
  let perDay = sumPages(recent) / (diffDays(start, t) + 1);
  if (!perDay && pagesRead && firstDate) perDay = pagesRead / (diffDays(firstDate, t) + 1);
  // Hız: süre girilmiş kayıtlardan
  const timed = es.filter(e => e.minutes > 0 && e.pages > 0);
  const tMin = sumMin(timed), tPg = sumPages(timed);
  let speed = tMin >= 10 ? tPg / tMin * 60 : null; // sayfa/saat
  if (!speed) { // tüm kitaplardaki genel hız
    const all = S.entries.filter(e => e.minutes > 0 && e.pages > 0);
    const am = sumMin(all);
    if (am >= 20) speed = sumPages(all) / am * 60;
  }
  const left = Math.max(0, (b.pages || 0) - (b.currentPage || 0));
  const daysLeft = perDay > 0 && left > 0 ? Math.ceil(left / perDay) : null;
  return {
    es, pagesRead, minutes, days, perDay, speed, left, daysLeft,
    finishDate: daysLeft ? addDays(t, daysLeft) : null,
    hoursLeft: speed && left ? left / speed : null,
    pct: b.pages ? Math.min(100, Math.round((b.currentPage || 0) / b.pages * 100)) : 0,
  };
}
function finishedInYear(y) {
  return booksArr().filter(b => b.status === 'done' && (b.finishedAt || '').startsWith(String(y)));
}

/* ============ Kapak ============ */
function cover(b, cls = '') {
  const t = (b && b.title) || '?';
  const h = hue(t);
  if (b && b.cover) {
    return `<div class="cover ${cls}" style="--h:${h}"><img src="${esc(b.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('fallback');this.remove()"><span class="ct">${esc(t)}</span></div>`;
  }
  return `<div class="cover fallback ${cls}" style="--h:${h}"><span class="ct">${esc(t)}</span></div>`;
}
const bookOf = e => S.books[e.bookId] || { id: e.bookId, title: e.bookTitle || 'Silinmiş kitap' };

/* ============ Tema ============ */
const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function applyTheme() {
  const t = S.profile.theme;
  const dark = t === 'dark' || (t === 'system' && mq && mq.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.content = dark ? '#12151c' : '#f5f7fb';
}
if (mq && mq.addEventListener) mq.addEventListener('change', applyTheme);

/* ============ Sayaç (isteğe bağlı) ============ */
let timer = (() => { try { return JSON.parse(localStorage.getItem(LS_TIMER)) || null; } catch (e) { return null; } })();
function saveTimer() { try { timer ? localStorage.setItem(LS_TIMER, JSON.stringify(timer)) : localStorage.removeItem(LS_TIMER); } catch (e) {} }
const timerMs = () => timer ? timer.acc + (timer.running ? Date.now() - timer.start : 0) : 0;
function fmtClock(ms) {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return h ? `${h}:${pad(m)}:${pad(x)}` : `${pad(m)}:${pad(x)}`;
}
setInterval(() => { if (timer) $$('[data-clock]').forEach(el => { el.textContent = fmtClock(timerMs()); }); }, 1000);

/* ============ Görünümler ============ */
function render() {
  applyTheme();
  const views = { home: viewHome, calendar: viewCalendar, books: viewBooks, notes: viewNotes, settings: viewSettings, summary: viewSummary };
  $('#app').innerHTML = (views[ui.view] || viewHome)();
  renderNav();
  if (ui.view === 'settings' && isNative) {
    try { plug('App').getInfo().then(i => { const el = $('[data-ver]'); if (el) el.textContent = ` · Sürüm ${i.version}`; }).catch(() => {}); } catch (e) {}
  }
}
function renderNav() {
  const items = [['home', 'home', 'Ana Sayfa'], ['calendar', 'calendar', 'Takvim'], ['books', 'book', 'Kitaplar'], ['summary', 'chart', 'Özet'], ['notes', 'note', 'Notlar']];
  $('#nav').innerHTML = `<div class="wrap">${items.map(([v, i, l]) =>
    `<button data-act="nav" data-view="${v}" class="${ui.view === v ? 'on' : ''}">${icon(i, 24)}<span>${l}</span></button>`).join('')}</div>`;
}

function timerChip() {
  if (!timer) return '';
  return `<button class="timer-chip" data-act="openTimer">${icon(timer.running ? 'timer' : 'pause', 20)}<span data-clock>${fmtClock(timerMs())}</span></button>`;
}

function viewHome() {
  const p = S.profile, map = entriesByDate(), t = todayKey();
  const todayEs = map[t] || [];
  const tp = sumPages(todayEs), tm = sumMin(todayEs);
  const st = streak(map);
  const h = new Date().getHours();
  const greet = h < 6 ? 'İyi geceler,' : h < 12 ? 'Günaydın,' : h < 18 ? 'İyi günler,' : 'İyi akşamlar,';

  // Hafta
  const now = new Date();
  const dow = (now.getDay() + 6) % 7;
  const mon = addDays(t, -dow);
  let week = '';
  for (let i = 0; i < 7; i++) {
    const k = addDays(mon, i);
    const read = countsAsRead(map[k]);
    const cls = read ? 'read' : k === t ? 'today' : k > t ? 'future' : 'past';
    week += `<button class="wd ${cls}" data-act="day" data-key="${k}"><span class="dot">${read ? icon('check', 20, 2.4) : ''}</span><span>${DAYS[i]}</span></button>`;
  }
  const weekEs = Object.keys(map).filter(k => k >= mon && k <= t).flatMap(k => map[k]);

  // Yıllık hedef
  const y = now.getFullYear();
  const done = finishedInYear(y).length;
  const goal = Math.max(1, p.yearGoal || 12);
  const pct = Math.min(100, Math.round(done / goal * 100));
  const doy = diffDays(`${y}-01-01`, t) + 1;
  const diy = diffDays(`${y}-01-01`, `${y + 1}-01-01`);
  const expected = goal * doy / diy;
  const diff = done - expected;
  const projected = Math.round(done / doy * diy);
  let pace;
  if (done >= goal) pace = `<div class="pace ahead">Hedefini tamamladın! 🎉</div>`;
  else if (diff >= 0.5) pace = `<div class="pace ahead">Planın ${fmt(Math.round(diff * 10) / 10)} kitap önündesin · bu tempoyla yıl sonu ~${projected} kitap</div>`;
  else if (diff <= -0.5) pace = `<div class="pace behind">Planın ${fmt(Math.round(-diff * 10) / 10)} kitap gerisindesin · bu tempoyla yıl sonu ~${projected} kitap</div>`;
  else pace = `<div class="pace ahead">Tam planındasın · bu tempoyla yıl sonu ~${projected} kitap</div>`;

  // Okunanlar
  const reading = booksArr().filter(b => b.status === 'reading').sort((a, b) => lastActivity(b) - lastActivity(a));
  const readingHTML = reading.length ? `<div class="reading-grid">${reading.map(readingCard).join('')}</div>` :
    `<div class="card empty">${icon('bookOpen', 26)}<div style="flex:1">Şu an okuduğun bir kitap yok. Kitap ekle, kayıtların burada görünsün.</div><button class="btn sm" data-act="addBook">${icon('plus', 18)}Ekle</button></div>`;

  // Son kayıtlar
  const recent = S.entries.slice().sort((a, b) => b.date.localeCompare(a.date) || (b.at || 0) - (a.at || 0)).slice(0, 6);

  // Yedek hatırlatma
  let backup = '';
  const lb = p.lastBackup;
  if (S.entries.length >= 15 && (!lb || diffDays(lb, t) > 30)) {
    backup = `<div class="banner">${icon('download', 20)}<span>Kayıtların sadece bu cihazda. Arada bir yedek almak iyi olur.</span><button class="btn sm" data-act="exportData">Yedek al</button></div>`;
  }

  const dGoal = Math.max(1, p.dailyGoal || 40);
  let notifBanner = '';
  if (AB && AB.notifAllowed && !p.notifAsked) {
    let allowed = true; try { allowed = AB.notifAllowed(); } catch (e) {}
    if (!allowed) notifBanner = `<div class="banner" style="background:var(--accent-soft)">${icon('bell', 20)}<span>Akşam hatırlatmaları ve özetler için bildirimlere izin ver.</span><button class="btn sm" data-act="askNotif">İzin ver</button><button class="xbtn" style="width:36px;height:36px" data-act="dismissNotif" aria-label="Kapat">${icon('x', 16)}</button></div>`;
  }
  return `
  <header class="top">
    <div><div class="hello">${greet}</div><h1>${esc(p.name || 'Okur')}</h1></div>
    <div class="top-actions">${timerChip()}
      <button class="avatar" data-act="pickProfile" style="--c:${activeProfile().color}" aria-label="Profil değiştir">${esc((S.profile.name || activeProfile().name || '?').charAt(0).toLocaleUpperCase('tr'))}</button>
      <button class="btn" data-act="addBook">${icon('plus', 20)}Kitap ekle</button>
      <button class="round" data-act="nav" data-view="calendar" aria-label="Takvim">${icon('calendar')}</button>
      <button class="round" data-act="nav" data-view="settings" aria-label="Ayarlar">${icon('gear')}</button>
    </div>
  </header>
  ${notifBanner}${backup}
  <div class="stack">
    <div class="card">
      <div class="streak-head">
        <div class="flame">${icon('flame', 26)}</div>
        <div>${st ? `<div class="big">${st} gün</div><div class="sub">okuma serisi${!countsAsRead(todayEs) ? ' · bugün okuyup koru' : ''}</div>` : `<div class="big">Başla</div><div class="sub">bugün oku, seriyi kur</div>`}</div>
        <div class="today"><b>+${tp} sf</b><span class="mute">bugün</span></div>
      </div>
      <div class="week">${week}</div>
    </div>
    <div class="grid2">
      <button class="card stat" data-act="log" style="text-align:left">
        <div class="label">Bugün okunan</div>
        <div class="val">${tp} <small>/ ${dGoal} sf</small></div>
        <div class="bar ${tp >= dGoal ? 'good' : ''}"><i style="width:${Math.min(100, tp / dGoal * 100)}%"></i></div>
        <div class="note">${tp >= dGoal ? 'Günlük hedef tamam ✓' : `Hedefe ${dGoal - tp} sayfa`}</div>
      </button>
      <div class="card stat">
        <div class="label">Süre</div>
        <div class="val">${tm >= 60 ? `${Math.floor(tm / 60)} <small>sa</small> ${tm % 60 ? `${tm % 60} <small>dk</small>` : ''}` : `${tm} <small>dk</small>`}</div>
        <div class="bar"><i style="width:${Math.min(100, tm / 60 * 100)}%"></i></div>
        <div class="note">Bu hafta ${sumPages(weekEs)} sf · ${fmtMin(sumMin(weekEs))}</div>
      </div>
    </div>
    <div class="card">
      <div class="goal-head">${icon('book', 26, 1.5)}<h3>${y} okuma hedefi</h3><span class="n">${done} / ${goal}</span></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="goal-sub">${done >= goal ? 'Hedefe ulaştın' : `Hedefe ${goal - done} kitap kaldı`} · %${pct}</div>
      ${pace}
    </div>
  </div>
  ${quoteOfDay()}
  <div class="section-label"><span>Şu an okuyorum</span></div>
  ${readingHTML}
  ${recent.length ? `<div class="section-label"><span>Son kayıtlar</span><button data-act="nav" data-view="calendar">Takvim</button></div>
  <div class="card">${recent.map(e => entryRow(e, true)).join('')}</div>` : ''}
  `;
}
function lastActivity(b) {
  let m = b.addedAt || 0;
  for (const e of S.entries) if (e.bookId === b.id) m = Math.max(m, parseKey(e.date).getTime() + 1);
  return m;
}
function readingCard(b) {
  const s = bookStats(b);
  const pills = [];
  if (s.daysLeft) pills.push(`<span class="pill">Günde ~${Math.round(s.perDay)} sf ile ${s.daysLeft} gün · ${fmtDate(s.finishDate)}</span>`);
  if (s.hoursLeft) pills.push(`<span class="pill flame">~${fmtHours(s.hoursLeft)} okuma kaldı</span>`);
  if (!pills.length && b.pages) pills.push(`<span class="pill">${s.left} sayfa kaldı</span>`);
  const running = timer && timer.bookId === b.id;
  ensureTint(b);
  return `<div class="card rcard" style="${tintStyle(b)}">
    <div class="rtop" data-act="book" data-id="${b.id}" role="button">
      ${cover(b)}
      <div class="rinfo">
        <h3>${esc(b.title)}</h3>
        ${b.author ? `<div class="author">${esc(b.author)}</div>` : ''}
        <div class="pg">Sayfa <b>${b.currentPage || 0}</b>${b.pages ? `/${b.pages} · %${s.pct}` : ''}</div>
        ${b.pages ? `<div class="bar"><i style="width:${s.pct}%"></i></div>` : ''}
        <div class="est">${pills.join('')}</div>
      </div>
    </div>
    <div class="ractions">
      <button class="btn grow" data-act="log" data-id="${b.id}">${icon('pencil', 20)}Kayıt gir</button>
      <button class="btn ghost icon" data-act="${running ? 'openTimer' : 'startTimer'}" data-id="${b.id}" aria-label="Sayaç">${icon(running ? 'pause' : 'timer', 22)}</button>
    </div>
  </div>`;
}
function entryRow(e, showDate, opts = {}) {
  const b = bookOf(e);
  const meta = [];
  if (showDate) meta.push(fmtDate(e.date));
  if (e.pages) meta.push(`${e.pages} sf${e.from || e.to ? ` (${e.from}→${e.to})` : ''}`);
  if (e.minutes) meta.push(fmtMin(e.minutes));
  return `<div class="entry">
    <button data-act="book" data-id="${esc(e.bookId)}">${cover(b)}</button>
    <div class="body">
      <div class="t">${esc(b.title)}${e.auto ? '<span class="tag">dağıtıldı</span>' : ''}</div>
      <div class="m">${meta.join(' · ') || 'Not'}</div>
      ${e.quote ? `<div class="quote">“${esc(e.quote)}”</div>` : ''}
      ${e.note ? `<div class="notetext">${esc(e.note)}</div>` : ''}
    </div>
    <div class="acts">
      <button data-act="editEntry" data-id="${e.id}" aria-label="Düzenle">${icon('pencil', 18)}</button>
      ${opts.del ? `<button data-act="delEntry" data-id="${e.id}" aria-label="Sil">${icon('trash', 18)}</button>` : ''}
    </div>
  </div>`;
}

function mosaic(es) {
  const ids = [...new Set(es.map(e => e.bookId))];
  const books = ids.map(id => bookOf(es.find(e => e.bookId === id)));
  const n = books.length;
  if (!n) return '';
  if (n <= 3) return `<div class="mosaic m${n}">${books.map(b => cover(b)).join('')}</div>`;
  const shown = n === 4 ? books : books.slice(0, 3);
  return `<div class="mosaic m4">${shown.map(b => cover(b)).join('')}${n > 4 ? `<div class="more">+${n - 3}</div>` : ''}</div>`;
}

function viewCalendar() {
  const m = ui.calMonth, y = m.getFullYear(), mo = m.getMonth();
  const t = todayKey();
  const map = entriesByDate();
  const offset = (new Date(y, mo, 1).getDay() + 6) % 7;
  const daysIn = new Date(y, mo + 1, 0).getDate();
  let cells = '';
  for (let i = 0; i < offset; i++) cells += '<div class="cell blank"></div>';
  const monthEs = [];
  for (let d = 1; d <= daysIn; d++) {
    const k = `${y}-${pad(mo + 1)}-${pad(d)}`;
    const es = (map[k] || []).filter(e => e.pages > 0 || e.minutes > 0 || e.note || e.quote);
    monthEs.push(...es);
    const cls = [k === t ? 'today' : '', k > t ? 'future' : ''];
    if (es.length) {
      cells += `<button class="cell read ${cls.join(' ')}" data-act="day" data-key="${k}"><span class="num">${d}</span>${mosaic(es)}</button>`;
    } else {
      cells += `<button class="cell ${cls.join(' ')}" data-act="day" data-key="${k}" ${k > t ? 'disabled' : ''}>${d}</button>`;
    }
  }
  const readDays = new Set(monthEs.filter(e => e.pages > 0 || e.minutes > 0).map(e => e.date)).size;
  const mk = `${y}-${pad(mo + 1)}`;
  const finished = booksArr().filter(b => b.status === 'done' && (b.finishedAt || '').startsWith(mk));
  const isCur = y === new Date().getFullYear() && mo === new Date().getMonth();
  return `
  <div class="page-title"><h1>Okuma takvimi</h1>${timerChip()}<button class="round" data-act="log" aria-label="Kayıt gir">${icon('plus')}</button></div>
  <div class="cal-nav">
    <button data-act="calPrev" aria-label="Önceki ay">${icon('left', 26)}</button>
    <h2>${MONTHS[mo]} ${y}</h2>
    <button data-act="calNext" aria-label="Sonraki ay">${icon('right', 26)}</button>
  </div>
  <div class="cal-head">${DAYS.map(d => `<div>${d}</div>`).join('')}</div>
  <div class="cal-grid">${cells}</div>
  ${!isCur ? `<div style="text-align:center;margin-top:14px"><button class="btn sm soft" data-act="calToday">Bu aya dön</button></div>` : ''}
  <div class="card totals">
    <div><b>${fmt(sumPages(monthEs))}</b><span>sayfa</span></div>
    <div><b>${fmt(sumMin(monthEs))}</b><span>dakika</span></div>
    <div><b>${readDays}</b><span>gün</span></div>
    <div><b>${finished.length}</b><span>kitap bitti</span></div>
  </div>
  ${finished.length ? `<div class="section-label"><span>${MONTHS[mo]} ayında bitenler</span></div>
  <div class="finished-row">${finished.map(b => `<button data-act="book" data-id="${b.id}">${cover(b)}</button>`).join('')}</div>` : ''}
  `;
}

function viewBooks() {
  const all = booksArr();
  const groups = {
    reading: all.filter(b => b.status === 'reading').sort((a, b) => lastActivity(b) - lastActivity(a)),
    want: all.filter(b => b.status === 'want').sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0)),
    done: all.filter(b => b.status === 'done').sort((a, b) => (b.finishedAt || '').localeCompare(a.finishedAt || '')),
  };
  const labels = { reading: 'Okuyorum', want: 'Okunacak', done: 'Bitti' };
  const list = groups[ui.booksTab];
  const tiles = list.map(b => {
    let sub = b.author ? esc(b.author) : '';
    let extra = '';
    if (b.status === 'reading' && b.pages) extra = `<div class="bar"><i style="width:${Math.round((b.currentPage || 0) / b.pages * 100)}%"></i></div>`;
    if (b.status === 'done' && b.finishedAt) sub = fmtDate(b.finishedAt, true);
    return `<button class="btile" data-act="book" data-id="${b.id}">${cover(b)}<div class="t">${esc(b.title)}</div>${sub ? `<div class="a">${sub}</div>` : ''}${extra}</button>`;
  }).join('');
  const emptyTxt = { reading: 'Şu an okuduğun kitap yok.', want: 'Okuma listen boş.', done: 'Henüz bitirdiğin kitap eklenmedi.' }[ui.booksTab];
  const planHTML = ui.booksTab === 'want' && list.length ? planCard() : '';
  return `
  <div class="page-title"><h1>Kitaplarım</h1><button class="btn sm ghost" data-act="bulkAdd">${icon('note', 18)}Liste yapıştır</button><button class="btn sm" data-act="addBook">${icon('plus', 18)}Kitap ekle</button></div>
  <div class="tabs">${Object.keys(labels).map(k => `<button data-act="booksTab" data-tab="${k}" class="${ui.booksTab === k ? 'on' : ''}">${labels[k]}<span class="cnt">${groups[k].length}</span></button>`).join('')}</div>
  ${planHTML}
  ${list.length ? `<div class="book-grid">${tiles}</div>` : `<div class="card empty-big">${emptyTxt}<br><button class="btn" data-act="addBook">${icon('plus', 20)}Kitap ekle</button></div>`}
  `;
}

function viewNotes() {
  const withNotes = S.entries.filter(e => (e.note && e.note.trim()) || (e.quote && e.quote.trim()));
  const bookIds = [...new Set(withNotes.map(e => e.bookId))];
  if (ui.notesBook !== 'all' && !bookIds.includes(ui.notesBook)) ui.notesBook = 'all';
  const list = withNotes.filter(e => ui.notesBook === 'all' || e.bookId === ui.notesBook)
    .sort((a, b) => b.date.localeCompare(a.date) || (b.at || 0) - (a.at || 0));
  return `
  <div class="page-title"><h1>Notlar ve alıntılar</h1></div>
  ${bookIds.length > 1 ? `<div class="chips" style="margin-bottom:16px">
    <button class="chip ${ui.notesBook === 'all' ? 'on' : ''}" data-act="notesBook" data-id="all">Tümü</button>
    ${bookIds.map(id => { const b = S.books[id] || bookOf(withNotes.find(e => e.bookId === id)); return `<button class="chip ${ui.notesBook === id ? 'on' : ''}" data-act="notesBook" data-id="${esc(id)}">${cover(b)}${esc(b.title)}</button>`; }).join('')}
  </div>` : ''}
  ${list.length ? `<div class="card">${list.map(e => entryRow(e, true)).join('')}</div>` :
    `<div class="card empty-big">Henüz not ya da alıntı yok.<br>Kayıt girerken altta not ve alıntı ekleyebilirsin.</div>`}
  `;
}

function viewSettings() {
  const p = S.profile;
  const total = S.entries.length;
  const seg = (name, val, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-act="setPref" data-k="${name}" data-v="${v}" class="${val === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  return `
  <div class="page-title"><button class="round" data-act="nav" data-view="home" aria-label="Geri">${icon('left')}</button><h1>Ayarlar</h1></div>
  <div class="stack">
    <div class="card">
      <div class="set-row"><span>Adın</span><input class="input" style="width:200px;text-align:left" data-pref="name" value="${esc(p.name)}" placeholder="Adın"></div>
      <div class="set-row"><span>Günlük sayfa hedefi</span><input class="input" type="number" inputmode="numeric" min="1" data-pref="dailyGoal" value="${p.dailyGoal}"></div>
      <div class="set-row"><span>${new Date().getFullYear()} kitap hedefi</span><input class="input" type="number" inputmode="numeric" min="1" data-pref="yearGoal" value="${p.yearGoal}"></div>
      <div class="set-row"><span>Tema</span>${seg('theme', p.theme, [['system', 'Otomatik'], ['light', 'Açık'], ['dark', 'Koyu']])}</div>
    </div>
    ${profilesCard()}
    ${AB && AB.setReminderData ? notifSettings() : ''}
    <div class="card">
      ${multi() ? `<div class="set-row"><div><b>Tüm profilleri yedekle</b><div class="mute small">${PR.list.length} profilin hepsi tek dosyada.</div></div><button class="btn sm" data-act="exportAll">${icon('download', 18)}İndir</button></div>` : ''}
      <div class="set-row"><div><b>${multi() ? 'Bu profili yedekle' : 'Yedek al'}</b><div class="mute small">Tüm kitaplar, kayıtlar ve notlar tek dosyada.${p.lastBackup ? ` Son yedek: ${fmtDate(p.lastBackup, true)}.` : ''}</div></div><button class="btn sm" data-act="exportData">${icon('download', 18)}İndir</button></div>
      <div class="set-row"><div><b>Yedekten geri yükle</b><div class="mute small">Mevcut verilerin yerine yedekteki gelir.</div></div><label class="btn sm ghost filebtn">${icon('upload', 18)}Dosya seç<input type="file" accept="application/json,.json" data-act-change="importData"></label></div>
      <div class="set-row"><div><b>Tüm verileri sil</b><div class="mute small">${booksArr().length} kitap, ${total} kayıt.</div></div><button class="btn sm danger" data-act="wipe">Sil</button></div>
    </div>
    <div style="text-align:center;margin-top:8px">${logoSVG(40)}</div><p class="mute small" style="text-align:center">Okuma Günlüğüm<span data-ver></span> · Veriler yalnızca bu cihazda saklanır.<br>Kitap arama: Google Books, Open Library ve Türk kitapçıları. Yazar ülkeleri: Wikidata.</p>
  </div>`;
}

/* ============ Sayfa altı pencereler ============ */
function openSheet(html) {
  const root = $('#sheet');
  root.innerHTML = `<div class="backdrop" data-act="closeSheet"></div><div class="panel" role="dialog" aria-modal="true">${html}</div>`;
  root.classList.add('open');
  document.body.classList.add('noscroll');
  return $('.panel', root);
}
function closeSheet() {
  const root = $('#sheet');
  root.classList.remove('open');
  root.innerHTML = '';
  document.body.classList.remove('noscroll');
}
const head = title => `<div class="panel-head"><h2>${title}</h2><button class="xbtn" data-act="closeSheet" aria-label="Kapat">${icon('x', 20)}</button></div>`;

function confirmBox(msg, ok = 'Tamam', danger = false) {
  return new Promise(res => {
    const root = $('#confirm');
    root.innerHTML = `<div class="backdrop"></div><div class="panel"><div style="font-size:17px;line-height:1.5">${msg}</div>
      <div class="panel-foot"><button class="btn ghost grow" data-c="0">Vazgeç</button><button class="btn grow ${danger ? 'danger' : ''}" data-c="1">${ok}</button></div></div>`;
    root.classList.add('open');
    root.onclick = e => {
      const b = e.target.closest('[data-c]');
      if (!b && !e.target.classList.contains('backdrop')) return;
      root.classList.remove('open'); root.innerHTML = ''; root.onclick = null;
      res(!!b && b.dataset.c === '1');
    };
  });
}
let toastT;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('show'), 2600);
}

/* ---------- Gün detayı ---------- */
function openDay(k) {
  const es = (entriesByDate()[k] || []);
  const panel = openSheet(`${head(fmtLong(k))}
    ${es.length ? `<div class="kv" style="margin-top:0">
      <div><b>${sumPages(es)}</b><span>sayfa</span></div>
      <div><b>${fmtMin(sumMin(es))}</b><span>süre</span></div>
      <div><b>${new Set(es.map(e => e.bookId)).size}</b><span>kitap</span></div></div>
      <div class="card">${es.map(e => entryRow(e, false, { del: true })).join('')}</div>`
      : `<div class="card empty-big">Bu gün için kayıt yok.</div>`}
    <div class="panel-foot"><button class="btn grow" data-act="log" data-date="${k}">${icon('plus', 20)}Bu güne kayıt ekle</button></div>`);
  panel.dataset.day = k;
}

/* ---------- Kayıt gir / düzenle ---------- */
const DURS = [0, 15, 30, 45, 60, 90, 120];
function openLog({ entryId, bookId, date, minutes, fromTimer } = {}) {
  const editing = entryId ? S.entries.find(e => e.id === entryId) : null;
  let choices = booksArr().filter(b => b.status === 'reading').sort((a, b) => lastActivity(b) - lastActivity(a));
  const forced = editing ? editing.bookId : bookId;
  if (forced && S.books[forced] && !choices.some(b => b.id === forced)) choices.unshift(S.books[forced]);
  if (!editing && !choices.length) {
    toast('Önce okuduğun bir kitabı ekle');
    openAddBook();
    return;
  }
  const st = editing ? {
    bookId: editing.bookId, date: editing.date, from: editing.from || 0, to: editing.to || '', pages: editing.pages || '',
    minutes: editing.minutes || 0, note: editing.note || '', quote: editing.quote || '', finish: false,
  } : {
    bookId: forced || choices[0].id, date: date || todayKey(), from: 0, to: '', pages: '',
    minutes: minutes || 0, note: '', quote: '', finish: false,
  };
  if (!editing) st.from = (S.books[st.bookId] && S.books[st.bookId].currentPage) || 0;
  let showCustom = !DURS.includes(st.minutes);
  let error = '';
  const panel = openSheet('');

  const draw = () => {
    const b = S.books[st.bookId] || bookOf({ bookId: st.bookId, bookTitle: editing && editing.bookTitle });
    const t = todayKey(), y = addDays(t, -1);
    const canFinish = b.status !== 'done' && b.pages;
    panel.innerHTML = `${head(editing ? 'Kaydı düzenle' : 'Okuma kaydı')}
      ${editing ? `<div class="entry" style="margin-bottom:16px">${cover(b)}<div class="body"><div class="t">${esc(b.title)}</div><div class="m">${esc(b.author || '')}</div></div></div>` :
      `<div class="book-pick">${choices.map(c => `<button data-pick="${c.id}" class="${c.id === st.bookId ? 'on' : ''}">${cover(c)}<span>${esc(c.title)}</span></button>`).join('')}</div>`}
      <div class="field"><span class="flabel">Tarih</span>
        <div class="row" style="align-items:center">
          <div class="chips" style="flex:none">
            <button class="chip ${st.date === t ? 'on' : ''}" data-date="${t}">Bugün</button>
            <button class="chip ${st.date === y ? 'on' : ''}" data-date="${y}">Dün</button>
          </div>
          <input class="input" type="date" name="date" value="${st.date}" max="${t}">
        </div>
      </div>
      <div class="from-line"><span>Başladığın sayfa</span><input type="number" inputmode="numeric" min="0" name="from" value="${st.from}"></div>
      <div class="row">
        <div class="field"><label>Şimdi kaçıncı sayfadasın?</label><input class="input big" type="number" inputmode="numeric" min="0" name="to" value="${st.to}" placeholder="${st.from}"></div>
        <div class="field"><label>Okunan sayfa</label><input class="input big" type="number" inputmode="numeric" min="0" name="pages" value="${st.pages}" placeholder="0"></div>
      </div>
      ${b.pages ? `<div class="mute small" style="margin:-8px 0 14px">Kitap ${b.pages} sayfa${b.pages - num(st.to || st.from) > 0 ? ` · ${b.pages - num(st.to || st.from)} sayfa kaldı` : ''}</div>` : ''}
      <div class="field"><span class="flabel">Süre (isteğe bağlı)</span>
        <div class="chips">${DURS.map(m => `<button class="chip ${!showCustom && st.minutes === m ? 'on' : ''}" data-min="${m}">${m === 0 ? 'Girme' : fmtMin(m).replace(' sa', ' saat').replace('1 saat 30 dk', '1,5 saat')}</button>`).join('')}
          <button class="chip ${showCustom ? 'on' : ''}" data-min="custom">Diğer</button></div>
        ${showCustom ? `<input class="input" style="margin-top:8px" type="number" inputmode="numeric" min="0" name="minutes" value="${st.minutes || ''}" placeholder="Dakika">` : ''}
      </div>
      <div class="field"><label>Alıntı</label><textarea class="input" name="quote" rows="2" placeholder="Altını çizdiğin bir cümle…">${esc(st.quote)}</textarea></div>
      <div class="field"><label>Not</label><textarea class="input" name="note" rows="2" placeholder="Bugünkü okumaya dair düşüncelerin…">${esc(st.note)}</textarea></div>
      ${canFinish && !editing ? `<label class="check"><input type="checkbox" name="finish" ${st.finish ? 'checked' : ''}><span><b>Kitabı bitirdim</b><span class="hint">Kitap “Bitti” listesine geçer ve yıllık hedefe sayılır.</span></span></label>` : ''}
      ${error ? `<div class="err">${error}</div>` : ''}
      <div class="panel-foot">${editing ? `<button class="btn danger icon" data-act="delEntry" data-id="${editing.id}" aria-label="Sil">${icon('trash')}</button>` : ''}
        <button class="btn grow" data-save>${icon('check', 20)}Kaydet</button></div>`;
  };
  draw();

  panel.addEventListener('click', e => {
    const pick = e.target.closest('[data-pick]');
    if (pick) { st.bookId = pick.dataset.pick; st.from = S.books[st.bookId].currentPage || 0; st.to = ''; st.pages = ''; st.finish = false; draw(); return; }
    const dt = e.target.closest('[data-date]');
    if (dt) { st.date = dt.dataset.date; draw(); return; }
    const mn = e.target.closest('[data-min]');
    if (mn) {
      if (mn.dataset.min === 'custom') { showCustom = true; }
      else { showCustom = false; st.minutes = num(mn.dataset.min); }
      draw();
      if (showCustom) { const i = $('[name=minutes]', panel); if (i) i.focus(); }
      return;
    }
    if (e.target.closest('[data-save]')) doSave();
  });
  panel.addEventListener('input', e => {
    const n = e.target.name;
    if (!n) return;
    const v = e.target.value;
    if (n === 'date') { if (isKey(v)) st.date = v; return; }
    if (n === 'note' || n === 'quote') { st[n] = v; return; }
    if (n === 'finish') { st.finish = e.target.checked; return; }
    if (n === 'minutes') { st.minutes = num(v); return; }
    if (n === 'from') {
      st.from = num(v);
      if (st.to !== '') { st.pages = Math.max(0, num(st.to) - st.from); const p = $('[name=pages]', panel); if (p) p.value = st.pages; }
      return;
    }
    if (n === 'to') {
      st.to = v === '' ? '' : num(v);
      st.pages = v === '' ? '' : Math.max(0, num(v) - num(st.from));
      const p = $('[name=pages]', panel); if (p) p.value = st.pages;
      autoFinish();
      return;
    }
    if (n === 'pages') {
      st.pages = v === '' ? '' : num(v);
      st.to = v === '' ? '' : num(st.from) + num(v);
      const tt = $('[name=to]', panel); if (tt) tt.value = st.to;
      autoFinish();
    }
  });
  panel.addEventListener('change', e => { if (e.target.name === 'finish') st.finish = e.target.checked; });
  function autoFinish() {
    const b = S.books[st.bookId];
    const cb = $('[name=finish]', panel);
    if (b && b.pages && cb && st.to !== '' && num(st.to) >= b.pages && !cb.checked) { cb.checked = true; st.finish = true; }
  }
  function fail(msg) { error = msg; draw(); const er = $('.err', panel); if (er) er.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  function doSave() {
    const b = S.books[st.bookId];
    const from = num(st.from);
    const to = st.to === '' ? from : num(st.to);
    if (!isKey(st.date) || st.date > todayKey()) return fail('Geçerli bir tarih seç.');
    if (to < from) return fail('Şu anki sayfa, başladığın sayfadan küçük olamaz.');
    if (b && b.pages && to > b.pages) return fail(`Bu kitap ${b.pages} sayfa. Sayfa sayısı yanlışsa kitabı düzenleyebilirsin.`);
    const pages = to - from;
    if (!pages && !st.minutes && !st.note.trim() && !st.quote.trim() && !st.finish) return fail('Okuduğun sayfayı ya da süreyi gir.');
    const entry = {
      ...(editing || { id: uid(), at: Date.now() }),
      bookId: st.bookId, bookTitle: (b && b.title) || (editing && editing.bookTitle) || '',
      date: st.date, from, to, pages, minutes: st.minutes || 0,
      note: st.note.trim(), quote: st.quote.trim(), auto: false,
    };
    if (editing) S.entries[S.entries.indexOf(editing)] = entry;
    else S.entries.push(entry);
    if (b) {
      if (b.status === 'want') { b.status = 'reading'; b.startedAt = b.startedAt || st.date; }
      if (!b.startedAt || st.date < b.startedAt) b.startedAt = st.date;
      if (st.finish) { b.status = 'done'; b.finishedAt = st.date; }
      syncBook(b.id);
    }
    if (fromTimer) { timer = null; saveTimer(); }
    const tk = todayKey();
    const beforeToday = sumPages(S.entries.filter(x => x.date === tk && x.id !== entry.id)) + (editing && editing.date === tk ? 0 : 0);
    save();
    closeSheet();
    render();
    const afterToday = sumPages(S.entries.filter(x => x.date === tk));
    const dg = S.profile.dailyGoal || 40;
    if (st.date === tk && beforeToday < dg && afterToday >= dg) notifyGoal('Günlük hedef tamam 🎯', `Bugün ${afterToday} sayfa okudun. Böyle devam!`);
    if (st.finish && b) celebrate(b);
    else toast(editing ? 'Kayıt güncellendi' : `Kaydedildi${pages ? ` · +${pages} sayfa` : ''}`);
  }
}
function celebrate(b) {
  const y = new Date().getFullYear();
  const n = finishedInYear(y).length;
  setTimeout(() => openCelebration(b), 150);
  const g = S.profile.yearGoal || 12;
  if (n === g) notifyGoal(`${y} hedefine ulaştın 🎉`, `${g} kitabı tamamladın. Harika bir yıl!`);
  else if (n === Math.ceil(g / 2)) notifyGoal('Yıllık hedefin yarısındasın 📚', `${y} için ${n}/${g} kitap. Yarısı tamam!`);
  else notifyGoal('Bir kitap daha bitti 📖', `“${b.title}” bitti. ${y} için ${n}/${g} kitap.`);
  if (b.author && !bookCountry(b)) autoCountry(b);
}
function notifyGoal(title, text) {
  if (!AB || !AB.postNotif || !S.profile.notif.goal) return;
  if (multi() && S.profile.name) title = `${S.profile.name}, ${title.charAt(0).toLocaleLowerCase('tr')}${title.slice(1)}`;
  try { AB.postNotif(title, text); } catch (e) {}
}

async function deleteEntry(id) {
  const e = S.entries.find(x => x.id === id);
  if (!e) return;
  if (!await confirmBox('Bu kayıt silinsin mi?', 'Sil', true)) return;
  S.entries = S.entries.filter(x => x.id !== id);
  syncBook(e.bookId);
  save();
  const pn = $('#sheet .panel');
  const day = pn && pn.dataset.day, bk = pn && pn.dataset.book;
  render();
  if (day) openDay(day); else if (bk && S.books[bk]) openBook(bk); else closeSheet();
  toast('Kayıt silindi');
}

/* ---------- Kitap ekle: arama ---------- */
let searchSeq = 0;
// Türkçe karakterleri sadeleştir: "Selâm Söyle" -> "selam soyle"
const norm = s => lower(s).replace(/['’‘`]/g, '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
// Yunan, Kiril, Arap, Asya alfabeleri
const nonLatin = s => /[Ͱ-Ͽἀ-῿Ѐ-ӿ֐-ۿ฀-๿぀-鿿가-힯]/.test(s || '');

// Yunanca yazar adlarını Latin harflerine çevir (Διδώ Σωτηρίου -> Dido Sotiriou)
const GR = {'α':'a','β':'v','γ':'g','δ':'d','ε':'e','ζ':'z','η':'i','θ':'th','ι':'i','κ':'k','λ':'l','μ':'m','ν':'n','ξ':'x','ο':'o','π':'p','ρ':'r','σ':'s','ς':'s','τ':'t','υ':'y','φ':'f','χ':'ch','ψ':'ps','ω':'o'};
function latinize(str) {
  if (!/[Ͱ-Ͽἀ-῿]/.test(str || '')) return str || '';
  return String(str).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ου/gi, m => m[0] === 'Ο' ? 'Ou' : 'ou')
    .replace(/[Ͱ-Ͽ]/g, ch => { const l = ch.toLowerCase(); const t = GR[l]; if (t == null) return ch; return ch !== l ? t.charAt(0).toUpperCase() + t.slice(1) : t; });
}

const searchCache = new Map();
async function getJSON(url) {
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return await r.json();
      if (r.status !== 429 && r.status < 500) return {};
    } catch (e) { if (i) return null; }
    await new Promise(res => setTimeout(res, 900)); // çok sık istek: biraz bekle, bir kez daha dene
  }
  return null;
}
function googleSearch(q, tr) {
  const qq = q.replace(/['’‘`]/g, ' ');
  return getJSON(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(qq)}&maxResults=40&printType=books${tr ? '&langRestrict=tr' : ''}`).then(d => d && (d.items || []).map(it => {
    const v = it.volumeInfo || {};
    let img = (v.imageLinks && (v.imageLinks.thumbnail || v.imageLinks.smallThumbnail)) || '';
    img = img.replace(/^http:/, 'https:').replace('&edge=curl', '');
    if (img && img.includes('books.google')) img += '&fife=w300-h450';
    return { title: [v.title, v.subtitle].filter(Boolean).join(': '), author: (v.authors || []).join(', '), pages: v.pageCount || 0, cover: img, year: (v.publishedDate || '').slice(0, 4), publisher: v.publisher || '', lang: v.language || '' };
  }));
}
function olSearch(q) {
  return getJSON(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=20&fields=title,author_name,number_of_pages_median,cover_i,first_publish_year,language`)
    .then(d => d && (d.docs || []).map(x => ({
      title: x.title || '', author: (x.author_name || []).slice(0, 3).join(', '), pages: x.number_of_pages_median || 0,
      cover: x.cover_i ? `https://covers.openlibrary.org/b/id/${x.cover_i}-M.jpg` : '', year: x.first_publish_year ? String(x.first_publish_year) : '',
      publisher: '', lang: (x.language || []).includes('tur') ? 'tr' : '',
    })));
}
async function searchBooks(q) {
  const words = q.trim().split(/\s+/);
  const base = words.length > 1 ? words.slice(0, -1).join(' ') : '';
  // Yarım yazılmış son kelime için bir de onsuz ara; Türkçe baskıları ayrıca iste
  const ck = norm(q);
  if (searchCache.has(ck)) return searchCache.get(ck);
  // En fazla 3 istek: Google çok sık istekte cevap vermeyi kesiyor
  const jobs = [googleSearch(q, true), base ? googleSearch(base, true) : googleSearch(q, false), olSearch(q)];
  const lists = await Promise.all(jobs);
  if (lists.every(l => l === null)) throw new Error('offline');

  const qt = norm(q).split(' ').filter(Boolean);
  const matches = r => {
    const ws = norm(r.title + ' ' + r.author).split(' ');
    return qt.every(t => ws.some(w => w.startsWith(t)));
  };
  const seen = new Map();
  let order = 0;
  const foreign = [];
  for (const list of lists) for (const r of (list || [])) {
    if (!r.title) continue;
    if (nonLatin(r.title)) { if (r.cover) foreign.push(r); continue; }
    const key = norm(r.title) + '|' + norm(r.author.split(',')[0]) + '|' + norm(r.publisher);
    const prev = seen.get(key);
    if (prev) {
      if (!prev.cover && r.cover) prev.cover = r.cover;
      if (!prev.pages && r.pages) prev.pages = r.pages;
      if (!prev.lang && r.lang) prev.lang = r.lang;
      continue;
    }
    r._i = order++;
    seen.set(key, r);
  }
  const score = r => (matches(r) ? 100 : 0) + (r.lang === 'tr' ? 20 : 0) + 0 + (r.cover ? 10 : 0) + (r.pages ? 3 : 0);
  let all = [...seen.values()];
  // Yabancı alfabeli kayıttaki kapağı, aynı yazarın kapaksız Türkçe kaydına ver
  for (const f of foreign) {
    const fa = norm(latinize(f.author.split(',')[0]));
    const t = all.find(r => !r.cover && fa && norm(latinize(r.author.split(',')[0])) === fa);
    if (t) t.cover = f.cover;
  }
  for (const r of all) r.author = latinize(r.author);
  if (all.some(matches)) all = all.filter(matches); // eşleşen varsa alakasızları gösterme
  const out = all.sort((x, y) => score(y) - score(x) || x._i - y._i).slice(0, 30);
  if (lists.some(l => l === null) && !out.length) throw new Error('busy');
  searchCache.set(ck, out);
  return out;
}
/* ---------- Türk kitapçıları (yalnızca Android uygulamasında) ---------- */
// Kotlin tarafı sayfayı indirir (tarayıcı engeli yok), ayıklamayı burada yaparız.
const httpWaiting = {};
window.__httpDone = (id, ok, finalUrl, body) => {
  const res = httpWaiting[id]; if (!res) return;
  delete httpWaiting[id];
  res(ok ? { url: finalUrl, html: body } : null);
};
const canStores = () => !!(AB && AB.httpGet);
function nativeGet(url) {
  return new Promise(res => {
    if (!canStores()) return res(null);
    const id = uid();
    httpWaiting[id] = res;
    setTimeout(() => { if (httpWaiting[id]) { delete httpWaiting[id]; res(null); } }, 20000);
    try { AB.httpGet(id, url); } catch (e) { delete httpWaiting[id]; res(null); }
  });
}
const enc = encodeURIComponent;
const STORES = [
  { name: 'Kitapyurdu', host: 'kitapyurdu.com', search: q => `https://www.kitapyurdu.com/index.php?route=product/search&filter_name=${enc(q)}`, product: /\/kitap\/[^/]+\/\d+\.html/ },
  { name: 'BKM Kitap', host: 'bkmkitap.com', search: q => `https://www.bkmkitap.com/arama?q=${enc(q)}` },
  { name: 'D&R', host: 'dr.com.tr', search: q => `https://www.dr.com.tr/search?q=${enc(q)}` },
  { name: 'İdefix', host: 'idefix.com', search: q => `https://www.idefix.com/search?q=${enc(q)}` },
  { name: 'Can Yayınları', host: 'canyayinlari.com', search: q => `https://www.canyayinlari.com/arama?q=${enc(q)}` },
];
const BAD_PATH = /(arama|search|kategori|category|yazar|author|yayinevi|publisher|sepet|cart|login|giris|uye|hesap|kampanya|blog|yardim|iletisim|marka|brand)/i;
const parseHTML = html => new DOMParser().parseFromString(html, 'text/html');
const tokensMatch = (qt, text) => {
  const ws = norm(text).split(' ');
  const hit = qt.filter(t => ws.some(w => w.startsWith(t))).length;
  return hit >= Math.max(1, qt.length - 1) && hit > 0;
};
function absUrl(href, base) { try { return new URL(href, base).href; } catch (e) { return ''; } }

function productLinks(store, page, qt) {
  const doc = parseHTML(page.html);
  const seen = new Set(), out = [];
  for (const a of doc.querySelectorAll('a[href]')) {
    const url = absUrl(a.getAttribute('href'), page.url);
    if (!url.startsWith('https://') || !new URL(url).hostname.endsWith(store.host)) continue;
    const u = new URL(url);
    if (u.pathname.length < 8 || BAD_PATH.test(u.pathname)) continue;
    if (store.product && !store.product.test(u.pathname)) continue;
    const img = a.querySelector('img');
    const text = [a.textContent, a.getAttribute('title'), img && img.getAttribute('alt'), decodeURIComponent(u.pathname).replace(/[-_/]/g, ' ')].filter(Boolean).join(' ');
    if (!tokensMatch(qt, text)) continue;
    const key = u.origin + u.pathname;
    if (seen.has(key)) continue;
    seen.add(key); out.push(url);
    if (out.length >= 6) break;
  }
  return out;
}
function ldObjects(doc) {
  const out = [];
  const walk = o => {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) return o.forEach(walk);
    const t = [].concat(o['@type'] || []).join(' ');
    if (/Book|Product/i.test(t)) out.push(o);
    if (o['@graph']) walk(o['@graph']);
    if (o.workExample) walk(o.workExample);
  };
  for (const sc of doc.querySelectorAll('script[type="application/ld+json"]')) { try { walk(JSON.parse(sc.textContent)); } catch (e) {} }
  return out;
}
const nameOf = v => !v ? '' : typeof v === 'string' ? v : Array.isArray(v) ? v.map(nameOf).filter(Boolean).join(', ') : (v.name || '');
const imgOf = v => !v ? '' : typeof v === 'string' ? v : Array.isArray(v) ? imgOf(v[0]) : (v.url || v.contentUrl || '');
const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
function parseProduct(store, page) {
  const doc = parseHTML(page.html);
  const meta = n => { const m = doc.querySelector(`meta[property="${n}"],meta[name="${n}"]`); return m ? clean(m.getAttribute('content')) : ''; };
  const ip = n => { const el = doc.querySelector(`[itemprop="${n}"]`); return el ? clean(el.getAttribute('content') || el.textContent) : ''; };
  const ld = ldObjects(doc)[0] || {};
  const text = clean(doc.body ? doc.body.textContent : '');
  let title = clean(nameOf(ld.name)) || ip('name') || (doc.querySelector('h1') ? clean(doc.querySelector('h1').textContent) : '') || meta('og:title');
  title = title.replace(/\s*[|–-]\s*(kitapyurdu|bkm ?kitap|d&r|idefix|kitap).*$/i, '').trim();
  let author = clean(nameOf(ld.author)) || ip('author');
  if (!author) { const a = doc.querySelector('a[href*="/yazar/"],a[href*="yazar="],a[href*="/author/"]'); if (a) author = clean(a.textContent); }
  let publisher = clean(nameOf(ld.publisher || (ld.brand && ld.brand.name ? ld.brand : ld.brand))) || ip('publisher');
  if (!publisher) { const a = doc.querySelector('a[href*="yayinevi"],a[href*="/publisher/"],a[href*="/yayinci/"]'); if (a) publisher = clean(a.textContent); }
  let pages = num(ld.numberOfPages) || num(ip('numberOfPages'));
  if (!pages) { const m = text.match(/Sayfa\s*Say[ıi]s[ıi]\s*:?\s*(\d{2,4})/i); if (m) pages = num(m[1]); }
  let year = '';
  const ym = text.match(/(?:Yay[ıi]n|Bas[ıi]m)\s*(?:Tarihi|Y[ıi]l[ıi])\s*:?\s*(?:\d{1,2}\.\d{1,2}\.)?(\d{4})/i); if (ym) year = ym[1];
  const cover = absUrl(imgOf(ld.image) || meta('og:image') || ip('image'), page.url);
  title = title.replace(/\s*\((?:ciltsiz|ciltli|karton kapak|sert kapak|cep boy|ciltli özel baskı|özel baskı)\)\s*/gi, ' ')
    .replace(/\s*\/\s*[\w-]*\d[\w-]*\s*$/, '').replace(/\s+/g, ' ').trim();
  if (!title || title.length > 160) return null;
  const used = /2\.\s*el|sahaf/i.test(publisher + ' ' + title);
  return { used, title, author: author.slice(0, 80), publisher: publisher.slice(0, 60), pages, year, cover, lang: 'tr', source: store.name, url: page.url };
}
const storeCache = new Map();
const storeDiag = {};
async function searchStores(q, onStatus) {
  if (!canStores()) return [];
  const ck = norm(q);
  if (storeCache.has(ck)) return storeCache.get(ck);
  const qt = ck.split(' ').filter(Boolean);
  const status = {};
  const per = await Promise.all(STORES.map(async st => {
    const page = await nativeGet(st.search(q));
    if (!page) { status[st.name] = 'bağlanamadı'; storeDiag[st.name] = 'Sayfa açılamadı: ' + st.search(q); onStatus && onStatus({ ...status }); return []; }
    try {
      const d = parseHTML(page.html);
      const same = [...d.querySelectorAll('a[href]')].map(a => absUrl(a.getAttribute('href'), page.url)).filter(u => { try { return new URL(u).hostname.endsWith(st.host); } catch (e) { return false; } });
      const paths = [...new Set(same.map(u => new URL(u).pathname))].filter(x => x.length > 8 && !BAD_PATH.test(x));
      storeDiag[st.name] = `adres: ${page.url}\nboyut: ${Math.round(page.html.length / 1024)} KB · başlık: ${clean(d.title).slice(0, 60)}\nbağlantı: ${same.length} · json: ${/__NEXT_DATA__|__NUXT__|window\.__INITIAL/.test(page.html) ? 'var' : 'yok'}\nörnek: ${paths.slice(0, 6).join('  ')}`;
    } catch (e) { storeDiag[st.name] = 'çözümlenemedi'; }
    const links = productLinks(st, page, qt);
    const items = (await Promise.all(links.map(l => nativeGet(l)))).map(p => p && parseProduct(st, p)).filter(Boolean)
      .filter(r => tokensMatch(qt, r.title + ' ' + r.author));
    status[st.name] = `${items.length}${links.length && !items.length ? ` (${links.length} bağlantı)` : ''}`;
    onStatus && onStatus({ ...status });
    return items;
  }));
  // Mağazaları sırayla karıştır: her birinden ilk sonuç önce gelsin; ikinci el (sahaf) ilanları sona
  let out = [];
  for (let i = 0; i < 6; i++) per.forEach(list => { if (list[i]) out.push(list[i]); });
  out = [...out.filter(r => !r.used), ...out.filter(r => r.used)];
  storeCache.set(ck, out);
  return out;
}
const dupKey = r => norm(r.title) + '|' + norm(latinize(r.author.split(',')[0])) + '|' + norm(r.publisher);

function openAddBook() {
  let gRes = [], sRes = [], q = '', state = 'idle', gDone = false, sDone = false, gErr = false, storeStatus = {};
  let results = [], showDiag = false;
  const panel = openSheet('');
  panel.innerHTML = `${head('Kitap ekle')}
    <div class="search-box">${icon('search')}<input class="input" name="q" type="search" placeholder="Kitap adı ya da yazar…" autocomplete="off" enterkeyhint="search"></div>
    <div class="results"></div>
    <div class="panel-foot"><button class="btn ghost grow" data-act="bulkAdd">${icon('note', 20)}Liste yapıştır</button><button class="btn ghost grow" data-manual>${icon('pencil', 20)}Elle ekle</button></div>`;
  const box = $('.results', panel);
  const input = $('[name=q]', panel);
  const merge = () => {
    const seen = new Set();
    results = [];
    for (const r of [...sRes, ...gRes]) { const k = dupKey(r); if (seen.has(k)) continue; seen.add(k); results.push(r); }
  };
  const statusLine = () => {
    if (!canStores() || state === 'idle') return '';
    const parts = STORES.map(st => `${st.name}: ${storeStatus[st.name] != null ? storeStatus[st.name] : '…'}`);
    let h = `<div class="faint small" style="text-align:center;padding:10px 0 2px">${esc(parts.join(' · '))} · <button class="linkbtn small" data-diag>${showDiag ? 'Gizle' : 'Ayrıntılar'}</button></div>`;
    if (showDiag) h += `<pre style="white-space:pre-wrap;word-break:break-all;font-size:11px;line-height:1.4;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px;margin:6px 0 0;color:var(--mute)">${esc(STORES.map(st => `■ ${st.name}\n${storeDiag[st.name] || '…'}`).join('\n\n'))}</pre>`;
    return h;
  };
  const drawResults = () => {
    merge();
    const busy = !gDone || (canStores() && !sDone);
    let html;
    if (state === 'idle') html = `<div class="search-state">Kitabın adını yaz, kapağı ve sayfa sayısıyla birlikte gelsin.</div>`;
    else if (!results.length && busy) html = `<div class="search-state"><div class="spinner"></div>Aranıyor…</div>`;
    else if (!results.length && gErr && !sRes.length) html = `<div class="search-state">Arama şu an yapılamadı. Birkaç saniye bekleyip tekrar dene ya da kitabı elle ekle.</div>`;
    else if (!results.length) html = `<div class="search-state">Sonuç bulunamadı. Farklı yaz ya da elle ekle.</div>`;
    else html = results.map((r, i) => `<button class="result" data-r="${i}">${cover(r)}<div><div class="t">${esc(r.title)}</div><div class="m">${esc([r.author, r.publisher, r.year, r.pages ? r.pages + ' sf' : ''].filter(Boolean).join(' · '))}</div>${r.source ? `<div class="faint small">${esc(r.source)}</div>` : ''}</div></button>`).join('')
      + (busy ? `<div class="search-state" style="padding:12px"><div class="spinner" style="width:20px;height:20px"></div>Kitapçılarda aranıyor…</div>` : '');
    box.innerHTML = html + statusLine();
  };
  drawResults();
  let deb;
  input.addEventListener('input', () => {
    q = input.value.trim();
    clearTimeout(deb);
    if (q.length < 2) { state = 'idle'; gRes = []; sRes = []; drawResults(); return; }
    deb = setTimeout(() => {
      const my = ++searchSeq;
      state = 'loading'; gRes = []; sRes = []; gDone = false; sDone = !canStores(); gErr = false; storeStatus = {};
      drawResults();
      searchBooks(q).then(r => { if (my === searchSeq) gRes = r; }).catch(() => { if (my === searchSeq) gErr = true; })
        .finally(() => { if (my !== searchSeq) return; gDone = true; drawResults(); });
      if (canStores()) searchStores(q, st => { if (my === searchSeq) { storeStatus = st; drawResults(); } })
        .then(r => { if (my === searchSeq) sRes = r; }).catch(() => {})
        .finally(() => { if (my !== searchSeq) return; sDone = true; drawResults(); });
    }, 650);
  });
  input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); });
  setTimeout(() => input.focus(), 50);
  panel.addEventListener('click', e => {
    const r = e.target.closest('[data-r]');
    if (r) { openBookForm({ prefill: results[num(r.dataset.r)] }); return; }
    if (e.target.closest('[data-diag]')) { showDiag = !showDiag; drawResults(); return; }
    if (e.target.closest('[data-manual]')) openBookForm({ prefill: { title: q } });
  });
}

/* ---------- Kitap formu ---------- */
function resizeImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const W = 300, H = 450;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      const s = Math.max(W / img.width, H / img.height);
      const w = img.width * s, h = img.height * s;
      ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
    img.src = url;
  });
}
function distribute(b, fromPage, toPage, startK, endK) {
  const n = diffDays(startK, endK) + 1;
  const total = toPage - fromPage;
  if (n < 1 || total <= 0) return 0;
  const base = Math.floor(total / n), rem = total % n;
  let cur = fromPage, made = 0;
  for (let i = 0; i < n; i++) {
    const p = base + (i < rem ? 1 : 0);
    if (p <= 0) continue;
    S.entries.push({ id: uid(), bookId: b.id, bookTitle: b.title, date: addDays(startK, i), from: cur, to: cur + p, pages: p, minutes: 0, note: '', quote: '', auto: true, at: Date.now() + i });
    cur += p; made++;
  }
  return made;
}
function openBookForm({ bookId, prefill } = {}) {
  const editing = bookId ? S.books[bookId] : null;
  const t = todayKey();
  const f = editing ? {
    title: editing.title, author: editing.author || '', pages: editing.pages || '', cover: editing.cover || '',
    status: editing.status, start: editing.startedAt || t, end: editing.finishedAt || t, current: '', spread: false, country: bookCountry(editing), genres: [...(editing.genres || [])],
  } : {
    title: (prefill && prefill.title) || '', author: (prefill && prefill.author) || '', pages: (prefill && prefill.pages) || '',
    cover: (prefill && prefill.cover) || '', status: 'reading', start: t, end: t, current: '', spread: true,
    country: (prefill && prefill.author && S.authors[authorKey(prefill.author)]) || '', genres: [],
  };
  let error = '';
  const panel = openSheet('');
  const draw = () => {
    const statusSeg = `<div class="seg" style="margin-bottom:16px">${[['reading', 'Okuyorum'], ['want', 'Okunacak'], ['done', 'Bitirdim']].map(([v, l]) => `<button data-status="${v}" class="${f.status === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    let extra = '';
    if (f.status === 'reading') {
      if (!editing) {
        const cur = num(f.current);
        extra = `<div class="row">
          <div class="field"><label>Şu an kaçıncı sayfadasın?</label><input class="input" type="number" inputmode="numeric" min="0" name="current" value="${f.current}" placeholder="0 (yeni başlıyorum)"></div>
          <div class="field"><label>Ne zaman başladın?</label><input class="input" type="date" name="start" value="${f.start}" max="${t}"></div></div>
          <label class="check ${cur > 0 ? '' : 'hidden'}" data-spreadbox><input type="checkbox" name="spread" ${f.spread ? 'checked' : ''}><span><b>Bu <span data-spreadn>${cur}</span> sayfayı takvime dağıt</b><span class="hint">${f.start < t ? `${fmtDate(f.start)} ile dün arasındaki günlere eşit bölünür.` : 'Bugünkü okumaya yazılır.'} İşaretlemezsen sadece kaldığın sayfa kaydedilir.</span></span></label>`;
      } else {
        extra = `<div class="field"><label>Başlama tarihi</label><input class="input" type="date" name="start" value="${f.start}" max="${t}"></div>`;
      }
    } else if (f.status === 'done') {
      extra = `<div class="row">
        <div class="field"><label>Başlama tarihi</label><input class="input" type="date" name="start" value="${f.start}" max="${t}"></div>
        <div class="field"><label>Bitirme tarihi</label><input class="input" type="date" name="end" value="${f.end}" max="${t}"></div></div>
        ${!editing ? `<label class="check"><input type="checkbox" name="spread" ${f.spread ? 'checked' : ''}><span><b>Sayfaları bu günlere eşit dağıt</b><span class="hint">Takvimde bu tarihler arasında kitabın kapağı görünür.</span></span></label>` : ''}`;
    }
    panel.innerHTML = `${head(editing ? 'Kitabı düzenle' : 'Kitap ekle')}
      <div class="cover-edit">${cover({ title: f.title || 'Kitap', cover: f.cover }, 'lg')}
        <div class="acts">
          <label class="btn sm ghost filebtn">${icon('image', 18)}Kapak fotoğrafı<input type="file" accept="image/*" name="coverFile"></label>
          ${f.cover ? `<button class="btn sm ghost" data-rmcover>Kapağı kaldır</button>` : ''}
          ${!editing ? `<button class="linkbtn small" data-back>← Aramaya dön</button>` : ''}
        </div></div>
      <div class="field"><label>Kitap adı</label><input class="input" name="title" value="${esc(f.title)}" placeholder="Kitap adı"></div>
      <div class="row">
        <div class="field"><label>Yazar</label><input class="input" name="author" value="${esc(f.author)}" placeholder="Yazar"></div>
        <div class="field" style="flex:.6"><label>Sayfa sayısı</label><input class="input" type="number" inputmode="numeric" min="1" name="pages" value="${f.pages}" placeholder="Örn. 264"></div>
      </div>
      <div class="field"><span class="flabel">Türler</span>
        <div class="chips" style="margin-top:6px">${[...new Set([...GENRES, ...f.genres])].map(g => `<button class="chip ${f.genres.includes(g) ? 'on' : ''}" data-genre="${esc(g)}">${esc(g)}</button>`).join('')}</div>
        <input class="input" style="margin-top:8px;height:42px" name="genreNew" placeholder="Başka bir tür yaz ve Enter’a bas" autocomplete="off"></div>
      <div class="field"><label>Yazarın ülkesi <span class="faint">(özet için · boş bırakırsan bulmaya çalışırım)</span></label><input class="input" name="country" list="country-list" value="${esc(f.country)}" placeholder="Örn. Türkiye" autocomplete="off">
        <datalist id="country-list">${COUNTRY_NAMES.map(c => `<option value="${c}">`).join('')}</datalist></div>
      <span class="flabel">Durum</span>${statusSeg}
      ${extra}
      ${error ? `<div class="err">${error}</div>` : ''}
      <div class="panel-foot">${editing ? `<button class="btn danger icon" data-del aria-label="Kitabı sil">${icon('trash')}</button>` : ''}<button class="btn grow" data-save>${icon('check', 20)}${editing ? 'Kaydet' : 'Kitabı ekle'}</button></div>`;
  };
  draw();
  panel.addEventListener('input', e => {
    const n = e.target.name; if (!n || n === 'coverFile' || n === 'spread' || n === 'genreNew') return;
    f[n] = e.target.value;
    if (n === 'current') {
      const cur = num(f.current);
      const box = $('[data-spreadbox]', panel);
      if (box) { box.classList.toggle('hidden', !(cur > 0)); const b = $('[data-spreadn]', panel); if (b) b.textContent = cur; }
    }
  });
  panel.addEventListener('keydown', e => {
    if (e.target.name !== 'genreNew' || e.key !== 'Enter') return;
    e.preventDefault();
    const v = e.target.value.trim().replace(/\s+/g, ' ');
    if (v && !f.genres.includes(v)) f.genres.push(v.charAt(0).toLocaleUpperCase('tr') + v.slice(1));
    draw(); const el = $('[name=genreNew]', panel); if (el) el.focus();
  });
  panel.addEventListener('change', async e => {
    if (e.target.name === 'spread') { f.spread = e.target.checked; return; }
    if (e.target.name === 'start' || e.target.name === 'end') { f[e.target.name] = e.target.value; draw(); return; }
    if (e.target.name === 'coverFile' && e.target.files && e.target.files[0]) {
      try { f.cover = await resizeImage(e.target.files[0]); draw(); }
      catch (err) { toast('Fotoğraf açılamadı'); }
    }
  });
  panel.addEventListener('click', async e => {
    const s = e.target.closest('[data-status]');
    if (s) { f.status = s.dataset.status; error = ''; draw(); return; }
    const gb = e.target.closest('[data-genre]');
    if (gb) { const g = gb.dataset.genre; f.genres = f.genres.includes(g) ? f.genres.filter(x => x !== g) : [...f.genres, g]; gb.classList.toggle('on'); return; }
    if (e.target.closest('[data-rmcover]')) { f.cover = ''; draw(); return; }
    if (e.target.closest('[data-back]')) { openAddBook(); return; }
    if (e.target.closest('[data-del]')) { deleteBook(editing.id); return; }
    if (e.target.closest('[data-save]')) save_();
  });
  function fail(m) { error = m; draw(); const er = $('.err', panel); if (er) er.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  function save_() {
    const title = f.title.trim();
    const pages = num(f.pages);
    if (!title) return fail('Kitap adını yaz.');
    if (f.status !== 'want' && !pages) return fail('Sayfa sayısını gir; ilerleme ve tahminler buna göre hesaplanıyor.');
    if (!isKey(f.start) || f.start > t) return fail('Geçerli bir başlama tarihi seç.');
    if (f.status === 'done' && (!isKey(f.end) || f.end > t || f.end < f.start)) return fail('Bitirme tarihi, başlama tarihinden önce olamaz.');
    if (editing) {
      const b = editing;
      if (b.cover !== f.cover) delete b.tint;
      b.title = title; b.author = f.author.trim(); b.pages = pages || 0; b.cover = f.cover;
      if (b.status !== f.status) {
        if (f.status === 'done') b.finishedAt = f.end || t;
        else b.finishedAt = null;
        if (f.status === 'reading' && !b.startedAt) b.startedAt = f.start;
      }
      b.status = f.status;
      if (f.status !== 'want') b.startedAt = f.start;
      if (f.status === 'done') b.finishedAt = f.end;
      S.entries.forEach(e => { if (e.bookId === b.id) e.bookTitle = b.title; });
      b.genres = f.genres;
      setCountry(b, f.country);
      syncBook(b.id);
      save(); closeSheet(); render(); toast('Kitap güncellendi');
      return;
    }
    const cur = Math.min(num(f.current), pages || num(f.current));
    const b = { id: uid(), title, author: f.author.trim(), pages, cover: f.cover, status: f.status, addedAt: Date.now(), startedAt: null, finishedAt: null, basePage: 0, currentPage: 0 };
    S.books[b.id] = b;
    let msg = 'Kitap eklendi';
    if (f.status === 'reading') {
      b.startedAt = f.start;
      if (cur > 0) {
        if (f.spread) {
          const endK = f.start < t ? addDays(t, -1) : t;
          const n = distribute(b, 0, cur, f.start, endK);
          msg = `Kitap eklendi · ${cur} sayfa ${n} güne dağıtıldı`;
        } else b.basePage = cur;
      }
    } else if (f.status === 'done') {
      b.startedAt = f.start; b.finishedAt = f.end;
      if (f.spread) { const n = distribute(b, 0, pages, f.start, f.end); msg = `Kitap eklendi · ${n} güne dağıtıldı`; }
      else b.basePage = pages;
    }
    b.genres = f.genres;
    setCountry(b, f.country);
    if (!b.country && b.author) autoCountry(b);
    syncBook(b.id);
    save(); closeSheet();
    ui.booksTab = f.status;
    render(); toast(msg);
  }
}
async function deleteBook(id) {
  const b = S.books[id]; if (!b) return;
  const n = S.entries.filter(e => e.bookId === id).length;
  if (!await confirmBox(`“${esc(b.title)}” silinsin mi?${n ? `<br><span class="mute">Bu kitaba ait ${n} kayıt da silinecek.</span>` : ''}`, 'Sil', true)) return;
  delete S.books[id];
  S.entries = S.entries.filter(e => e.bookId !== id);
  if (timer && timer.bookId === id) { timer = null; saveTimer(); }
  save(); closeSheet(); render(); toast('Kitap silindi');
}

/* ---------- Kitap detayı ---------- */
function openBook(id) {
  const b = S.books[id];
  if (!b) { toast('Bu kitap silinmiş'); return; }
  const s = bookStats(b);
  const statusTxt = { reading: 'Okuyorum', want: 'Okunacak', done: 'Bitti' }[b.status];
  const dates = [];
  if (b.startedAt) dates.push(`Başlangıç: ${fmtDate(b.startedAt, true)}`);
  if (b.status === 'done' && b.finishedAt) dates.push(`Bitiş: ${fmtDate(b.finishedAt, true)}`);
  const es = s.es.slice().sort((a, c) => c.date.localeCompare(a.date) || (c.at || 0) - (a.at || 0));
  let kv = '';
  if (b.status === 'reading') {
    kv = `<div class="kv">
      <div><b>${s.left}</b><span>sayfa kaldı</span></div>
      <div><b>${s.perDay ? Math.round(s.perDay) : '–'}</b><span>günlük ort. sayfa</span></div>
      <div><b>${s.finishDate ? fmtDate(s.finishDate) : '–'}</b><span>tahmini bitiş</span></div>
      <div><b>${s.hoursLeft ? fmtHours(s.hoursLeft) : '–'}</b><span>tahmini kalan süre</span></div>
      <div><b>${s.speed ? Math.round(s.speed) : '–'}</b><span>sayfa / saat</span></div>
      <div><b>${s.days}</b><span>okuma günü</span></div></div>`;
  } else if (b.status === 'done') {
    const span = b.startedAt && b.finishedAt ? diffDays(b.startedAt, b.finishedAt) + 1 : s.days;
    kv = `<div class="kv">
      <div><b>${span || '–'}</b><span>günde bitti</span></div>
      <div><b>${s.minutes ? fmtMin(s.minutes) : '–'}</b><span>toplam süre</span></div>
      <div><b>${span && b.pages ? Math.round(b.pages / span) : '–'}</b><span>günlük ort. sayfa</span></div></div>`;
  }
  ensureTint(b);
  const panel = openSheet(`${head(statusTxt)}
    <div class="bk-hero" style="${b.tint ? `background:color-mix(in srgb, ${b.tint} 16%, transparent);border-radius:18px;padding:14px;margin:-4px -4px 18px` : ''}">${cover(b, 'lg')}
      <div style="flex:1;min-width:0"><h2>${esc(b.title)}</h2>
        ${b.author ? `<div class="mute">${esc(b.author)}</div>` : ''}
        <div class="mute small" style="margin-top:8px">${b.pages ? `${b.pages} sayfa` : ''}${dates.length ? ' · ' + dates.join(' · ') : ''}</div>
        ${b.status === 'reading' && b.pages ? `<div style="margin-top:12px" class="mute">Sayfa <b style="color:var(--ink)">${b.currentPage || 0}</b>/${b.pages} · %${s.pct}</div><div class="bar" style="margin-top:6px"><i style="width:${s.pct}%"></i></div>` : ''}
      </div></div>
    ${kv}
    ${b.status === 'done' ? `<div class="card" style="margin-bottom:14px">
      <div class="from-line" style="margin-bottom:6px"><b style="color:var(--ink)">Puanın</b>${starsInput(b)}</div>
      <textarea class="input" data-review="${b.id}" rows="3" placeholder="Bu kitap hakkında düşüncelerin…">${esc(b.review || '')}</textarea>
    </div>` : ''}
    ${(b.genres || []).length ? `<div class="chips" style="margin-bottom:14px">${b.genres.map(g => `<span class="chip">${esc(g)}</span>`).join('')}</div>` : ''}
    <div class="btn-row">
      ${b.status === 'done' ? `<button class="btn grow" data-act="bookCard" data-id="${b.id}">${icon('image', 20)}Kitap kartı</button>` : ''}
      ${b.status !== 'done' ? `<button class="btn grow" data-act="log" data-id="${b.id}">${icon('pencil', 20)}Kayıt gir</button>` : ''}
      ${b.status === 'reading' ? `<button class="btn soft" data-act="finishBook" data-id="${b.id}">${icon('check', 20)}Bitirdim</button>` : ''}
      ${b.status === 'want' ? `<button class="btn soft" data-act="startBook" data-id="${b.id}">${icon('bookOpen', 20)}Okumaya başla</button>` : ''}
      <button class="btn ghost" data-act="editBook" data-id="${b.id}">${icon('pencil', 18)}Düzenle</button>
      ${PR.list.filter(x => x.id !== PR.active).map(x => `<button class="btn ghost" data-act="copyBook" data-id="${b.id}" data-pid="${x.id}"><span class="avatar sm" style="--c:${x.color}">${esc((x.name || '?').charAt(0).toLocaleUpperCase('tr'))}</span>${esc(x.name || 'Diğer profil')}’e de ekle</button>`).join('')}
      <button class="btn danger" data-act="deleteBook" data-id="${b.id}" aria-label="Kitabı sil">${icon('trash', 18)}Sil</button>
    </div>
    ${es.length ? `<div class="section-label"><span>Kayıtlar</span><span>${s.pagesRead} sf${s.minutes ? ' · ' + fmtMin(s.minutes) : ''}</span></div>
      <div class="card">${es.map(e => entryRow(e, true, { del: true })).join('')}</div>` : ''}
  `);
  panel.dataset.book = id;
}
async function finishBook(id) {
  const b = S.books[id]; if (!b) return;
  if (!await confirmBox(`“${esc(b.title)}” bugün bitti olarak işaretlensin mi?<br><span class="mute small">Tarihi sonra “Düzenle”den değiştirebilirsin.</span>`, 'Bitirdim')) return;
  b.status = 'done'; b.finishedAt = todayKey(); b.startedAt = b.startedAt || todayKey();
  syncBook(id); save(); closeSheet(); render(); celebrate(b);
}
function startBook(id) {
  const b = S.books[id]; if (!b) return;
  b.status = 'reading'; b.startedAt = todayKey(); syncBook(id); save(); closeSheet(); render(); toast('Okuyorum listesine eklendi');
}

/* ---------- Sayaç ---------- */
function startTimer(bookId) {
  if (timer && timer.bookId !== bookId) {
    confirmBox('Başka bir kitap için açık bir sayaç var. Onu kapatıp bu kitap için başlatayım mı?', 'Başlat').then(ok => { if (ok) { timer = null; startTimer(bookId); } });
    return;
  }
  timer = { bookId, start: Date.now(), acc: 0, running: true };
  saveTimer(); render(); openTimer();
}
function openTimer() {
  if (!timer) return;
  const b = S.books[timer.bookId] || { title: 'Kitap' };
  const panel = openSheet('');
  const draw = () => {
    panel.innerHTML = `${head('Okuma sayacı')}
      <div class="entry" style="justify-content:center">${cover(b)}<div class="body" style="flex:none"><div class="t">${esc(b.title)}</div><div class="m">${esc(b.author || '')}</div></div></div>
      <div class="clock" data-clock>${fmtClock(timerMs())}</div>
      <div class="clock-sub">${timer.running ? 'Sayaç çalışıyor · uygulamayı kapatsan da sayar' : 'Duraklatıldı'}</div>
      <div class="btn-row">
        <button class="btn ghost grow" data-t="toggle">${icon(timer.running ? 'pause' : 'play', 20)}${timer.running ? 'Duraklat' : 'Devam et'}</button>
        <button class="btn grow" data-t="finish">${icon('check', 20)}Bitir ve kaydet</button>
      </div>
      <div style="text-align:center;margin-top:14px"><button class="linkbtn small" data-t="cancel" style="color:var(--danger)">Sayacı iptal et</button></div>`;
  };
  draw();
  panel.addEventListener('click', async e => {
    const a = e.target.closest('[data-t]'); if (!a || !timer) return;
    const k = a.dataset.t;
    if (k === 'toggle') {
      if (timer.running) { timer.acc += Date.now() - timer.start; timer.running = false; }
      else { timer.start = Date.now(); timer.running = true; }
      saveTimer(); draw(); render();
    } else if (k === 'finish') {
      if (timer.running) { timer.acc += Date.now() - timer.start; timer.running = false; saveTimer(); }
      const mins = Math.max(5, Math.round(timer.acc / 60000 / 5) * 5);
      render();
      openLog({ bookId: timer.bookId, minutes: mins, fromTimer: true });
    } else if (k === 'cancel') {
      if (await confirmBox('Sayaç iptal edilsin mi? Süre kaydedilmez.', 'İptal et', true)) { timer = null; saveTimer(); closeSheet(); render(); }
    }
  });
}

/* ---------- Yedek ---------- */
async function exportData(all) {
  let data, name;
  if (all) {
    save();
    const profiles = PR.list.map(x => ({ meta: x, data: x.id === PR.active ? S : (() => { try { return JSON.parse(localStorage.getItem(dataKey(x.id))); } catch (e) { return null; } })() })).filter(x => x.data);
    data = JSON.stringify({ app: 'okuma-gunlugum', kind: 'all-profiles', exportedAt: new Date().toISOString(), profiles }, null, 1);
    name = `okuma-gunlugum-tum-profiller-${todayKey()}.json`;
  } else {
    data = JSON.stringify({ app: 'okuma-gunlugum', exportedAt: new Date().toISOString(), ...S }, null, 1);
    name = `okuma-gunlugum-${norm(S.profile.name || 'yedek').replace(/ /g, '-')}-${todayKey()}.json`;
  }
  if (AB) {
    try { AB.saveBackup(name, data); } catch (e) { toast('Yedek oluşturulamadı'); }
    return; // sonuç window.onAndroidBackupSaved ile gelir
  }
  if (isNative) {
    try {
      const r = await plug('Filesystem').writeFile({ path: name, data, directory: 'CACHE', encoding: 'utf8' });
      try {
        await plug('Share').share({ title: 'Okuma Günlüğüm yedeği', files: [r.uri], dialogTitle: 'Yedeği kaydet ya da gönder' });
      } catch (e) {
        if (!/cancel/i.test(String(e && e.message))) throw e;
        return;
      }
    } catch (e) {
      toast('Yedek oluşturulamadı');
      return;
    }
  } else {
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  S.profile.lastBackup = todayKey();
  save(); render();
  toast(isNative ? 'Yedek hazır' : 'Yedek dosyası indirildi');
}
async function importData(file) {
  try {
    const d = JSON.parse(await file.text());
    if (d && d.kind === 'all-profiles' && Array.isArray(d.profiles)) {
      if (!await confirmBox(`Yedekte ${d.profiles.length} profil var (${d.profiles.map(x => esc(x.meta && x.meta.name || '?')).join(', ')}). Tablettteki tüm profillerin yerine yüklensin mi?`.replace('Tablettteki', 'Tabletteki'), 'Yükle')) return;
      for (const x of PR.list) { try { localStorage.removeItem(dataKey(x.id)); } catch (e) {} }
      PR = { list: [], active: '' };
      for (const x of d.profiles) {
        const meta = { id: x.meta && x.meta.id || 'p' + uid(), name: (x.meta && x.meta.name) || '', color: (x.meta && x.meta.color) || PCOLORS[PR.list.length % PCOLORS.length], pin: (x.meta && x.meta.pin) || '' };
        const nd = normalize(x.data); nd.profile.onboarded = true;
        localStorage.setItem(dataKey(meta.id), JSON.stringify(nd));
        PR.list.push(meta);
      }
      PR.active = PR.list[0].id; saveProfiles();
      LS = dataKey(PR.active); LS_TIMER = 'okuma-gunlugum:timer:' + PR.active;
      S = load(); render(); toast('Tüm profiller yüklendi');
      return;
    }
    if (!d || typeof d !== 'object' || !d.books || !Array.isArray(d.entries)) throw new Error('format');
    const nb = Object.keys(d.books).length;
    if (!await confirmBox(`Yedekte ${nb} kitap ve ${d.entries.length} kayıt var. Mevcut verilerin yerine yüklensin mi?`, 'Yükle')) return;
    S = normalize(d);
    S.profile.onboarded = true;
    save(); render(); toast('Yedek yüklendi');
  } catch (e) { toast('Bu dosya okunamadı'); }
}
async function wipe() {
  if (!await confirmBox('Tüm kitaplar, kayıtlar ve notlar silinsin mi? Bu geri alınamaz. Önce yedek almak isteyebilirsin.', 'Hepsini sil', true)) return;
  const prof = { ...S.profile };
  S = defaults(); S.profile = { ...S.profile, name: prof.name, dailyGoal: prof.dailyGoal, yearGoal: prof.yearGoal, theme: prof.theme, onboarded: true };
  timer = null; saveTimer(); save(); render(); toast('Tüm veriler silindi');
}

/* ---------- İlk açılış ---------- */
function onboarding() {
  const panel = openSheet(`<div class="panel-head">${logoSVG(52)}<h2>Okuma Günlüğüm’e hoş geldin</h2></div>
    <p class="mute" style="margin-top:-6px">Okuduğun sayfaları gir, gerisini uygulama hesaplasın. Önce birkaç küçük ayar:</p>
    <div class="field"><label>Adın</label><input class="input" name="name" placeholder="Adın" value="${esc(S.profile.name)}"></div>
    <div class="row">
      <div class="field"><label>${new Date().getFullYear()} için kaç kitap hedefliyorsun?</label><input class="input" type="number" inputmode="numeric" min="1" name="yearGoal" placeholder="Örn. 12"></div>
      <div class="field"><label>Günlük sayfa hedefi</label><input class="input" type="number" inputmode="numeric" min="1" name="dailyGoal" value="${S.profile.dailyGoal}"></div>
    </div>
    <div class="err hidden"></div>
    <div class="panel-foot"><button class="btn grow" data-go>Başla</button></div>`);
  $('#sheet .backdrop').removeAttribute('data-act');
  panel.addEventListener('click', e => {
    if (!e.target.closest('[data-go]')) return;
    const yg = num($('[name=yearGoal]', panel).value), dg = num($('[name=dailyGoal]', panel).value);
    const er = $('.err', panel);
    if (yg < 1) { er.textContent = 'Yıllık kitap hedefini yaz (sonra Ayarlar’dan değiştirebilirsin).'; er.classList.remove('hidden'); return; }
    S.profile.name = $('[name=name]', panel).value.trim();
    activeProfile().name = S.profile.name; saveProfiles();
    S.profile.yearGoal = yg;
    S.profile.dailyGoal = dg > 0 ? dg : 40;
    S.profile.onboarded = true;
    save(); closeSheet(); render();
    if (!booksArr().length) setTimeout(openAddBook, 250);
  });
}

/* ============ Profiller ============ */
const pinHash = (pin, id) => { let h = 5381; for (const ch of 'og:' + id + ':' + pin) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0; return h.toString(36); };
const initial = x => esc(((x && x.name) || '?').charAt(0).toLocaleUpperCase('tr'));
function loadOther(id) {
  if (id === PR.active) return S;
  try { const raw = localStorage.getItem(dataKey(id)); return raw ? normalize(JSON.parse(raw)) : null; } catch (e) { return null; }
}
function switchProfile(id, after) {
  if (!PR.list.some(p => p.id === id)) return;
  if (id !== PR.active) {
    save();
    PR.active = id; saveProfiles();
    LS = dataKey(id); LS_TIMER = 'okuma-gunlugum:timer:' + id;
    S = load();
    if (!S.profile.name) S.profile.name = activeProfile().name;
    timer = (() => { try { return JSON.parse(localStorage.getItem(LS_TIMER)) || null; } catch (e) { return null; } })();
    Object.assign(ui, { view: 'home', booksTab: 'reading', notesBook: 'all' });
    searchCache.clear(); storeCache.clear();
  }
  closeSheet();
  render(); window.scrollTo(0, 0);
  if (!S.profile.onboarded) onboarding();
  else toast(`Merhaba ${S.profile.name || activeProfile().name || ''} 👋`);
  setTimeout(pushReminders, 300);
  if (after) setTimeout(after, 50);
}
function askPin(x, ok) {
  if (!x.pin) return ok();
  const root = $('#confirm');
  root.innerHTML = `<div class="backdrop"></div><div class="panel" style="text-align:center">
    <span class="avatar lg" style="--c:${x.color};margin:0 auto 10px">${initial(x)}</span>
    <div style="font-size:18px;font-weight:600;margin-bottom:14px">${esc(x.name)} · PIN</div>
    <input class="input big" type="password" inputmode="numeric" maxlength="8" autocomplete="off" data-pin style="letter-spacing:.4em">
    <div class="err" data-pinerr style="margin-top:8px"></div>
    <div class="panel-foot"><button class="btn ghost grow" data-c="0">Vazgeç</button><button class="btn grow" data-c="1">Aç</button></div></div>`;
  root.classList.add('open');
  const inp = $('[data-pin]', root); setTimeout(() => inp.focus(), 50);
  const close = () => { root.classList.remove('open'); root.innerHTML = ''; root.onclick = null; };
  const tryIt = () => { if (pinHash(inp.value, x.id) === x.pin) { close(); ok(); } else { $('[data-pinerr]', root).textContent = 'PIN yanlış'; inp.value = ''; inp.focus(); } };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') tryIt(); });
  root.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; if (b.dataset.c === '1') tryIt(); else close(); };
}
function openProfilePicker(closable) {
  const panel = openSheet(`<div class="panel-head">${logoSVG(44)}<h2>Kim okuyor?</h2>${closable ? `<button class="xbtn" data-act="closeSheet" aria-label="Kapat">${icon('x', 20)}</button>` : ''}</div>
    <div class="ptiles">${PR.list.map(x => `<button class="ptile ${x.id === PR.active ? 'on' : ''}" data-act="switchTo" data-pid="${x.id}">
      <span class="avatar xl" style="--c:${x.color}">${initial(x)}</span><span class="pn">${esc(x.name || 'İsimsiz')}${x.pin ? ' 🔒' : ''}</span></button>`).join('')}
      <button class="ptile" data-act="addProfile"><span class="avatar xl add">${icon('plus', 34)}</span><span class="pn mute">Profil ekle</span></button></div>`);
  if (!closable) $('#sheet .backdrop').removeAttribute('data-act');
  return panel;
}
function openNewProfile() {
  let color = PCOLORS.find(c => !PR.list.some(x => x.color === c)) || PCOLORS[PR.list.length % PCOLORS.length];
  const panel = openSheet('');
  const draw = () => {
    panel.innerHTML = `${head('Yeni profil')}
      <div class="field"><label>Adı</label><input class="input" name="pname" placeholder="Örn. Ayşe" autocomplete="off"></div>
      <span class="flabel">Rengi</span>
      <div class="chips" style="margin:8px 0 18px">${PCOLORS.map(c => `<button class="avatar" data-col="${c}" style="--c:${c};${c === color ? 'outline:3px solid var(--ink);outline-offset:2px' : ''}"></button>`).join('')}</div>
      <div class="err hidden"></div>
      <div class="panel-foot"><button class="btn grow" data-make>${icon('check', 20)}Profili oluştur</button></div>`;
  };
  draw();
  panel.addEventListener('click', e => {
    const c = e.target.closest('[data-col]');
    if (c) { const v = $('[name=pname]', panel).value; color = c.dataset.col; draw(); $('[name=pname]', panel).value = v; return; }
    if (!e.target.closest('[data-make]')) return;
    const name = $('[name=pname]', panel).value.trim();
    if (!name) { const er = $('.err', panel); er.textContent = 'Bir ad yaz.'; er.classList.remove('hidden'); return; }
    const x = { id: 'p' + uid(), name, color, pin: '' };
    const d = defaults(); d.profile.name = name;
    try { localStorage.setItem(dataKey(x.id), JSON.stringify(d)); } catch (err) { toast('Profil oluşturulamadı: depolama dolu'); return; }
    PR.list.push(x); saveProfiles();
    switchProfile(x.id);
  });
  setTimeout(() => { const i = $('[name=pname]', panel); if (i) i.focus(); }, 50);
}
function openPinSetup() {
  const x = activeProfile();
  const panel = openSheet(`${head(x.pin ? 'PIN’i değiştir' : 'PIN koy')}
    <p class="mute" style="margin-top:-6px">Profiline girerken sorulur. Basit bir kilittir; tableti kullanan biri verilere başka yollarla yine ulaşabilir.</p>
    <div class="row"><div class="field"><label>Yeni PIN (4–8 rakam)</label><input class="input big" type="password" inputmode="numeric" maxlength="8" name="p1"></div>
    <div class="field"><label>Tekrar</label><input class="input big" type="password" inputmode="numeric" maxlength="8" name="p2"></div></div>
    <div class="err hidden"></div>
    <div class="panel-foot"><button class="btn grow" data-ok>${icon('check', 20)}Kaydet</button></div>`);
  panel.addEventListener('click', e => {
    if (!e.target.closest('[data-ok]')) return;
    const a = $('[name=p1]', panel).value, b = $('[name=p2]', panel).value, er = $('.err', panel);
    if (!/^\d{4,8}$/.test(a)) { er.textContent = 'PIN 4–8 rakamdan oluşmalı.'; er.classList.remove('hidden'); return; }
    if (a !== b) { er.textContent = 'İki PIN aynı değil.'; er.classList.remove('hidden'); return; }
    x.pin = pinHash(a, x.id); saveProfiles(); closeSheet(); render(); toast('PIN kaydedildi');
  });
}
async function deleteProfile(pid) {
  const x = PR.list.find(p => p.id === pid); if (!x || pid === PR.active) return;
  const d = loadOther(pid);
  const n = d ? Object.keys(d.books).length : 0;
  if (!await confirmBox(`“${esc(x.name)}” profili ve içindeki ${n} kitap, tüm kayıtları silinsin mi? Bu geri alınamaz.`, 'Profili sil', true)) return;
  try { localStorage.removeItem(dataKey(pid)); localStorage.removeItem('okuma-gunlugum:timer:' + pid); } catch (e) {}
  PR.list = PR.list.filter(p => p.id !== pid); saveProfiles();
  try { AB && AB.removeReminder && AB.removeReminder(pid); } catch (e) {}
  render(); toast('Profil silindi');
}
function profilesCard() {
  const me = activeProfile();
  return `<div class="card">
    <div class="goal-head" style="margin-bottom:6px"><span class="avatar" style="--c:${me.color}">${initial(me)}</span><h3>Profiller</h3><button class="btn sm ghost" data-act="addProfile">${icon('plus', 16)}Profil ekle</button></div>
    ${PR.list.map(x => `<div class="set-row"><div style="display:flex;gap:12px;align-items:center"><span class="avatar sm" style="--c:${x.color}">${initial(x)}</span><div><b>${esc(x.name || 'İsimsiz')}</b>${x.id === PR.active ? ' <span class="tag">sen</span>' : ''}${x.pin ? ' 🔒' : ''}</div></div>
      ${x.id === PR.active ? '' : `<div style="display:flex;gap:8px"><button class="btn sm ghost" data-act="switchTo" data-pid="${x.id}">Geç</button><button class="btn sm danger" data-act="delProfile" data-pid="${x.id}">Sil</button></div>`}</div>`).join('')}
    <div class="set-row"><span>Rengin</span><div class="chips">${PCOLORS.map(c => `<button class="avatar sm" data-act="profColor" data-c="${c}" style="--c:${c};${c === me.color ? 'outline:3px solid var(--ink);outline-offset:2px' : ''}" aria-label="Renk"></button>`).join('')}</div></div>
    <div class="set-row"><div><b>PIN</b><div class="mute small">${me.pin ? 'Profiline girerken PIN soruluyor.' : 'İstersen profiline girerken PIN sorulsun.'}</div></div>
      <div style="display:flex;gap:8px">${me.pin ? `<button class="btn sm ghost" data-act="clearPin">Kaldır</button>` : ''}<button class="btn sm" data-act="setPin">${me.pin ? 'Değiştir' : 'PIN koy'}</button></div></div>
  </div>`;
}
function copyBookTo(pid, bookId) {
  const b = S.books[bookId], x = PR.list.find(p => p.id === pid);
  if (!b || !x) return;
  const d = loadOther(pid);
  if (!d) { toast('Profil açılamadı'); return; }
  const dup = Object.values(d.books).find(o => norm(o.title) === norm(b.title) && authorKey(o.author) === authorKey(b.author));
  if (dup) { toast(`Bu kitap ${x.name} profilinde zaten var`); return; }
  const id = uid();
  d.books[id] = { id, title: b.title, author: b.author || '', pages: b.pages || 0, cover: b.cover || '', country: bookCountry(b), status: 'want', addedAt: Date.now(), startedAt: null, finishedAt: null, basePage: 0, currentPage: 0 };
  if (b.author && bookCountry(b)) d.authors[authorKey(b.author)] = bookCountry(b);
  try { localStorage.setItem(dataKey(pid), JSON.stringify(d)); } catch (e) { toast('Kaydedilemedi: depolama dolu'); return; }
  toast(`${x.name} profilinin okunacaklar listesine eklendi`);
}
function quickStats(D, startK, endK) {
  const es = D.entries.filter(e => e.date >= startK && e.date <= endK);
  const days = new Set(es.filter(e => e.pages > 0 || e.minutes > 0).map(e => e.date));
  const finished = Object.values(D.books).filter(b => b.status === 'done' && b.finishedAt && b.finishedAt >= startK && b.finishedAt <= endK);
  // güncel seri
  const all = new Set(D.entries.filter(e => e.pages > 0 || e.minutes > 0).map(e => e.date));
  let k = todayKey(); if (!all.has(k)) k = addDays(k, -1);
  let st = 0; while (all.has(k)) { st++; k = addDays(k, -1); }
  return { pages: sumPages(es), minutes: sumMin(es), days: days.size, finished, streak: st };
}
function togetherCard(per) {
  const rows = PR.list.map(x => ({ x, d: loadOther(x.id) })).filter(r => r.d).map(r => ({ ...r, s: quickStats(r.d, per.startK, per.endK) }));
  const max = Math.max(1, ...rows.map(r => r.s.pages));
  const lead = rows.slice().sort((a, b) => b.s.pages - a.s.pages)[0];
  return `<div class="card" style="margin-bottom:14px">
    <div class="goal-head" style="margin-bottom:10px">${icon('chart', 24, 1.6)}<h3>Birlikte</h3><span class="mute small">${per.label}</span></div>
    ${rows.map(r => `<div class="trow">
      <span class="avatar" style="--c:${r.x.color}">${initial(r.x)}</span>
      <div class="tb"><div class="tn"><b>${esc(r.x.name || 'İsimsiz')}</b>${lead && lead.s.pages > 0 && r === lead && rows.length > 1 ? ' 🏆' : ''}<span class="mute small">${fmt(r.s.pages)} sf · ${r.s.days} gün · ${r.s.finished.length} kitap${r.s.streak ? ` · 🔥 ${r.s.streak}` : ''}</span></div>
        <div class="bar"><i style="width:${r.s.pages / max * 100}%;background:${r.x.color}"></i></div>
        ${r.s.finished.length ? `<div class="tcov">${r.s.finished.slice(0, 8).map(b => cover(b)).join('')}</div>` : ''}</div>
    </div>`).join('')}
  </div>`;
}

/* ============ Türler, puan, kapak rengi ============ */
const GENRES = ['Roman', 'Öykü', 'Şiir', 'Deneme', 'Tarih', 'Biyografi', 'Anı', 'Felsefe', 'Psikoloji', 'Bilim', 'Bilimkurgu', 'Fantastik', 'Polisiye', 'Klasik', 'Kişisel gelişim', 'Siyaset', 'Gezi', 'Çizgi roman'];
function starsInput(b) {
  const r = b.rating || 0;
  return `<span class="stars" data-stars="${b.id}">${[1, 2, 3, 4, 5].map(v => `<button class="star ${v <= r ? 'on' : ''}" data-act="rate" data-id="${b.id}" data-v="${v}" aria-label="${v} yıldız">★</button>`).join('')}</span>`;
}
const starsText = r => r ? '★'.repeat(r) + '☆'.repeat(5 - r) : '';
const tintStyle = b => b && b.tint ? `background:color-mix(in srgb, ${b.tint} 12%, var(--card));border-color:color-mix(in srgb, ${b.tint} 35%, var(--line))` : '';
const imgCache = new Map();
window.__imgDone = (id, data) => { const r = imgWaiting[id]; if (r) { delete imgWaiting[id]; r(data || null); } };
const imgWaiting = {};
function imageData(url) {
  if (!url) return Promise.resolve(null);
  if (url.startsWith('data:')) return Promise.resolve(url);
  if (imgCache.has(url)) return imgCache.get(url);
  const pr = new Promise(res => {
    if (AB && AB.fetchImage) {
      const id = uid(); imgWaiting[id] = res;
      setTimeout(() => { if (imgWaiting[id]) { delete imgWaiting[id]; res(null); } }, 15000);
      try { AB.fetchImage(id, url); } catch (e) { delete imgWaiting[id]; res(null); }
    } else {
      fetch(url).then(r => r.ok ? r.blob() : null).then(bl => {
        if (!bl) return res(null);
        const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => res(null); fr.readAsDataURL(bl);
      }).catch(() => res(null));
    }
  });
  imgCache.set(url, pr);
  return pr;
}
function loadImg(src) {
  return new Promise(res => { if (!src) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
}
const tintTried = new Set();
async function ensureTint(b) {
  if (!b || b.tint || !b.cover || tintTried.has(b.id)) return;
  tintTried.add(b.id);
  const im = await loadImg(await imageData(b.cover));
  if (!im) return;
  try {
    const c = document.createElement('canvas'); c.width = 24; c.height = 36;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0, 24, 36);
    const d = x.getImageData(0, 0, 24, 36).data;
    let r = 0, g = 0, bl = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) {
      const R = d[i], G = d[i + 1], B = d[i + 2], mx = Math.max(R, G, B), mn = Math.min(R, G, B);
      const sat = mx ? (mx - mn) / mx : 0, w = 0.25 + sat * 2;
      if (mx < 25 || mn > 235) continue;
      r += R * w; g += G * w; bl += B * w; n += w;
    }
    if (!n) return;
    r /= n; g /= n; bl /= n;
    const mx = Math.max(r, g, bl) / 255, mn = Math.min(r, g, bl) / 255, l = (mx + mn) / 2;
    let h = 0, sat = 0;
    if (mx !== mn) {
      const dd = mx - mn; sat = l > .5 ? dd / (2 - mx - mn) : dd / (mx + mn);
      const R = r / 255, G = g / 255, B = bl / 255;
      h = mx === R ? (G - B) / dd + (G < B ? 6 : 0) : mx === G ? (B - R) / dd + 2 : (R - G) / dd + 4; h *= 60;
    }
    b.tint = `hsl(${Math.round(h)} ${Math.round(Math.min(65, Math.max(28, sat * 100)))}% 45%)`;
    save();
    if (!$('#sheet').classList.contains('open')) render();
  } catch (e) {}
}

/* ============ Günün alıntısı ============ */
function quoteOfDay() {
  const qs = S.entries.filter(e => e.quote && e.quote.trim());
  if (!qs.length) return '';
  const t = todayKey(); let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const e = qs[h % qs.length], b = bookOf(e);
  return `<div class="card qod"><div class="mute small" style="letter-spacing:.12em;text-transform:uppercase;margin-bottom:8px">Günün alıntısı</div>
    <div class="qtext">“${esc(e.quote)}”</div><div class="mute small" style="margin-top:8px">— ${esc(b.title)}${b.author ? ', ' + esc(latinize(b.author.split(',')[0])) : ''}</div></div>`;
}

/* ============ Rozetler ============ */
const BADGES = [
  ['first-entry', '✏️', 'İlk kayıt', 'İlk okuma kaydını girdin', x => x.entries > 0],
  ['first-book', '📗', 'İlk kitap', 'İlk kitabını bitirdin', x => x.done >= 1],
  ['books-5', '📚', '5 kitap', '5 kitap bitirdin', x => x.done >= 5],
  ['books-10', '🏛️', '10 kitap', '10 kitap bitirdin', x => x.done >= 10],
  ['books-25', '🎓', '25 kitap', '25 kitap bitirdin', x => x.done >= 25],
  ['books-50', '👑', '50 kitap', '50 kitap bitirdin', x => x.done >= 50],
  ['day-100', '💯', '100 sayfalık gün', 'Bir günde 100 sayfa okudun', x => x.maxDay >= 100],
  ['streak-7', '🔥', '7 günlük seri', '7 gün üst üste okudun', x => x.longest >= 7],
  ['streak-30', '🌋', '30 günlük seri', '30 gün üst üste okudun', x => x.longest >= 30],
  ['streak-100', '☄️', '100 günlük seri', '100 gün üst üste okudun', x => x.longest >= 100],
  ['pages-1000', '📄', '1.000 sayfa', 'Toplam 1.000 sayfa okudun', x => x.pages >= 1000],
  ['pages-5000', '📜', '5.000 sayfa', 'Toplam 5.000 sayfa okudun', x => x.pages >= 5000],
  ['pages-10000', '🗻', '10.000 sayfa', 'Toplam 10.000 sayfa okudun', x => x.pages >= 10000],
  ['countries-5', '🌍', 'Dünya turu', '5 farklı ülkeden yazar okudun', x => x.countries >= 5],
  ['countries-10', '🗺️', 'Pasaport dolu', '10 farklı ülkeden yazar okudun', x => x.countries >= 10],
  ['genres-5', '🧭', 'Tür kâşifi', '5 farklı türde kitap okudun', x => x.genres >= 5],
  ['quotes-10', '🖋️', 'Alıntı avcısı', '10 alıntı kaydettin', x => x.quotes >= 10],
  ['thick', '🧱', 'Kalın kitap', '500 sayfadan uzun bir kitap bitirdin', x => x.thick],
  ['fast', '⚡', 'Bir solukta', '200+ sayfalık bir kitabı 7 günde bitirdin', x => x.fast],
  ['year-goal', '🏆', 'Yıllık hedef', 'Bu yılın kitap hedefine ulaştın', x => x.yearGoal],
  ['reviewer', '⭐', 'Eleştirmen', '5 kitaba puan verdin', x => x.rated >= 5],
];
function badgeStats() {
  const map = entriesByDate();
  const days = Object.keys(map).filter(k => countsAsRead(map[k])).sort();
  let longest = 0, run = 0, prev = null;
  for (const k of days) { run = prev && diffDays(prev, k) === 1 ? run + 1 : 1; longest = Math.max(longest, run); prev = k; }
  const done = booksArr().filter(b => b.status === 'done');
  const y = String(new Date().getFullYear());
  return {
    entries: S.entries.length, done: done.length, longest, pages: sumPages(S.entries),
    maxDay: Math.max(0, ...Object.values(map).map(sumPages)),
    countries: new Set(booksArr().filter(b => b.status !== 'want').map(bookCountry).filter(Boolean)).size,
    genres: new Set(booksArr().filter(b => b.status !== 'want').flatMap(b => b.genres || [])).size,
    quotes: S.entries.filter(e => e.quote).length,
    thick: done.some(b => (b.pages || 0) >= 500),
    fast: done.some(b => (b.pages || 0) >= 200 && b.startedAt && b.finishedAt && diffDays(b.startedAt, b.finishedAt) < 7),
    yearGoal: done.filter(b => (b.finishedAt || '').startsWith(y)).length >= (S.profile.yearGoal || 12),
    rated: done.filter(b => b.rating).length,
  };
}
function checkBadges() {
  const x = badgeStats();
  const first = !S.profile.badges;
  const got = S.profile.badges || {};
  const fresh = [];
  for (const [id, e, name] of BADGES) if (!got[id] && BADGES.find(b => b[0] === id)[4](x)) { got[id] = todayKey(); fresh.push(`${e} ${name}`); }
  if (first || fresh.length) {
    S.profile.badges = got;
    try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {}
    if (!first && fresh.length) {
      setTimeout(() => toast(`🏅 Yeni rozet: ${fresh.join(', ')}`), 900);
      notifyGoal('Yeni rozet kazandın 🏅', fresh.join(', '));
    }
  }
}
function badgesCard() {
  const got = S.profile.badges || {};
  const n = BADGES.filter(b => got[b[0]]).length;
  return `<div class="card"><div class="goal-head" style="margin-bottom:12px">${icon('target', 24, 1.6)}<h3>Rozetler</h3><span class="mute small">${n} / ${BADGES.length}</span></div>
    <div class="badges">${BADGES.map(([id, e, name, desc]) => `<div class="badge ${got[id] ? 'on' : ''}" title="${esc(desc)}"><span class="be">${e}</span><b>${esc(name)}</b><span class="bd">${got[id] ? fmtDate(got[id], true) : esc(desc)}</span></div>`).join('')}</div></div>`;
}

/* ============ Özet ekleri: favoriler, türler ============ */
function summaryExtras(st, per) {
  const fav = st.books.filter(b => b.rating >= 4).sort((a, b) => b.rating - a.rating || (b.finishedAt || '').localeCompare(a.finishedAt || ''));
  const gc = {};
  for (const b of st.books) for (const g of (b.genres || [])) gc[g] = (gc[g] || 0) + 1;
  const gs = Object.entries(gc).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const maxG = Math.max(1, ...gs.map(x => x[1]));
  const noGenre = st.books.filter(b => !(b.genres || []).length);
  let h = '';
  if (st.books.some(b => b.status === 'done')) {
    h += `<div class="card"><div class="goal-head" style="margin-bottom:12px"><span style="color:var(--flame);font-size:22px">★</span><h3>En sevdiğin kitaplar</h3></div>
      ${fav.length ? `<div class="favs">${fav.slice(0, 6).map(b => `<button class="fav" data-act="book" data-id="${b.id}">${cover(b)}<span class="fs">${starsText(b.rating)}</span><span class="ft">${esc(b.title)}</span></button>`).join('')}</div>`
        : `<div class="mute small">Bitirdiğin kitaplara puan verince en sevdiklerin burada çıkacak. Kitabın sayfasından yıldızlara dokunman yeterli.</div>`}</div>`;
  }
  if (st.books.length) {
    h += `<div class="card"><div class="goal-head" style="margin-bottom:10px">${icon('book', 24, 1.6)}<h3>Türler</h3></div>
      ${gs.map(([g, n]) => `<div class="crow"><span class="cf" style="font-size:16px">•</span><span class="cn">${esc(g)}</span><div class="bar"><i style="width:${n / maxG * 100}%;background:var(--flame)"></i></div><b>${n}</b></div>`).join('')}
      ${noGenre.length ? `<div class="mute small" style="margin-top:10px">Türü girilmemiş: ${noGenre.map(b => `<button class="linkbtn small" data-act="setCountry" data-id="${b.id}">${esc(b.title)}</button>`).join(', ')}</div>` : ''}</div>`;
  }
  return h;
}

/* ============ Kutlama ============ */
function confettiHTML() {
  const cols = ['#f0a35b', '#4a6fc9', '#3f9b6b', '#d0607a', '#8a5cc7', '#f3d36b'];
  let h = '';
  for (let i = 0; i < 70; i++) {
    const l = Math.random() * 100, d = 1.6 + Math.random() * 1.8, dl = Math.random() * .6, r = Math.random() * 360, w = 6 + Math.random() * 6;
    h += `<i style="left:${l}%;background:${cols[i % cols.length]};width:${w}px;height:${w * 1.6}px;animation-duration:${d}s;animation-delay:${dl}s;transform:rotate(${r}deg)"></i>`;
  }
  return `<div class="confetti" aria-hidden="true">${h}</div>`;
}
function openCelebration(b) {
  const s = bookStats(b);
  const span = b.startedAt && b.finishedAt ? diffDays(b.startedAt, b.finishedAt) + 1 : s.days;
  const y = new Date().getFullYear(), n = finishedInYear(y).length, g = S.profile.yearGoal || 12;
  const panel = openSheet(`${confettiHTML()}
    <div style="text-align:center">
      <div style="display:inline-block;width:150px;margin:6px auto 14px">${cover(b, 'lg').replace('class="cover', 'style="width:150px;height:225px" class="cover')}</div>
      <div class="mute small" style="letter-spacing:.14em;text-transform:uppercase">Tebrikler, bitirdin</div>
      <h2 style="font-family:var(--serif);font-weight:600;font-size:28px;margin:6px 0 2px">${esc(b.title)}</h2>
      ${b.author ? `<div class="mute">${esc(b.author)}</div>` : ''}
      <div class="kv" style="margin:16px 0">
        <div><b>${b.pages || s.pagesRead || '–'}</b><span>sayfa</span></div>
        <div><b>${span || '–'}</b><span>günde</span></div>
        <div><b>${n}/${g}</b><span>${y} hedefi</span></div>
      </div>
      <div style="margin-bottom:10px">${starsInput(b)}</div>
      <textarea class="input" data-review="${b.id}" rows="3" placeholder="Kitap hakkında birkaç cümle… (isteğe bağlı)">${esc(b.review || '')}</textarea>
      ${!(b.genres || []).length ? `<div class="chips" style="margin-top:12px;justify-content:center">${GENRES.slice(0, 12).map(x => `<button class="chip" data-cgenre="${esc(x)}">${esc(x)}</button>`).join('')}</div><div class="faint small" style="margin-top:6px">Türünü seç, özetinde görünsün</div>` : ''}
    </div>
    <div class="panel-foot"><button class="btn ghost grow" data-act="celebrateClose">Kapat</button><button class="btn grow" data-act="bookCard" data-id="${b.id}">${icon('image', 20)}Kitap kartını oluştur</button></div>`);
  panel.addEventListener('click', e => {
    const c = e.target.closest('[data-cgenre]');
    if (!c) return;
    const gname = c.dataset.cgenre; b.genres = b.genres || [];
    if (b.genres.includes(gname)) b.genres = b.genres.filter(x => x !== gname); else b.genres.push(gname);
    c.classList.toggle('on'); save();
  });
}

/* ============ Paylaşılabilir kartlar (canvas) ============ */
let currentCard = null;
window.__shareDone = (ok, where) => toast(ok ? (where === 'gallery' ? 'Resim galeriye kaydedildi (Resimler › Okuma Günlüğüm)' : 'Resim kaydedildi') : 'Resim kaydedilemedi');
async function fontsReady() {
  try { await Promise.all(['600 60px Fraunces', 'italic 500 40px Fraunces', '400 60px Fraunces', '600 30px Inter', '400 30px Inter'].map(f => document.fonts.load(f))); } catch (e) {}
}
const SERIF_C = 'Fraunces, Georgia, serif', SANS_C = 'Inter, system-ui, sans-serif';
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function spaced(ctx, txt, sp) { try { ctx.letterSpacing = sp + 'px'; } catch (e) {} return txt; }
function wrap(ctx, text, maxW, maxLines) {
  const words = String(text || '').split(/\s+/); const lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { lines.length = maxLines; let l = lines[maxLines - 1]; while (ctx.measureText(l + '…').width > maxW && l.length) l = l.slice(0, -1); lines[maxLines - 1] = l + '…'; }
  return lines;
}
async function drawCover(ctx, b, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
  rr(ctx, x, y, w, h, 10); ctx.fillStyle = `hsl(${hue(b.title || '')} 40% 40%)`; ctx.fill();
  ctx.restore();
  const im = await loadImg(await imageData(b.cover));
  ctx.save(); rr(ctx, x, y, w, h, 10); ctx.clip();
  if (im) {
    const s = Math.max(w / im.width, h / im.height), iw = im.width * s, ih = im.height * s;
    ctx.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  } else {
    ctx.fillStyle = '#fff'; ctx.font = `600 ${Math.round(w / 8)}px ${SERIF_C}`; spaced(ctx, '', 0); ctx.textAlign = 'left';
    wrap(ctx, b.title, w - 24, 5).forEach((l, i) => ctx.fillText(l, x + 12, y + 20 + w / 8 + i * w / 7));
  }
  ctx.restore();
}
function drawLogoMark(ctx, cx, y, size) {
  const s = size / 100, x0 = cx - size / 2;
  ctx.save(); ctx.translate(x0, y); ctx.scale(s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff';
  ctx.globalAlpha = .35; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(33, 16.5); ctx.lineTo(75, 16.5); ctx.lineTo(75, 74.5); ctx.stroke();
  ctx.globalAlpha = .6; ctx.beginPath(); ctx.moveTo(30, 19.5); ctx.lineTo(72, 19.5); ctx.lineTo(72, 79.5); ctx.stroke();
  ctx.globalAlpha = 1; ctx.lineWidth = 3.6; rr(ctx, 25, 22.5, 44, 62, 3); ctx.stroke();
  ctx.lineCap = 'square'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(40.5, 54); ctx.lineTo(47, 49); ctx.lineTo(47, 71.5); ctx.stroke();
  ctx.fillStyle = '#f0a35b'; ctx.beginPath(); ctx.moveTo(55, 18.5); ctx.lineTo(64, 18.5); ctx.lineTo(64, 44.5); ctx.lineTo(59.5, 40.5); ctx.lineTo(55, 44.5); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function cardFrame(ctx, W, H, bg) {
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W * .3, H * .1, 50, W * .5, H * .4, H);
  g.addColorStop(0, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(0,0,0,.18)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 2; ctx.strokeRect(44, 44, W - 88, H - 88);
}
function cardFooter(ctx, W, H) {
  ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = `600 30px ${SANS_C}`;
  const t = spaced(ctx, 'OKUMA GÜNLÜĞÜM', 9); const tw = ctx.measureText(t).width;
  const total = 70 + 18 + tw, x = (W - total) / 2;
  drawLogoMark(ctx, x + 35, H - 150, 70);
  ctx.fillText(t, x + 88, H - 104);
  spaced(ctx, '', 0);
}
function statCols(ctx, W, y, cols) {
  const cw = (W - 220) / cols.length;
  cols.forEach(([v, l, accent], i) => {
    const cx = 110 + cw * i + cw / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = accent ? '#f0a35b' : '#f4f1ea'; ctx.font = `600 92px ${SERIF_C}`; spaced(ctx, '', 0);
    ctx.fillText(v, cx, y);
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = `600 24px ${SANS_C}`;
    ctx.fillText(spaced(ctx, l, 6), cx, y + 56); spaced(ctx, '', 0);
    if (i) { ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(110 + cw * i, y - 80); ctx.lineTo(110 + cw * i, y + 40); ctx.stroke(); }
  });
}
async function renderCollectionCard({ kicker, big, small, label, books, genre, stats, emptyText }) {
  await fontsReady();
  const W = 1080, per = books.length > 8 ? 5 : 4, cw = per === 5 ? 160 : 200, ch = cw * 1.5, gap = per === 5 ? 26 : 32;
  const rows = Math.max(1, Math.ceil(Math.min(books.length, per * 3) / per));
  const H = 470 + rows * (ch + 44) + (genre ? 110 : 0) + 500;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
  cardFrame(ctx, W, H, '#1f2b4a');
  ctx.textAlign = 'left'; ctx.fillStyle = '#f0a35b'; ctx.font = `600 30px ${SANS_C}`; ctx.fillText(spaced(ctx, kicker, 10), 110, 170); spaced(ctx, '', 0);
  ctx.fillStyle = '#f4f1ea'; ctx.font = `600 120px ${SERIF_C}`; ctx.fillText(big, 106, 300);
  if (small) { const bw = ctx.measureText(big + ' ').width; ctx.fillStyle = 'rgba(244,241,234,.5)'; ctx.font = `400 120px ${SERIF_C}`; ctx.fillText(small, 106 + bw, 300); }
  ctx.strokeStyle = 'rgba(240,163,91,.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(110, 350); ctx.lineTo(W - 110, 350); ctx.stroke();
  ctx.font = `600 26px ${SANS_C}`; ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.textAlign = 'center';
  const lt = spaced(ctx, label, 7); ctx.fillText(lt, W / 2, 420); const lw = ctx.measureText(lt).width; spaced(ctx, '', 0);
  ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(110, 411); ctx.lineTo(W / 2 - lw / 2 - 26, 411); ctx.moveTo(W / 2 + lw / 2 + 26, 411); ctx.lineTo(W - 110, 411); ctx.stroke();
  let y = 470;
  if (!books.length) {
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = `italic 500 40px ${SERIF_C}`; ctx.fillText(emptyText || '', W / 2, y + ch / 2);
  }
  const shown = books.slice(0, per * 3);
  for (let r = 0; r < rows; r++) {
    const row = shown.slice(r * per, r * per + per);
    const rw = row.length * cw + (row.length - 1) * gap; let x = (W - rw) / 2;
    for (const b of row) { await drawCover(ctx, b, x, y, cw, ch); x += cw + gap; }
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(130, y + ch + 14); ctx.lineTo(W - 130, y + ch + 14); ctx.stroke();
    y += ch + 44;
  }
  if (books.length > shown.length) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.font = `600 26px ${SANS_C}`; ctx.textAlign = 'center'; ctx.fillText(`+${books.length - shown.length} kitap daha`, W / 2, y - 6); }
  if (genre) {
    ctx.font = `600 40px ${SANS_C}`; const gw = ctx.measureText(genre).width + 100, gx = (W - gw) / 2, gy = y + 20;
    rr(ctx, gx, gy, gw, 76, 38); ctx.fillStyle = 'rgba(240,163,91,.16)'; ctx.fill(); ctx.strokeStyle = 'rgba(240,163,91,.6)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#f4f1ea'; ctx.textAlign = 'center'; ctx.fillText(genre, W / 2, gy + 52);
    y += 110;
  }
  ctx.strokeStyle = 'rgba(240,163,91,.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(110, y + 40); ctx.lineTo(W - 110, y + 40); ctx.stroke();
  statCols(ctx, W, y + 180, stats);
  cardFooter(ctx, W, H);
  return c;
}
async function renderBookCard(b) {
  await fontsReady();
  const s = bookStats(b);
  const span = b.startedAt && b.finishedAt ? diffDays(b.startedAt, b.finishedAt) + 1 : s.days;
  const quote = (s.es.filter(e => e.quote).sort((a, c) => c.date.localeCompare(a.date))[0] || {}).quote || '';
  const W = 1080, H = 1500;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
  await ensureTint(b);
  const bg = b.tint ? b.tint.replace(/45%\)$/, '22%)') : '#1f2b4a';
  cardFrame(ctx, W, H, bg);
  ctx.textAlign = 'center'; ctx.fillStyle = '#f0a35b'; ctx.font = `600 30px ${SANS_C}`; ctx.fillText(spaced(ctx, 'OKUDUM', 12), W / 2, 150); spaced(ctx, '', 0);
  await drawCover(ctx, b, (W - 380) / 2, 200, 380, 570);
  let y = 860;
  ctx.fillStyle = '#f4f1ea'; ctx.font = `600 62px ${SERIF_C}`;
  wrap(ctx, b.title, W - 240, 2).forEach(l => { ctx.fillText(l, W / 2, y); y += 72; });
  if (b.author) { ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.font = `400 34px ${SANS_C}`; ctx.fillText(b.author, W / 2, y); y += 56; }
  if (b.rating) { ctx.fillStyle = '#f0a35b'; ctx.font = `400 46px ${SANS_C}`; ctx.fillText(spaced(ctx, starsText(b.rating), 8), W / 2, y + 10); spaced(ctx, '', 0); y += 70; }
  const txt = b.review || quote;
  if (txt) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = `italic 500 34px ${SERIF_C}`; wrap(ctx, `“${txt}”`, W - 260, 3).forEach(l => { ctx.fillText(l, W / 2, y + 20); y += 46; }); y += 20; }
  statCols(ctx, W, Math.max(y + 130, H - 330), [[String(b.pages || s.pagesRead || '–'), 'SAYFA'], [String(span || '–'), 'GÜNDE', true], [span && b.pages ? String(Math.round(b.pages / span)) : '–', 'SF / GÜN']]);
  cardFooter(ctx, W, H);
  return c;
}
function monthData(anchor) {
  const P_ = periodOf('month', anchor || new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const st = periodStats(P_.startK, P_.endK);
  const gc = {}; for (const b of st.books) for (const g of (b.genres || [])) gc[g] = (gc[g] || 0) + 1;
  const top = Object.entries(gc).sort((a, b) => b[1] - a[1])[0];
  return { P_, st, genre: top ? top[0] : '' };
}
function openCardSheet(title, makeCanvas, fileName) {
  const panel = openSheet(`${head(title)}<div class="cardprev"><div class="search-state"><div class="spinner"></div>Kart hazırlanıyor…</div></div>
    <div class="panel-foot"><button class="btn grow" data-act="shareCard" disabled>${icon('upload', 20)}Kaydet ve paylaş</button></div>`);
  makeCanvas().then(cv => {
    const url = cv.toDataURL('image/png');
    currentCard = { url, name: fileName };
    const box = $('.cardprev', panel); if (box) box.innerHTML = `<img src="${url}" alt="${esc(title)}">`;
    const btn = $('[data-act=shareCard]', panel); if (btn) btn.disabled = false;
  }).catch(() => { const box = $('.cardprev', panel); if (box) box.innerHTML = '<div class="search-state">Kart oluşturulamadı.</div>'; });
}
function shareCurrentCard() {
  if (!currentCard) return;
  if (AB && AB.shareImage) { try { AB.shareImage(currentCard.url, currentCard.name); } catch (e) { toast('Paylaşılamadı'); } return; }
  const a = document.createElement('a'); a.href = currentCard.url; a.download = currentCard.name; document.body.appendChild(a); a.click(); a.remove();
}
function openBookCard(id) {
  const b = S.books[id]; if (!b) return;
  openCardSheet('Kitap kartı', () => renderBookCard(b), `okudum-${norm(b.title).replace(/ /g, '-').slice(0, 40)}.png`);
}
function openMonthCard(anchor) {
  const d = new Date();
  const a = anchor || new Date(d.getFullYear(), d.getMonth() - (d.getDate() <= 3 ? 1 : 0), 1);
  const { P_, st, genre } = monthData(a);
  const books = st.finished.length ? st.finished : st.books;
  openCardSheet(`${P_.label} özeti`, () => renderCollectionCard({
    kicker: 'AYLIK OKUMA ÖZETİ', big: MONTHS[a.getMonth()], small: String(a.getFullYear()),
    label: st.finished.length ? 'BU AY BİTİRDİKLERİN' : 'BU AY OKUDUKLARIN', books, genre, emptyText: 'Bu ay henüz kayıt yok',
    stats: [[fmt(st.pages), 'SAYFA'], [String(st.finished.length), 'BİTEN KİTAP', true], [String(Math.round(st.avg)), 'GÜNLÜK ORT.']],
  }), `okuma-ozeti-${keyOf(a).slice(0, 7)}.png`);
}
function yearData(y) {
  const P_ = periodOf('year', new Date(y, 0, 1));
  const st = periodStats(P_.startK, P_.endK);
  return { P_, st };
}
function openYearCard(y) {
  const { st } = yearData(y);
  const gc = {}; for (const b of st.books) for (const g of (b.genres || [])) gc[g] = (gc[g] || 0) + 1;
  const top = Object.entries(gc).sort((a, b) => b[1] - a[1])[0];
  openCardSheet(`${y} özeti`, () => renderCollectionCard({
    kicker: 'YILLIK OKUMA ÖZETİ', big: String(y), small: '',
    label: 'BU YIL BİTİRDİKLERİN', books: st.finished, genre: top ? top[0] : '', emptyText: 'Bu yıl henüz biten kitap yok',
    stats: [[fmt(st.pages), 'SAYFA'], [String(st.finished.length), 'BİTEN KİTAP', true], [String(st.readDays), 'OKUMA GÜNÜ']],
  }), `okuma-yili-${y}.png`);
}

/* ============ Yıl sonu hikayesi ============ */
function openStory(y) {
  const { P_, st } = yearData(y);
  if (!st.es.length && !st.finished.length) { toast(`${y} için henüz kayıt yok`); return; }
  const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
  const byMonth = {}; for (const e of st.es) { const m = num(e.date.slice(5, 7)) - 1; byMonth[m] = (byMonth[m] || 0) + (e.pages || 0); }
  const bestMonth = top(byMonth, 1)[0];
  const byAuthor = {}; for (const e of st.es) { const b = bookOf(e); if (b.author) { const a = latinize(b.author.split(',')[0]).trim(); byAuthor[a] = (byAuthor[a] || 0) + (e.pages || 0); } }
  const authors = top(byAuthor, 5);
  const gc = {}; for (const b of st.books) for (const g of (b.genres || [])) gc[g] = (gc[g] || 0) + 1;
  const genres = top(gc, 5);
  const cc = {}; for (const b of st.books) { const c = bookCountry(b); if (c) cc[c] = (cc[c] || 0) + 1; }
  const countries = top(cc, 6);
  const fav = st.books.filter(b => b.rating).sort((a, b) => b.rating - a.rating).slice(0, 5);
  const allQ = st.es.filter(e => e.quote);
  const q = allQ.length ? allQ[Math.floor(Math.random() * allQ.length)] : null;
  const name = S.profile.name || '';
  const slides = [];
  slides.push(['#1f2b4a', `<div class="sk">${name ? esc(name) + ', ' : ''}işte</div><div class="sbig">${y}</div><div class="sk">okuma yılın</div><div class="ssub">${st.finished.length} kitap · ${fmt(st.pages)} sayfa</div>`]);
  slides.push(['#4a6fc9', `<div class="sk">Bu yıl tam</div><div class="sbig">${fmt(st.pages)}</div><div class="sk">sayfa okudun</div><div class="ssub">${st.readDays} gün okudun · okuduğun günlerde ortalama ${st.readDays ? Math.round(st.pages / st.readDays) : 0} sayfa${st.minutes ? ` · toplam ${fmt(Math.round(st.minutes / 6) / 10)} saat` : ''}</div>`]);
  if (st.finished.length) slides.push(['#2a3a63', `<div class="sk">Bitirdiğin kitaplar</div><div class="sbig">${st.finished.length}</div><div class="scov">${st.finished.slice(0, 12).map(b => cover(b)).join('')}</div>`]);
  if (bestMonth) slides.push(['#c9862f', `<div class="sk">En çok okuduğun ay</div><div class="sbig" style="font-size:min(17vw,120px)">${MONTHS[bestMonth[0]]}</div><div class="ssub">${fmt(bestMonth[1])} sayfa${st.streak ? ` · en uzun serin ${st.streak} gün 🔥` : ''}</div>`]);
  if (authors.length) slides.push(['#1f2b4a', `<div class="sk">En çok okuduğun yazarlar</div><ol class="srank">${authors.map(([a, p]) => `<li><b>${esc(a)}</b><span>${fmt(p)} sf</span></li>`).join('')}</ol>`]);
  if (fav.length) slides.push(['#6b4fa3', `<div class="sk">En sevdiğin kitaplar</div><div class="sfav">${fav.map(b => `<div>${cover(b)}<span>${starsText(b.rating)}</span></div>`).join('')}</div>`]);
  if (genres.length) slides.push(['#3f7d63', `<div class="sk">En çok okuduğun türler</div><ol class="srank">${genres.map(([g, n]) => `<li><b>${esc(g)}</b><span>${n} kitap</span></li>`).join('')}</ol>`]);
  if (countries.length) slides.push(['#2f6f8f', `<div class="sk">Kitaplarınla gezdiğin ülkeler</div><div class="sflags">${countries.map(([c, n]) => `<div><span>${flag(c)}</span><b>${esc(c)}</b><i>${n}</i></div>`).join('')}</div>`]);
  if (q) slides.push(['#2b2f3a', `<div class="sk">Yılın altını çizdiğin cümlesi</div><div class="squote">“${esc(q.quote)}”</div><div class="ssub">— ${esc(bookOf(q).title)}</div>`]);
  slides.push(['#1f2b4a', `<div class="sk">${y} özetin</div><div class="scard"><div class="search-state" style="color:#fff"><div class="spinner"></div></div></div><button class="btn" data-act="shareCard" style="margin-top:16px">${icon('upload', 20)}Kaydet ve paylaş</button>`]);

  let i = 0;
  const root = document.createElement('div'); root.id = 'story';
  document.body.appendChild(root); document.body.classList.add('noscroll');
  const close = () => { root.remove(); document.body.classList.remove('noscroll'); window.__storyBack = null; };
  window.__storyBack = close;
  const draw = () => {
    const [bg, html] = slides[i];
    root.style.background = bg;
    root.innerHTML = `<div class="sbars">${slides.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'cur' : ''}"></i>`).join('')}</div>
      <button class="sclose" aria-label="Kapat">${icon('x', 24)}</button>
      <div class="sbody">${html}</div>
      <button class="snav prev" aria-label="Önceki"></button><button class="snav next" aria-label="Sonraki"></button>`;
    if (i === slides.length - 1) {
      const gc2 = {}; for (const b of st.books) for (const g of (b.genres || [])) gc2[g] = (gc2[g] || 0) + 1;
      const tg = Object.entries(gc2).sort((a, b) => b[1] - a[1])[0];
      renderCollectionCard({ kicker: 'YILLIK OKUMA ÖZETİ', big: String(y), small: '', label: 'BU YIL BİTİRDİKLERİN', books: st.finished, genre: tg ? tg[0] : '', emptyText: '',
        stats: [[fmt(st.pages), 'SAYFA'], [String(st.finished.length), 'BİTEN KİTAP', true], [String(st.readDays), 'OKUMA GÜNÜ']] }).then(cv => {
        const url = cv.toDataURL('image/png'); currentCard = { url, name: `okuma-yili-${y}.png` };
        const box = $('.scard', root); if (box) box.innerHTML = `<img src="${url}" alt="${y} özeti">`;
      });
    }
  };
  root.addEventListener('click', e => {
    if (e.target.closest('.sclose')) return close();
    if (e.target.closest('[data-act]')) return;
    if (e.target.closest('.snav.prev')) { if (i > 0) { i--; draw(); } return; }
    if (e.target.closest('.snav.next')) { if (i < slides.length - 1) { i++; draw(); } else close(); }
  });
  draw();
}

/* ============ Toplu ekleme (bitirilmiş kitap listesi) ============ */
function parseBookList(text) {
  const out = [];
  for (let line of String(text || '').split(/\r?\n/)) {
    line = line.replace(/^\s*(\d+[.)-]|[-•*])\s*/, '').trim();
    if (!line || /^(📚|bitirdi|okudu|\d{4}\s*kitap)/i.test(line) || line.length < 3) continue;
    const m = line.split(/\s+[—–-]\s+/);
    let author = '', title = line;
    if (m.length >= 2) { author = m[0].trim(); title = m.slice(1).join(' - ').trim(); }
    out.push({ author, title });
  }
  return out;
}
async function lookupBook(title, author) {
  const qt = norm(title).split(' ').filter(Boolean);
  // 1) Kitapyurdu (Android uygulamasında)
  if (canStores()) {
    const st = STORES[0];
    const page = await nativeGet(st.search(`${title} ${author}`.trim()));
    let links = page ? productLinks(st, page, qt) : [];
    if (!links.length && author) { const p2 = await nativeGet(st.search(title)); links = p2 ? productLinks(st, p2, qt) : []; }
    const items = (await Promise.all(links.slice(0, 4).map(l => nativeGet(l)))).map(p => p && parseProduct(st, p)).filter(Boolean)
      .filter(r => tokensMatch(qt, r.title));
    const au = author ? authorKey(author) : '';
    items.sort((a, b) => ((a.used ? 1 : 0) - (b.used ? 1 : 0)) || ((au && authorKey(b.author) === au ? 1 : 0) - (au && authorKey(a.author) === au ? 1 : 0)) || ((b.pages ? 1 : 0) - (a.pages ? 1 : 0)));
    if (items[0]) return items[0];
  }
  // 2) Google Books
  const g = await googleSearch(`intitle:${title}${author ? ' inauthor:' + author : ''}`, false).catch(() => null);
  const hit = (g || []).filter(r => !nonLatin(r.title) && tokensMatch(qt, r.title)).sort((a, b) => ((b.cover ? 1 : 0) - (a.cover ? 1 : 0)) || ((b.pages ? 1 : 0) - (a.pages ? 1 : 0)))[0];
  return hit ? { ...hit, author: latinize(hit.author) } : null;
}
function openBulkAdd() {
  const t = todayKey(), y = t.slice(0, 4);
  const readingStarts = booksArr().filter(b => b.status === 'reading' && b.startedAt).map(b => b.startedAt).sort();
  let endDef = readingStarts.length && readingStarts[0] > `${y}-01-31` ? addDays(readingStarts[0], -1) : t;
  let st = { step: 'paste', text: '', start: `${y}-01-01`, end: endDef, rows: [] };
  const panel = openSheet('');
  const draw = () => {
    if (st.step === 'paste') {
      panel.innerHTML = `${head('Liste yapıştır')}
        <p class="mute" style="margin-top:-6px">Bitirdiğin kitapları her satıra bir tane gelecek şekilde yapıştır: <b>Yazar — Kitap adı</b>. Kapak ve sayfa sayısını ben bulurum, listedeki sırayla tarih aralığına dağıtırım.</p>
        <textarea class="input" name="list" rows="10" placeholder="1. Mario Vargas Llosa — Elebaşılar\n2. José Saramago — Körlük">${esc(st.text)}</textarea>
        <div class="row" style="margin-top:14px">
          <div class="field"><label>İlk kitaba başlama</label><input class="input" type="date" name="start" value="${st.start}" max="${t}"></div>
          <div class="field"><label>Son kitabı bitirme</label><input class="input" type="date" name="end" value="${st.end}" max="${t}"></div>
        </div>
        <div class="mute small">Sayfa sayısına göre her kitaba bu aralıktan pay düşer; kalın kitaplar daha uzun sürer. Sonra tek tek düzenleyebilirsin.</div>
        <div class="err hidden"></div>
        <div class="panel-foot"><button class="btn grow" data-go>${icon('search', 20)}Kitapları bul</button></div>`;
    } else {
      const found = st.rows.filter(r => r.state === 'ok').length, busy = st.rows.some(r => r.state === 'wait');
      plan();
      panel.innerHTML = `${head('Kontrol et')}
        <p class="mute" style="margin-top:-6px">${busy ? `Kitaplar aranıyor… (${st.rows.filter(r => r.state !== 'wait').length}/${st.rows.length})` : `${found}/${st.rows.length} kitap bulundu. Sayfa sayısı yanlışsa düzelt; tarihler ona göre yeniden dağıtılır.`}</p>
        <div class="card" style="padding:6px 14px">${st.rows.map((r, i) => `<div class="entry">
          ${cover({ title: r.title, cover: r.cover })}
          <div class="body"><div class="t">${esc(r.title)}${r.exists ? '<span class="tag">zaten ekli</span>' : ''}</div>
            <div class="m">${esc([r.author, r.publisher].filter(Boolean).join(' · '))}</div>
            <div class="m">${r.state === 'wait' ? 'aranıyor…' : `${rangeTxt(r.s, r.e)} · ${r.days} gün`}${r.state === 'miss' ? ' · <span style="color:var(--warn)">bulunamadı, 250 sf varsaydım</span>' : ''}</div></div>
          <input class="input" style="width:84px;height:40px;text-align:center" type="number" min="1" data-pg="${i}" value="${r.pages || ''}" placeholder="sf" ${r.exists ? 'disabled' : ''}>
        </div>`).join('')}</div>
        <div class="panel-foot"><button class="btn ghost" data-back>Geri</button><button class="btn grow" data-save ${busy ? 'disabled' : ''}>${icon('check', 20)}${st.rows.filter(r => !r.exists).length} kitabı ekle</button></div>`;
    }
  };
  const plan = () => {
    const total = st.rows.reduce((a, r) => a + (r.pages || 250), 0);
    const D = Math.max(st.rows.length, diffDays(st.start, st.end) + 1);
    let cur = st.start;
    st.rows.forEach((r, i) => {
      const left = st.rows.length - i;
      const remain = diffDays(cur, st.end) + 1;
      let d = Math.max(1, Math.round((r.pages || 250) / total * D));
      d = Math.min(d, Math.max(1, remain - (left - 1)));
      if (i === st.rows.length - 1) d = Math.max(1, remain);
      r.s = cur; r.e = addDays(cur, d - 1); r.days = d;
      cur = addDays(r.e, 1);
    });
  };
  draw();
  panel.addEventListener('input', e => {
    const n = e.target.name;
    if (n === 'list' || n === 'start' || n === 'end') st[n === 'list' ? 'text' : n] = e.target.value;
  });
  panel.addEventListener('change', e => {
    if (e.target.dataset.pg != null) { const r = st.rows[num(e.target.dataset.pg)]; r.pages = num(e.target.value) || 0; draw(); }
  });
  panel.addEventListener('click', async e => {
    if (e.target.closest('[data-back]')) { st.step = 'paste'; draw(); return; }
    if (e.target.closest('[data-go]')) {
      const list = parseBookList(st.text), er = $('.err', panel);
      if (!list.length) { er.textContent = 'Listede kitap bulamadım. Her satıra “Yazar — Kitap” yaz.'; er.classList.remove('hidden'); return; }
      if (!isKey(st.start) || !isKey(st.end) || st.end < st.start) { er.textContent = 'Tarih aralığını kontrol et.'; er.classList.remove('hidden'); return; }
      const existing = booksArr();
      st.rows = list.map(x => {
        const ex = existing.find(b => norm(b.title).startsWith(norm(x.title).split(' ').slice(0, 3).join(' ')) || norm(x.title).startsWith(norm(b.title)));
        return ex ? { ...x, title: ex.title, author: ex.author || x.author, cover: ex.cover, pages: ex.pages, publisher: '', state: 'ok', exists: ex.id }
          : { ...x, state: 'wait', pages: 0, cover: '', publisher: '' };
      });
      st.step = 'check'; draw();
      const queue = st.rows.filter(r => r.state === 'wait');
      const worker = async () => {
        while (queue.length) {
          const r = queue.shift();
          try {
            const hit = await lookupBook(r.title, r.author);
            if (hit) { r.cover = hit.cover || ''; r.pages = hit.pages || 0; r.publisher = hit.publisher || ''; if (!r.author) r.author = hit.author || ''; r.state = hit.pages ? 'ok' : 'miss'; }
            else r.state = 'miss';
          } catch (err) { r.state = 'miss'; }
          if (st.step === 'check' && $('#sheet').contains(panel)) draw();
        }
      };
      await Promise.all([worker(), worker(), worker()]);
      return;
    }
    if (e.target.closest('[data-save]')) {
      plan();
      let n = 0;
      for (const r of st.rows) {
        if (r.exists) continue;
        const pages = r.pages || 250;
        const b = { id: uid(), title: r.title, author: r.author || '', pages, cover: r.cover || '', status: 'done', addedAt: Date.now() + n, startedAt: r.s, finishedAt: r.e, basePage: 0, currentPage: 0, genres: [] };
        if (S.authors[authorKey(b.author)]) b.country = S.authors[authorKey(b.author)];
        S.books[b.id] = b;
        distribute(b, 0, pages, r.s, r.e);
        syncBook(b.id);
        n++;
      }
      save(); closeSheet(); ui.view = 'books'; ui.booksTab = 'done'; render();
      toast(`${n} kitap eklendi ve ${st.start.slice(0, 4)} yılına dağıtıldı 📚`);
      booksArr().filter(b => b.author && !bookCountry(b)).forEach((b, i) => setTimeout(() => autoCountry(b), i * 600));
    }
  });
}

/* ============ Yazar ülkeleri ============ */
const COUNTRIES = {
  'Türkiye': 'TR', 'ABD': 'US', 'İngiltere': 'GB', 'Fransa': 'FR', 'Almanya': 'DE', 'Rusya': 'RU', 'İtalya': 'IT', 'İspanya': 'ES',
  'Yunanistan': 'GR', 'Japonya': 'JP', 'Kolombiya': 'CO', 'Arjantin': 'AR', 'Brezilya': 'BR', 'Şili': 'CL', 'Meksika': 'MX', 'Peru': 'PE',
  'Uruguay': 'UY', 'Küba': 'CU', 'Portekiz': 'PT', 'Avusturya': 'AT', 'İsviçre': 'CH', 'Çekya': 'CZ', 'Polonya': 'PL', 'Macaristan': 'HU',
  'İsveç': 'SE', 'Norveç': 'NO', 'Danimarka': 'DK', 'Finlandiya': 'FI', 'İzlanda': 'IS', 'Hollanda': 'NL', 'Belçika': 'BE', 'İrlanda': 'IE',
  'Kanada': 'CA', 'Avustralya': 'AU', 'Yeni Zelanda': 'NZ', 'Çin': 'CN', 'Hindistan': 'IN', 'Güney Kore': 'KR', 'İran': 'IR', 'Mısır': 'EG',
  'Lübnan': 'LB', 'Filistin': 'PS', 'İsrail': 'IL', 'Suriye': 'SY', 'Irak': 'IQ', 'Nijerya': 'NG', 'Güney Afrika': 'ZA', 'Kenya': 'KE',
  'Romanya': 'RO', 'Bulgaristan': 'BG', 'Sırbistan': 'RS', 'Hırvatistan': 'HR', 'Bosna-Hersek': 'BA', 'Arnavutluk': 'AL', 'Makedonya': 'MK',
  'Azerbaycan': 'AZ', 'Kazakistan': 'KZ', 'Kırgızistan': 'KG', 'Özbekistan': 'UZ', 'Türkmenistan': 'TM', 'Ukrayna': 'UA', 'Gürcistan': 'GE',
  'Ermenistan': 'AM', 'Belarus': 'BY', 'Litvanya': 'LT', 'Letonya': 'LV', 'Estonya': 'EE', 'Slovakya': 'SK', 'Slovenya': 'SI', 'Kıbrıs': 'CY',
  'Fas': 'MA', 'Cezayir': 'DZ', 'Tunus': 'TN', 'Pakistan': 'PK', 'Afganistan': 'AF', 'Endonezya': 'ID', 'Vietnam': 'VN', 'Tayvan': 'TW',
};
const COUNTRY_NAMES = Object.keys(COUNTRIES);
const COUNTRY_ALIAS = {
  'amerika birlesik devletleri': 'ABD', 'united states': 'ABD', 'united states of america': 'ABD', 'birlesik krallik': 'İngiltere',
  'united kingdom': 'İngiltere', 'buyuk britanya': 'İngiltere', 'iskocya': 'İngiltere', 'galler': 'İngiltere', 'kuzey irlanda': 'İngiltere',
  'osmanli imparatorlugu': 'Türkiye', 'ottoman empire': 'Türkiye', 'turkey': 'Türkiye', 'turkiye cumhuriyeti': 'Türkiye',
  'rusya imparatorlugu': 'Rusya', 'sovyetler birligi': 'Rusya', 'sovyet sosyalist cumhuriyetler birligi': 'Rusya', 'soviet union': 'Rusya', 'russian empire': 'Rusya', 'russia': 'Rusya',
  'alman imparatorlugu': 'Almanya', 'nazi almanyasi': 'Almanya', 'bati almanya': 'Almanya', 'dogu almanya': 'Almanya', 'germany': 'Almanya', 'prusya krallligi': 'Almanya', 'prusya kralligi': 'Almanya', 'weimar cumhuriyeti': 'Almanya',
  'avusturya macaristan': 'Avusturya', 'avusturya imparatorlugu': 'Avusturya', 'cekoslovakya': 'Çekya', 'cek cumhuriyeti': 'Çekya',
  'yunanistan kralligi': 'Yunanistan', 'greece': 'Yunanistan', 'italya kralligi': 'İtalya', 'fransa kralligi': 'Fransa', 'ispanya kralligi': 'İspanya',
  'japonya imparatorlugu': 'Japonya', 'cin halk cumhuriyeti': 'Çin', 'cin cumhuriyeti': 'Tayvan', 'kore cumhuriyeti': 'Güney Kore', 'british raj': 'Hindistan', 'britanya hindistani': 'Hindistan',
  'kuzey makedonya': 'Makedonya', 'bosna hersek': 'Bosna-Hersek', 'cekya': 'Çekya', 'iran imparatorlugu': 'İran', 'pehlevi hanedani': 'İran',
  'france': 'Fransa', 'italy': 'İtalya', 'spain': 'İspanya', 'japan': 'Japonya', 'colombia': 'Kolombiya', 'argentina': 'Arjantin', 'brazil': 'Brezilya',
};
function mapCountry(label) {
  const n = norm(label);
  if (!n) return '';
  if (COUNTRY_ALIAS[n]) return COUNTRY_ALIAS[n];
  const hit = COUNTRY_NAMES.find(c => norm(c) === n);
  if (hit) return hit;
  const stripped = n.replace(/ (kralligi|imparatorlugu|cumhuriyeti|federasyonu|krallik)$/, '');
  return COUNTRY_NAMES.find(c => norm(c) === stripped) || label;
}
const flag = c => { const code = COUNTRIES[c]; return code ? String.fromCodePoint(...[...code].map(ch => 127397 + ch.charCodeAt(0))) : '🏳️'; };
const authorKey = a => norm(latinize(String(a || '').split(',')[0]));
const bookCountry = b => (b && (b.country || S.authors[authorKey(b.author)])) || '';
function setCountry(b, c) {
  c = String(c || '').trim();
  if (c) c = mapCountry(c);
  b.country = c;
  if (c && b.author) S.authors[authorKey(b.author)] = c;
}
const countryTried = new Set();
const WD = 'https://www.wikidata.org/w/api.php?format=json&origin=*&';
async function wikidataCountry(name) {
  for (const lang of ['tr', 'en']) {
    const s = await fetch(WD + `action=wbsearchentities&search=${enc(name)}&language=${lang}&uselang=tr&type=item&limit=8`).then(r => r.json()).catch(() => null);
    const cands = (s && s.search) || [];
    const pick = cands.find(c => /yazar|şair|romancı|öykü|gazeteci|filozof|düşünür|tarihçi|akademisyen|writer|novelist|poet|author|essayist|journalist|philosoph|historian|playwright|oyun yazarı/i.test(c.description || ''));
    if (!pick) continue;
    const e = await fetch(WD + `action=wbgetentities&ids=${pick.id}&props=claims`).then(r => r.json()).catch(() => null);
    const ent = e && e.entities && e.entities[pick.id];
    const p27 = ((ent && ent.claims && ent.claims.P27) || []).filter(c => c.mainsnak && c.mainsnak.datavalue && c.rank !== 'deprecated');
    if (!p27.length) return '';
    const ids = p27.map(c => c.mainsnak.datavalue.value.id);
    const l = await fetch(WD + `action=wbgetentities&ids=${ids.join('|')}&props=labels&languages=tr|en`).then(r => r.json()).catch(() => null);
    const labels = ids.map(id => { const x = l && l.entities && l.entities[id]; return (x && x.labels && ((x.labels.tr && x.labels.tr.value) || (x.labels.en && x.labels.en.value))) || ''; });
    const mapped = labels.map(mapCountry).filter(Boolean);
    const pref = p27.findIndex(c => c.rank === 'preferred');
    if (pref >= 0 && mapped[pref]) return mapped[pref];
    const modern = mapped.filter(c => COUNTRIES[c]);
    const uniq = [...new Set(modern)];
    if (uniq.length === 1) return uniq[0];
    if (uniq.length > 1) return uniq.find(c => c !== 'Türkiye') && uniq.includes('Türkiye') && !labels.some(x => /osmanl|ottoman/i.test(x)) ? 'Türkiye' : uniq[uniq.length - 1];
    return mapped[mapped.length - 1] || '';
  }
  return '';
}
async function autoCountry(b) {
  const k = authorKey(b.author);
  if (!k) return;
  if (S.authors[k]) { if (!b.country) { b.country = S.authors[k]; save(); } return; }
  if (countryTried.has(k)) return;
  countryTried.add(k);
  try {
    const c = await wikidataCountry(latinize(b.author.split(',')[0]).trim());
    if (c) {
      S.authors[k] = c;
      for (const x of booksArr()) if (!x.country && authorKey(x.author) === k) x.country = c;
      save();
      if (ui.view === 'summary' || $('#sheet').classList.contains('open') === false) render();
    }
  } catch (e) {}
}

/* ============ Özet ============ */
const SHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
function periodOf(type, anchor) {
  const y = anchor.getFullYear(), m = anchor.getMonth();
  const len = { month: 1, quarter: 3, half: 6, year: 12 }[type];
  const sm = type === 'month' ? m : type === 'quarter' ? Math.floor(m / 3) * 3 : type === 'half' ? (m < 6 ? 0 : 6) : 0;
  const start = new Date(y, sm, 1), endD = new Date(y, sm + len, 0);
  let label;
  if (type === 'month') label = `${MONTHS[sm]} ${y}`;
  else if (type === 'year') label = `${y}`;
  else label = `${SHORT[sm]} – ${SHORT[sm + len - 1]} ${y}`;
  return { start, startK: keyOf(start), endK: keyOf(endD), label, len, prev: new Date(y, sm - len, 1), next: new Date(y, sm + len, 1) };
}
function periodStats(startK, endK) {
  const t = todayKey();
  const es = S.entries.filter(e => e.date >= startK && e.date <= endK);
  const readEs = es.filter(e => e.pages > 0 || e.minutes > 0);
  const days = new Set(readEs.map(e => e.date));
  const lastK = endK < t ? endK : t;
  const elapsed = startK > t ? 0 : diffDays(startK, lastK) + 1;
  let best = 0, run = 0, k = startK;
  if (elapsed) { for (let i = 0; i < elapsed; i++) { if (days.has(k)) { run++; best = Math.max(best, run); } else run = 0; k = addDays(k, 1); } }
  const byDay = {}, byBook = {}, byAuthor = {};
  for (const e of es) {
    byDay[e.date] = (byDay[e.date] || 0) + (e.pages || 0);
    byBook[e.bookId] = (byBook[e.bookId] || 0) + (e.pages || 0);
    const b = bookOf(e);
    if (b.author) { const a = latinize(b.author.split(',')[0]).trim(); byAuthor[a] = (byAuthor[a] || 0) + (e.pages || 0); }
  }
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0] || null;
  const finished = booksArr().filter(b => b.status === 'done' && b.finishedAt && b.finishedAt >= startK && b.finishedAt <= endK).sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  const bookIds = new Set([...readEs.map(e => e.bookId), ...finished.map(b => b.id)]);
  const books = [...bookIds].map(id => S.books[id]).filter(Boolean);
  const pages = sumPages(es), minutes = sumMin(es);
  const timed = es.filter(e => e.minutes > 0 && e.pages > 0);
  return {
    es, pages, minutes, readDays: days.size, elapsed, avg: elapsed ? pages / elapsed : 0, streak: best, byDay,
    bestDay: top(byDay), topBook: top(byBook), topAuthor: top(byAuthor), finished, books,
    speed: sumMin(timed) >= 20 ? sumPages(timed) / sumMin(timed) * 60 : 0,
    quotes: es.filter(e => e.quote).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4),
  };
}
function viewSummary() {
  const P_ = periodOf(ui.sumType, ui.sumAnchor);
  const st = periodStats(P_.startK, P_.endK);
  const pp = periodOf(ui.sumType, P_.prev);
  const prev = periodStats(pp.startK, pp.endK);
  const t = todayKey();
  const future = P_.startK > t;
  const types = [['month', 'Ay'], ['quarter', '3 Ay'], ['half', '6 Ay'], ['year', 'Yıl']];
  let cmp = '';
  if (prev.pages > 0 && st.pages > 0) {
    const d = Math.round((st.pages - prev.pages) / prev.pages * 100);
    const nm = { month: 'geçen aya', quarter: 'önceki 3 aya', half: 'önceki 6 aya', year: 'geçen yıla' }[ui.sumType];
    cmp = `<div class="pace ${d >= 0 ? 'ahead' : 'behind'}" style="margin-top:4px">${nm} göre ${d >= 0 ? '%' + d + ' daha fazla' : '%' + (-d) + ' daha az'} sayfa</div>`;
  }
  // Grafik: ay için günlük, diğerleri için aylık
  let bars = [];
  if (ui.sumType === 'month') {
    const n = diffDays(P_.startK, P_.endK) + 1;
    for (let i = 0; i < n; i++) { const k = addDays(P_.startK, i); bars.push({ v: st.byDay[k] || 0, l: (i + 1) % 5 === 0 || i === 0 ? String(i + 1) : '', future: k > t }); }
  } else {
    for (let i = 0; i < P_.len; i++) {
      const d = new Date(P_.start.getFullYear(), P_.start.getMonth() + i, 1), mk = keyOf(d).slice(0, 7);
      bars.push({ v: sumPages(st.es.filter(e => e.date.startsWith(mk))), l: SHORT[d.getMonth()], future: keyOf(d) > t });
    }
  }
  const maxV = Math.max(1, ...bars.map(b => b.v));
  const chart = `<div class="sum-chart">${bars.map(b => `<div class="sb${b.future ? ' fut' : ''}" title="${b.v} sf"><i style="height:${b.v ? Math.max(4, b.v / maxV * 100) : 0}%"></i><span>${b.l}</span></div>`).join('')}</div>`;
  // Ülkeler
  const cc = {}; const unknown = [];
  for (const b of st.books) { const c = bookCountry(b); if (c) cc[c] = (cc[c] || 0) + 1; else { unknown.push(b); if (b.author) autoCountry(b); } }
  const ccs = Object.entries(cc).sort((a, b) => b[1] - a[1]);
  const maxC = Math.max(1, ...ccs.map(x => x[1]));
  const countries = st.books.length ? `<div class="card">
    <div class="goal-head" style="margin-bottom:10px">${icon('globe', 24, 1.6)}<h3>Yazarların ülkeleri</h3><span class="mute small">${st.books.length} kitap</span></div>
    ${ccs.map(([c, n]) => `<div class="crow"><span class="cf">${flag(c)}</span><span class="cn">${esc(c)}</span><div class="bar"><i style="width:${n / maxC * 100}%"></i></div><b>${n}</b></div>`).join('')}
    ${unknown.length ? `<div class="mute small" style="margin-top:10px">Ülkesi belli olmayan: ${unknown.map(b => `<button class="linkbtn small" data-act="setCountry" data-id="${b.id}">${esc(b.title)}</button>`).join(', ')}</div>` : ''}
  </div>` : '';
  const tb = st.topBook && S.books[st.topBook[0]];
  const highlights = [];
  if (st.streak) highlights.push(['🔥', 'En uzun seri', `${st.streak} gün`]);
  if (st.bestDay && st.bestDay[1]) highlights.push(['⭐', 'En çok okuduğun gün', `${fmtDate(st.bestDay[0], true)} · ${st.bestDay[1]} sf`]);
  if (tb && st.topBook[1]) highlights.push(['📖', 'En çok okuduğun kitap', `${tb.title} · ${st.topBook[1]} sf`]);
  if (st.topAuthor && st.topAuthor[1]) highlights.push(['✍️', 'En çok okuduğun yazar', `${st.topAuthor[0]} · ${st.topAuthor[1]} sf`]);
  if (st.speed) highlights.push(['⏱️', 'Okuma hızın', `saatte ~${Math.round(st.speed)} sayfa`]);
  if (st.readDays) highlights.push(['📅', 'Okuduğun günlerde ortalama', `${Math.round(st.pages / st.readDays)} sayfa`]);
  const empty = !st.es.length && !st.finished.length;
  return `
  <div class="page-title"><h1>Okuma özeti</h1></div>
  ${multi() ? '' : ''}
  <div class="seg" style="margin-bottom:16px">${types.map(([v, l]) => `<button data-act="sumType" data-type="${v}" class="${ui.sumType === v ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div class="cal-nav">
    <button data-act="sumPrev" aria-label="Önceki">${icon('left', 26)}</button>
    <h2>${P_.label}</h2>
    <button data-act="sumNext" aria-label="Sonraki" ${future ? 'disabled style="opacity:.3"' : ''}>${icon('right', 26)}</button>
  </div>
  ${ui.sumType === 'month' || ui.sumType === 'year' ? `<div class="btn-row" style="margin-bottom:14px">${ui.sumType === 'month' ? `<button class="btn grow" data-act="monthCard">${icon('image', 20)}Ay kartını göster</button>` : `<button class="btn grow" data-act="yearStory">${icon('play', 20)}${P_.label} hikayeni izle</button><button class="btn ghost" data-act="yearCard">${icon('image', 20)}Yıl kartı</button>`}</div>` : ''}
  ${multi() ? togetherCard(P_) : ''}
  ${empty ? `<div class="card empty-big">Bu dönemde kayıt yok.</div>` : `
  <div class="stack">
    <div class="card">
      <div class="totals" style="margin-top:0">
        <div><b>${fmt(st.pages)}</b><span>sayfa</span></div>
        <div><b>${st.minutes >= 60 ? fmt(Math.round(st.minutes / 6) / 10) : st.minutes}</b><span>${st.minutes >= 60 ? 'saat' : 'dakika'}</span></div>
        <div><b>${st.readDays}</b><span>okuma günü</span></div>
        <div><b>${st.finished.length}</b><span>kitap bitti</span></div>
      </div>
      <div style="text-align:center;margin-top:12px" class="mute small">Günde ortalama ${fmt(Math.round(st.avg * 10) / 10)} sayfa${st.elapsed ? ` · ${st.elapsed} günün ${st.readDays}’inde okudun` : ''}</div>
      <div style="text-align:center">${cmp}</div>
      ${chart}
    </div>
    ${st.finished.length ? `<div class="card"><div class="goal-head" style="margin-bottom:12px">${icon('check', 24)}<h3>Bitirdiğin kitaplar</h3></div>
      <div class="finished-row">${st.finished.map(b => `<button data-act="book" data-id="${b.id}" title="${esc(b.title)}">${cover(b)}</button>`).join('')}</div></div>` : ''}
    ${highlights.length ? `<div class="grid2">${highlights.map(([e, l, v]) => `<div class="card hl"><span class="he">${e}</span><div><div class="mute small">${l}</div><b>${esc(v)}</b></div></div>`).join('')}</div>` : ''}
    ${summaryExtras(st, P_)}
    ${countries}
    ${st.quotes.length ? `<div class="card"><div class="goal-head" style="margin-bottom:6px">${icon('note', 22)}<h3>Altını çizdiklerin</h3></div>${st.quotes.map(e => `<div class="quote" style="margin-top:12px">“${esc(e.quote)}”</div><div class="mute small" style="margin:4px 0 0 15px">— ${esc(bookOf(e).title)}</div>`).join('')}</div>` : ''}
  </div>`}
  <div style="margin-top:14px">${badgesCard()}</div>
  `;
}

/* ============ Okuma planı ============ */
function readingPlan() {
  const t = todayKey();
  const recent = sumPages(S.entries.filter(e => e.date > addDays(t, -30) && e.date <= t)) / 30;
  const goal = S.profile.dailyGoal || 40;
  const perDay = recent >= 5 ? Math.round(recent) : Math.max(10, Math.round(goal * 0.75));
  const reading = booksArr().filter(b => b.status === 'reading').sort((a, b) => lastActivity(b) - lastActivity(a));
  const want = booksArr().filter(b => b.status === 'want').sort((a, b) => (a.addedAt || 0) - (b.addedAt || 0));
  let cur = t; const items = [];
  for (const b of [...reading, ...want]) {
    const left = b.status === 'reading' ? Math.max(0, (b.pages || 0) - (b.currentPage || 0)) : (b.pages || 250);
    if (!left) continue;
    const days = Math.max(1, Math.ceil(left / perDay));
    items.push({ b, start: cur, end: addDays(cur, days - 1), days, waiting: b.addedAt ? diffDays(keyOf(new Date(b.addedAt)), t) : 0 });
    cur = addDays(cur, days);
  }
  return { perDay, items, recentBased: recent >= 5 };
}
function rangeTxt(a, b) {
  const A = parseKey(a), B = parseKey(b);
  if (a === b) return `${A.getDate()} ${SHORT[A.getMonth()]}`;
  if (A.getMonth() === B.getMonth() && A.getFullYear() === B.getFullYear()) return `${A.getDate()}–${B.getDate()} ${SHORT[A.getMonth()]}`;
  return `${A.getDate()} ${SHORT[A.getMonth()]} – ${B.getDate()} ${SHORT[B.getMonth()]}${A.getFullYear() !== B.getFullYear() ? ' ' + B.getFullYear() : ''}`;
}
function planCard() {
  const pl = readingPlan();
  if (!pl.items.length) return '';
  const firstWant = pl.items.find(x => x.b.status === 'want');
  const oldCount = pl.items.filter(x => x.b.status === 'want' && x.waiting >= 60).length;
  return `<div class="card" style="margin-bottom:18px">
    <div class="goal-head" style="margin-bottom:4px">${icon('calendar', 24, 1.6)}<h3>Okuma planın</h3></div>
    <div class="mute small" style="margin-bottom:10px">${pl.recentBased ? `Son 30 gündeki temponla (günde ~${pl.perDay} sayfa)` : `Günde ~${pl.perDay} sayfa okursan`}${oldCount ? ` · <span style="color:var(--warn)">${oldCount} kitap 2 aydan uzun süredir bekliyor</span>` : ''}</div>
    ${pl.items.slice(0, 8).map(x => `<div class="entry">
      <button data-act="book" data-id="${x.b.id}">${cover(x.b)}</button>
      <div class="body"><div class="t">${esc(x.b.title)}${x.b.status === 'reading' ? '<span class="tag">okuyorsun</span>' : ''}</div>
        <div class="m">${rangeTxt(x.start, x.end)} · ${x.days} gün${x.b.status === 'want' && !x.b.pages ? ' · sayfa sayısı yok, 250 varsaydım' : ''}${x.b.status === 'want' && x.waiting >= 60 ? ` · <span style="color:var(--warn)">${Math.floor(x.waiting / 30)} aydır listede</span>` : ''}</div></div>
    </div>`).join('')}
    ${firstWant ? `<div class="panel-foot" style="margin-top:14px"><button class="btn grow" data-act="planStart" data-id="${firstWant.b.id}">${icon('bookOpen', 20)}“${esc(firstWant.b.title)}” ile başla</button></div>` : ''}
  </div>`;
}

/* ============ Bildirimler (Android) ============ */
function notifSettings() {
  const n = S.profile.notif;
  let allowed = true; try { allowed = AB.notifAllowed(); } catch (e) {}
  const row = (k, t, h) => `<label class="set-row" style="cursor:pointer"><div><b>${t}</b><div class="mute small">${h}</div></div><input type="checkbox" class="sw" data-notif="${k}" ${n[k] ? 'checked' : ''}></label>`;
  return `<div class="card">
    <div class="goal-head" style="margin-bottom:6px">${icon('bell', 24, 1.6)}<h3>Bildirimler</h3><button class="btn sm ghost" data-act="testNotif">Deneme</button></div>
    ${!allowed ? `<div class="banner" style="margin:8px 0">Bildirim izni kapalı.<button class="btn sm" data-act="askNotif">İzin ver</button></div>` : ''}
    <div class="set-row"><div><b>Hatırlatma saati</b><div class="mute small">Okumadığın günlerde bu saatte haber verir.</div></div><input class="input" type="time" data-notif="time" value="${n.time}"></div>
    ${row('daily', 'Günlük hatırlatma', 'O gün henüz okumadıysan “Bugün henüz okumadın”.')}
    ${row('streak', 'Seri uyarısı', 'Serin varsa ve o gün okumadıysan serin bitmeden haber verir.')}
    <label class="set-row" style="cursor:pointer"><div><b>Ara verme uyarısı</b><div class="mute small"><input class="input" style="width:64px;height:34px;display:inline-block;padding:0 6px" type="number" min="1" max="30" data-notif="inactivityDays" value="${n.inactivityDays}"> gün okumayınca “… gündür kitap okumuyorsun”.</div></div><input type="checkbox" class="sw" data-notif="inactivity" ${n.inactivity ? 'checked' : ''}></label>
    ${row('goal', 'Hedef tebrikleri', 'Günlük hedefi tamamlayınca, kitap bitince, yıllık hedefin yarısında.')}
    ${row('want', 'Okunacaklar hatırlatması', 'Listede 2 aydan uzun bekleyen kitap varsa ayda bir okuma planı önerir.')}
    ${row('summary', 'Ay ve yıl özetleri', 'Her ayın 1’inde geçen ayın, yılbaşında geçen yılın özeti.')}
  </div>`;
}
window.onNotifPermission = ok => { toast(ok ? 'Bildirimler açık' : 'Bildirim izni verilmedi. Tablet ayarlarından açabilirsin.'); render(); };
function ensureNotifPermission(force) {
  if (!AB || !AB.requestNotif) return;
  let allowed = true; try { allowed = AB.notifAllowed(); } catch (e) {}
  if (!allowed || force) { try { AB.requestNotif(); } catch (e) {} }
}
function pushReminders() {
  if (!AB || !AB.setReminderData) return;
  const n = S.profile.notif, map = entriesByDate();
  const readKeys = Object.keys(map).filter(k => countsAsRead(map[k])).sort();
  const months = {}, years = {}, yearBooks = {};
  for (const e of S.entries) { const m = e.date.slice(0, 7), y = e.date.slice(0, 4); months[m] = (months[m] || 0) + (e.pages || 0); years[y] = (years[y] || 0) + (e.pages || 0); }
  for (const b of booksArr()) if (b.status === 'done' && b.finishedAt) { const y = b.finishedAt.slice(0, 4); yearBooks[y] = (yearBooks[y] || 0) + 1; }
  const [hh, mm] = (n.time || '21:00').split(':').map(Number);
  const data = {
    profile: PR.active, name: S.profile.name || activeProfile().name || '', multi: multi(),
    any: !!(n.daily || n.streak || n.inactivity || n.want || n.summary), daily: !!n.daily, streakWarn: !!n.streak, inactivity: !!n.inactivity,
    want: !!n.want, summary: !!n.summary, hour: hh, minute: mm, inactivityDays: n.inactivityDays || 3, dailyGoal: S.profile.dailyGoal || 40,
    lastRead: readKeys[readKeys.length - 1] || '', streakDays: streak(map), months, years, yearBooks,
    wantAdded: booksArr().filter(b => b.status === 'want').map(b => keyOf(new Date(b.addedAt || Date.now()))),
  };
  try { AB.setReminderData(JSON.stringify(data)); } catch (e) {}
}
window.onAndroidOpen = (target, pid) => {
  if (pid && pid !== PR.active && PR.list.some(p => p.id === pid)) { switchProfile(pid, () => window.onAndroidOpen(target)); return; }
  closeSheet();
  const d = new Date();
  if (target === 'summary-month') { ui.view = 'summary'; ui.sumType = 'month'; ui.sumAnchor = new Date(d.getFullYear(), d.getMonth() - 1, 1); }
  else if (target === 'summary-year') { ui.view = 'summary'; ui.sumType = 'year'; ui.sumAnchor = new Date(d.getFullYear() - 1, 0, 1); }
  else if (target === 'plan') { ui.view = 'books'; ui.booksTab = 'want'; }
  else ui.view = 'home';
  render(); window.scrollTo(0, 0);
  if (target === 'log' && booksArr().some(b => b.status === 'reading')) setTimeout(() => openLog({}), 150);
  if (target === 'summary-month') setTimeout(() => openMonthCard(), 200);
  if (target === 'summary-year') setTimeout(() => openStory(new Date().getFullYear() - 1), 200);
};

/* ============ Olaylar ============ */
const actions = {
  nav: el => { ui.view = el.dataset.view; closeSheet(); render(); window.scrollTo(0, 0); },
  day: el => openDay(el.dataset.key),
  log: el => openLog({ bookId: el.dataset.id, date: el.dataset.date }),
  editEntry: el => openLog({ entryId: el.dataset.id }),
  delEntry: el => deleteEntry(el.dataset.id),
  addBook: () => openAddBook(),
  book: el => openBook(el.dataset.id),
  editBook: el => openBookForm({ bookId: el.dataset.id }),
  deleteBook: el => deleteBook(el.dataset.id),
  finishBook: el => finishBook(el.dataset.id),
  startBook: el => startBook(el.dataset.id),
  startTimer: el => startTimer(el.dataset.id),
  openTimer: () => openTimer(),
  closeSheet: () => closeSheet(),
  calPrev: () => { ui.calMonth = new Date(ui.calMonth.getFullYear(), ui.calMonth.getMonth() - 1, 1); render(); },
  calNext: () => { ui.calMonth = new Date(ui.calMonth.getFullYear(), ui.calMonth.getMonth() + 1, 1); render(); },
  calToday: () => { const d = new Date(); ui.calMonth = new Date(d.getFullYear(), d.getMonth(), 1); render(); },
  booksTab: el => { ui.booksTab = el.dataset.tab; render(); },
  notesBook: el => { ui.notesBook = el.dataset.id; render(); },
  setPref: el => { S.profile[el.dataset.k] = el.dataset.v; save(); render(); },
  exportData: () => exportData(),
  exportAll: () => exportData(true),
  bulkAdd: () => openBulkAdd(),
  rate: el => { const b = S.books[el.dataset.id]; if (!b) return; const v = num(el.dataset.v); b.rating = b.rating === v ? 0 : v; save(); $$('[data-stars="' + b.id + '"]').forEach(w => { w.outerHTML = starsInput(b); }); },
  bookCard: el => openBookCard(el.dataset.id),
  monthCard: () => openMonthCard(ui.sumAnchor),
  yearCard: () => openYearCard(ui.sumAnchor.getFullYear()),
  yearStory: () => openStory(ui.sumAnchor.getFullYear()),
  shareCard: () => shareCurrentCard(),
  celebrateClose: () => closeSheet(),
  pickProfile: () => openProfilePicker(true),
  addProfile: () => openNewProfile(),
  copyBook: el => copyBookTo(el.dataset.pid, el.dataset.id),
  setPin: () => openPinSetup(),
  clearPin: async () => { if (await confirmBox('PIN kaldırılsın mı?', 'Kaldır')) { activeProfile().pin = ''; saveProfiles(); render(); toast('PIN kaldırıldı'); } },
  profColor: el => { activeProfile().color = el.dataset.c; saveProfiles(); render(); },
  delProfile: el => deleteProfile(el.dataset.pid),
  switchTo: el => { const x = PR.list.find(p => p.id === el.dataset.pid); if (x) askPin(x, () => switchProfile(x.id)); },
  askNotif: () => { S.profile.notifAsked = true; save(); ensureNotifPermission(true); render(); },
  dismissNotif: () => { S.profile.notifAsked = true; save(); render(); },
  testNotif: () => { ensureNotifPermission(); try { AB.testNotify(); toast('Deneme bildirimi gönderildi'); } catch (e) { toast('Bildirim gönderilemedi'); } },
  sumType: el => { ui.sumType = el.dataset.type; ui.sumAnchor = periodOf(ui.sumType, ui.sumAnchor).start; render(); },
  sumPrev: () => { ui.sumAnchor = periodOf(ui.sumType, ui.sumAnchor).prev; render(); },
  sumNext: () => { ui.sumAnchor = periodOf(ui.sumType, ui.sumAnchor).next; render(); },
  setCountry: el => openBookForm({ bookId: el.dataset.id }),
  planStart: el => startBook(el.dataset.id),
  wipe: () => wipe(),
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.actChange === 'importData' && el.files && el.files[0]) { importData(el.files[0]); el.value = ''; return; }
  if (el.dataset.review) {
    const b = S.books[el.dataset.review]; if (b) { b.review = el.value.trim(); save(); toast('Düşüncelerin kaydedildi'); }
    return;
  }
  if (el.dataset.notif) {
    const k = el.dataset.notif, n = S.profile.notif;
    if (el.type === 'checkbox') {
      n[k] = el.checked;
      if (el.checked) ensureNotifPermission();
    } else if (k === 'time') { if (/^\d{2}:\d{2}$/.test(el.value)) n.time = el.value; }
    else if (k === 'inactivityDays') { const v = num(el.value); if (v >= 1 && v <= 30) n.inactivityDays = v; }
    save(); render(); toast('Kaydedildi');
    return;
  }
  if (el.dataset.pref) {
    const k = el.dataset.pref;
    if (k === 'name') { S.profile.name = el.value.trim(); activeProfile().name = S.profile.name; saveProfiles(); }
    else { const n = num(el.value); if (n > 0) S.profile[k] = n; }
    save(); render(); toast('Kaydedildi');
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#sheet').classList.contains('open') && !$('#confirm').classList.contains('open') && S.profile.onboarded) closeSheet();
});
// Gün değişince (uygulama gece açık kalırsa) yenile
let lastDay = todayKey();
document.addEventListener('visibilitychange', () => { if (!document.hidden && todayKey() !== lastDay) { lastDay = todayKey(); render(); } });

/* ============ Başlat ============ */
render();
if (multi()) openProfilePicker(false);
else if (!S.profile.onboarded) onboarding();
setTimeout(pushReminders, 800);
function handleBack() {
  if (window.__storyBack) { window.__storyBack(); return true; }
  if ($('#confirm').classList.contains('open')) { const bd = $('#confirm .backdrop'); if (bd) bd.click(); return true; }
  if ($('#sheet').classList.contains('open')) { if (S.profile.onboarded) closeSheet(); return true; }
  if (ui.view !== 'home') { ui.view = 'home'; render(); window.scrollTo(0, 0); return true; }
  return false;
}
window.onAndroidBack = handleBack;
window.onAndroidBackupSaved = ok => {
  if (!ok) return;
  S.profile.lastBackup = todayKey();
  save(); render(); toast('Yedek kaydedildi');
};
if (AB) {
  // Android Studio sürümü: geri tuşu ve yedek Kotlin tarafında
} else if (isNative) {
  try { plug('App').addListener('backButton', () => { if (!handleBack()) plug('App').exitApp(); }); } catch (e) {}
} else if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
})();
