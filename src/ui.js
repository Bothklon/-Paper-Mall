// หน้าจอและการกด: อ่านสถานะจาก engine แล้ววาดใหม่ ไม่คิดกติกาเอง
import { createEngine, calendar, dateText, isXmasDate, SEASONS, STAR_NAMES, GROUPS, MAIN_TURNS } from './engine.js';
import { world, bust, shopIcon, star, OWNERS, REGULARS, CAT, DIM, person } from './art.js';
import { initVehicleStyles } from './vehicles.js';
import { createAudio } from './audio.js';
import { createClock } from './clock.js';
import { createPace } from './pace.js';
import { createRedraw } from './redraw.js';
import { CREDIT, unofficialNotice } from './official.js';
import { coffeeBtn, coffeeSheet, guideSheet, isInApp } from './support.js';

const VERSION = '0.9.0';
const KEY = 'paper-mall.save.v1', META = 'paper-mall.meta.v1', ZOOM = 'paper-mall.zoom', XMAS = 'paper-mall.xmas';
const $ = q => document.querySelector(q);
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const baht = n => Math.round(n).toLocaleString('en-US');
const signed = n => `${n < 0 ? '-' : '+'}${baht(Math.abs(n))}`;
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
};
const notice = unofficialNotice();
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wait = ms => new Promise(r => setTimeout(r, ms));
const audio = createAudio();
audio.attach();

const names = ['shops', 'combos', 'regulars', 'upgrades', 'events', 'brand', 'codes'];
let E;
try {
  const files = await Promise.all(names.map(async n => { const r = await fetch(new URL(`../data/${n}.json`, import.meta.url)); if (!r.ok) throw new Error(n); return r.json(); }));
  E = createEngine(Object.fromEntries(names.map((n, i) => [n, files[i]])));
} catch (e) {
  $('#hud').textContent = 'โหลดข้อมูลเกมไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง';
  throw e;
}

const clock = createClock(store);
const pace = createPace($('#world'), () => calm.matches || !!$('dialog[open]') || $('#stage').classList.contains('moving'));
const redraw = createRedraw($('#world'), pace.adopt);
let s = null, placing = null, busy = false, saveWarned = false, combosOn = [];
const comboKeys = () => E.activeCombos(s).map(a => `${a.floor}:${a.combo.id}`);
const meta = (() => { let m = {}; try { m = JSON.parse(store.get(META)) || {}; } catch { /* ทำเนียบอ่านไม่ออก เริ่มใหม่ */ } const ids = (v, map) => (Array.isArray(v) ? [...new Set(v.filter(i => typeof i === 'string' && map[i]))] : []); return { high: Number.isFinite(m.high) ? m.high : 0, combos: ids(m.combos, E.C), discoveredShops: ids(m.discoveredShops, E.S), codes: E.codeList(m.codes), perks: ids(m.perks, { fanSign: 1 }), lastSeenVersion: typeof m.lastSeenVersion === 'string' ? m.lastSeenVersion : '' }; })(); // codes/perks = โค้ดถาวรของเครื่องนี้ อยู่ข้ามรอบ
const T = E.data.brand, fillText = (t, o) => t.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');

function loadSave() {
  const raw = store.get(KEY);
  if (!raw) return null;
  let out = null;
  try { out = E.normalize(JSON.parse(raw)); } catch { /* เซฟอ่านไม่ออก เก็บสำเนาไว้ด้านล่าง */ }
  if (!out) store.set(`${KEY}.broken`, raw);
  return out;
}
const collect = () => { meta.discoveredShops = [...new Set([...meta.discoveredShops, ...s.unlockedShops])]; };
function save() {
  if (!store.set(KEY, JSON.stringify(s)) && !saveWarned) { saveWarned = true; toast('เครื่องนี้บันทึกเกมไม่ได้ ใช้รหัสเซฟในตั้งค่าแทน'); }
  meta.combos = [...new Set([...meta.combos, ...s.combosFound])];
  collect();
  store.set(META, JSON.stringify(meta));
}

// ---------- แถบบน / แถบล่าง / ตึก ----------
function render(floats = null) {
  combosOn = comboKeys();
  const c = calendar(s.turn), t = E.traffic(s), ready = s.fever >= 100 && !s.feverOn;
  $('#hud').innerHTML = `<div class="row"><button class="starbtn grow" data-act="goal" aria-label="${s.star} ดาว ดูเงื่อนไขอัปดาว"><span class="starhead"><b>${s.star} ดาว · ${STAR_NAMES[s.star]}</b></span><span class="starrow"><span class="stars">${[1, 2, 3, 4, 5].map(i => star(i <= s.star)).join('')}</span><em class="goalhint">${s.star < 5 ? 'อัปดาว ›' : 'บิล·ฤดู ›'}</em></span></button><button class="small" data-act="album">คอมโบ/ร้าน</button><button class="small" data-act="settings">ตั้งค่า</button></div>
  <div class="row"><div class="date grow"><b>${dateText(s.turn)}</b>${SEASONS[c.season].name}${s.endless ? ' · Endless' : ` · ${Math.min(s.turn, MAIN_TURNS)}/${MAIN_TURNS}`}</div><button class="fever${ready || s.feverOn ? ' ready' : ''}" data-act="fever"><i style="width:${s.fever}%"></i><span>${s.feverOn ? 'นาทีทอง x2!' : ready ? 'เปิดนาทีทอง' : `Fever ${Math.floor(s.fever)}%`}</span></button></div>
  <div class="stats"><div>฿ <b class="${s.cash < 0 ? 'neg' : ''}">${baht(s.cash)}</b></div><div>คน <b>${t.total}</b></div><div>เรต <b>${Math.floor(s.rating)}</b></div></div>`;
  const free = E.builtFloors(s).reduce((n, f) => n + E.slotCount(s, f), 0) - s.shops.reduce((n, x) => n + E.S[x.id].size, 0);
  const badge = n => (n ? `<span class="badge">${n}</span>` : '');
  $('#dock').innerHTML = `<button data-act="tray">รับร้าน${badge(free ? s.tray.length : 0)}</button><button data-act="build">ต่อเติม<br>ลงทุน</button><button data-act="plaza">กิจกรรม<br>คำขอ${badge(s.requests.length)}</button>${clockBtn()}`;
  $('#stage').className = c.season;
  const w = world(E, s, meta.perks);
  view.W = w.W; view.H = w.H;
  redraw[floats ? 'patch' : 'full'](w.svg); // จบเทิร์นเปลี่ยนเฉพาะจุดที่ต่าง นอกนั้นวาดใหม่ทั้งตึก
  if (placing) markSlots();
  const hint = $('#hint');
  hint.hidden = !(placing || (s.turn === 1 && s.shops.length === 1));
  hint.innerHTML = placing ? `<span>${placing.uid ? 'ย้าย' : 'วาง'}${E.S[placing.id].name} ${placing.uid ? 'แตะที่ว่าง หรือร้านที่จะสลับ' : 'แตะล็อกกรอบเขียว'}</span><button data-act="cancelPlace">ยกเลิก</button>` : '<span>แตะ “รับร้าน” ด้านล่าง วางเสร็จแล้วเวลาเดินเอง</span>';
  layout();
  if (floats) floatSales(floats, w.y);
}
// ---------- ปุ่มเดินเวลา: กดวน พัก / 1x / 2x เกจเต็มแล้วจบเทิร์นเอง ----------
const CLOCK = [['พัก', 'M5 3h5v18H5zM14 3h5v18h-5z', 'เวลาหยุดอยู่ แตะเพื่อเดินเวลา'], ['1x', 'M6 3l15 9-15 9z', 'เวลาเดินปกติ แตะเพื่อเปลี่ยน'], ['2x', 'M2 4l10 8-10 8zM12 4l10 8-10 8z', 'เวลาเดินเร็ว แตะเพื่อเปลี่ยน']];
const clockFace = () => { const [t, d] = CLOCK[clock.speed]; return `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg><span>${t}</span>`; };
const gaugeAt = () => `scaleX(${clock.progress.toFixed(4)})`;
const clockBtn = () => `<button class="go clock${clock.autoPaused ? ' held' : ''}" data-act="speed" data-speed="${clock.speed}" aria-label="${CLOCK[clock.speed][2]}"><span class="face">${clockFace()}</span><i class="gauge"><i style="transform:${gaugeAt()}"></i></i></button>`;
function paintClock() {
  const b = $('#dock .clock');
  if (!b) return;
  if (b.dataset.speed !== String(clock.speed)) { b.dataset.speed = clock.speed; b.setAttribute('aria-label', CLOCK[clock.speed][2]); b.querySelector('.face').innerHTML = clockFace(); }
  b.classList.toggle('held', clock.autoPaused);
  b.querySelector('.gauge i').style.transform = gaugeAt();
}
// ยอดขายลอยจาก 5 ร้านที่ขายดีสุด ขนาดและระยะลอยเท่าเดิมทุกระดับซูม
const BAG = '<path d="M1 6h16l1.500 13h-19z" fill="#df7a4c" stroke="#fff" stroke-width="1.500"/><path d="M5 9V5q0-4 4-4t4 4v4" fill="none" stroke="#8a3a20" stroke-width="2"/>';
const HEART = '<path d="M9 18Q-1 11 1 5.500 3.500 0 9 5q5.500-5 8 .5Q19 11 9 18z" fill="#d9435f" stroke="#fff" stroke-width="1.500"/>';
function floatSales(by, y) {
  const top = s.shops.filter(x => by[x.uid] > 0).sort((a, b) => by[b.uid] - by[a.uid]).slice(0, 5);
  $('#world').insertAdjacentHTML('beforeend', top.map((x, i) => {
    const text = `+฿${baht(by[x.uid])}`, half = text.length * 5 + 12, hot = E.floorCombos(s, x.floor).some(c => c.shops.includes(x.id));
    return `<g transform="translate(${DIM.core + (x.slot + E.S[x.id].size / 2) * DIM.slot},${y[x.floor] + 62}) scale(${(1 / view.k).toFixed(4)})"><g class="float" style="--i:${i}"><g transform="translate(${-half},-15)">${hot ? HEART : BAG}</g><text x="${24 - half}">${text}</text></g></g>`;
  }).join(''));
}
function markSlots() {
  for (const g of document.querySelectorAll('.slot')) {
    const f = g.dataset.floor, i = +g.dataset.slot, p = target(f, i);
    if (p?.swap) { g.classList.add('can'); continue; }
    if (!p) { g.classList.add('dim'); continue; }
    const v = E.preview(s, placing.id, f, p.slot, placing.uid || 0);
    g.classList.add('can'); if (v.troubles > 0) g.classList.add('warn'); else if (v.combos.length) g.classList.add('combo');
    const tip = v.troubles > 0 ? 'ร้านตีกัน!' : v.combos.length ? 'ติดคอมโบ!' : '';
    if (tip) g.insertAdjacentHTML('beforeend', `<text class="tip" x="${DIM.slot / 2}" y="88" text-anchor="middle">${tip}</text>`);
  }
}
// หาจุดวางจากล็อกที่แตะ ร้าน 2 ล็อกแตะช่องซ้ายหรือขวาก็ได้
function target(f, i) {
  const ignore = placing.uid ? [placing.uid] : [], size = E.S[placing.id].size;
  for (const slot of size > 1 ? [i, i - 1] : [i]) if (E.fits(s, placing.id, f, slot, ignore)) {
    const me = placing.uid && E.byUid(s, placing.uid);
    if (!me || me.floor !== f || me.slot !== slot) return { slot };
  }
  const o = E.shopAt(s, f, i);
  return placing.uid && o && o.uid !== placing.uid && E.S[o.id].size === size ? { slot: i, swap: true } : null;
}

// ---------- ซูม / ปัด: ใช้ตัวคูณเดียวทั้งแกน X และ Y เสมอ ----------
const view = { W: 400, H: 400, r: Math.max(1, Math.min(6, parseFloat(store.get(ZOOM)) || 1)), auto: !parseFloat(store.get(ZOOM)), x: null, y: null, k: 1 };
function layout() {
  const { width: w, height: h } = $('#stage').getBoundingClientRect();
  if (!w || !h) return;
  const fit = Math.min(w / view.W, h / view.H), max = Math.max(2.4, fit * 1.8);
  if (view.auto) view.r = Math.max(1, .68 / fit); // ยังไม่เคยซูมเอง: ตึกกว้างแค่ไหนป้ายก็ยังอ่านออก
  const k = Math.min(max, fit * view.r), vw = view.W * k, vh = view.H * k;
  view.fit = fit; view.max = max; view.k = k; view.r = k / fit;
  view.x = vw <= w ? (w - vw) / 2 : Math.min(0, Math.max(w - vw, view.x ?? 0));
  view.y = vh <= h ? h - vh - Math.min(70, (h - vh) * .25) : Math.min(0, Math.max(h - vh, view.y ?? h - vh));
  $('#world').setAttribute('transform', `translate(${view.x.toFixed(2)} ${view.y.toFixed(2)}) scale(${k.toFixed(4)})`);
}
function zoomTo(r, cx, cy) {
  view.auto = false;
  const b = $('#stage').getBoundingClientRect(), x = cx ?? b.width / 2, y = cy ?? b.height / 2, old = view.k;
  const k = Math.max(view.fit, Math.min(view.max, r * view.fit));
  view.x = x - (x - view.x) * k / old; view.y = y - (y - view.y) * k / old; view.r = k / view.fit;
  layout();
  store.set(ZOOM, view.r.toFixed(3));
}
const stage = $('#stage'), fingers = new Map();
let dragged = false, pinch = 0;
const local = e => { const b = stage.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('#zoom,#hint')) return;
  if (!fingers.size) dragged = false;
  fingers.set(e.pointerId, { ...local(e), sx: e.clientX, sy: e.clientY });
  if (fingers.size === 2) { pinch = gap(); dragged = true; }
});
addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId); if (!f) return;
  const p = local(e);
  if (!dragged && Math.hypot(e.clientX - f.sx, e.clientY - f.sy) < 8) return;
  dragged = true; stage.classList.add('moving');
  if (fingers.size === 1) { view.x += p.x - f.x; view.y += p.y - f.y; layout(); }
  Object.assign(f, p);
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = gap(); zoomTo(view.r * d / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2); pinch = d; }
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { fingers.delete(e.pointerId); if (!fingers.size) stage.classList.remove('moving'); });
stage.addEventListener('wheel', e => { e.preventDefault(); const p = local(e); if (e.ctrlKey) zoomTo(view.r * Math.exp(-e.deltaY / 400), p.x, p.y); else { view.x -= e.deltaX; view.y -= e.deltaY; layout(); } }, { passive: false });
new ResizeObserver(layout).observe(stage);

// ---------- แผ่นป๊อปอัป ----------
const dlg = $('#sheet');
let locked = false, onClose = null;
function sheet(title, body, { center = false, lock = false, closed = null } = {}) {
  onClose = null;
  locked = lock;
  dlg.className = center ? 'center' : '';
  if (!dlg.open) audio.sfx('open');
  dlg.innerHTML = `<div class="head"><h2 id="sheet-title">${title}</h2>${lock ? '' : '<button class="close" data-act="close" aria-label="ปิด">×</button>'}</div><div class="body">${body}</div>`;
  if (!dlg.open) dlg.showModal();
  onClose = closed;
}
function closeSheet() { if (dlg.open) { audio.sfx('close'); dlg.close(); } }
dlg.addEventListener('close', () => { const f = onClose; onClose = null; locked = false; f?.(); });
dlg.addEventListener('cancel', e => { if (locked) e.preventDefault(); else audio.sfx('close'); });
dlg.addEventListener('click', e => { if (e.target === dlg && !locked) closeSheet(); });
// เก็บตัวอ้างอิงไว้ เพราะเปลี่ยนเนื้อหา dialog แล้วแถบนี้หลุดจากหน้าได้
const toastEl = $('#toast');
let toastTimer;
function toast(text) { const t = toastEl; t.textContent = text; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2600); }
// แถบปลดล็อกแยกจาก toast ปกติ เพราะมักเด้งพร้อมข้อความวางร้านหรือคอมโบ
const brandEl = $('#brand-toast');
let brandTimer;
function announce(ids = []) {
  if (!ids.length) return;
  albumTab = 'shops';
  brandEl.textContent = ids.length > 1 ? fillText(T.toastMany, { n: ids.length }) : fillText(T.toastOne, { shop: E.S[ids[0]].name });
  brandEl.classList.add('on'); clearTimeout(brandTimer); brandTimer = setTimeout(() => brandEl.classList.remove('on'), 4200);
  audio.sfx('star');
}
const say = r => { if (!r.ok) toast(r.why); return r.ok; };

const TAG = { anchor: ['แม่เหล็กดึงคน', 'good'], smell: ['กลิ่นแรง', 'bad'], sound: ['เสียงดัง', 'bad'], hatesSmell: ['แพ้กลิ่น', ''], hatesSound: ['แพ้เสียง', ''] };
const tags = d => `<div class="tags">${[...d.tags.map(t => `<i class="${TAG[t][1]}">${TAG[t][0]}</i>`), d.size > 1 ? '<i>ใช้ 2 ล็อก</i>' : ''].join('')}</div>`;
const pic = (p, bg, icon = '', mood) => `<div class="pic" style="background:${bg}">${bust(p, mood)}${icon}</div>`;
const regularPic = id => pic(REGULARS[id] || { top: '#b9a88c' }, '#f6ead2'); // ลูกค้าที่ยังไม่มีภาพ ใช้ตัวกลางแทน
const shopPic = (id, mood) => pic(OWNERS[id], CAT[E.S[id].cat][0], shopIcon(id), mood);

// ป้ายใบ้คอมโบ: บอกแค่ทางที่ใกล้ครบที่สุดทางเดียว
function comboTag(id) {
  const h = E.comboHints(s, id)[0];
  if (!h) return '';
  const text = h.swap ? (h.left ? `เข้าชุดกับ ${h.floor} · ต้องเปลี่ยนร้าน` : `เปลี่ยนร้านที่ ${h.floor} แล้วครบคอมโบ`) : h.left ? `ต่อคอมโบที่ ${h.floor} · ขาดอีก ${h.left}` : `วางที่ ${h.floor} ครบคอมโบ`;
  return `<div class="tags combotip"><i class="${h.left ? '' : 'good'}">${text}</i></div>`;
}
let scoutedLine = 0;
const trayTag = id => (id === s.invitedShopId ? `<div class="tags"><i class="vip">${T.tagInvited}</i></div>` : s.newInTray.includes(id) ? `<div class="tags"><i class="new">${T.tagNew}</i></div>` : '');
function scoutBtn(at) {
  const cost = E.scoutCost(s), poor = s.cash < cost, room = at ? `data-f="${at.f}" data-i="${at.i}"` : '';
  return `<div class="acts"><button class="btn wide" data-act="scout" ${room} ${poor ? 'disabled' : ''}>${fillText(poor ? T.scoutPoor : T.scout, { cost: baht(cost) })}</button></div>${s.refreshCountThisMonth ? `<p class="muted after">${T.scoutAgain}</p>` : ''}`;
}
function traySheet(at = null) {
  const list = s.tray.map(id => {
    const d = E.S[id], room = E.builtFloors(s).some(f => Array.from({ length: E.slotCount(s, f) }, (_, i) => i).some(i => E.fits(s, id, f, i)));
    const here = at ? E.fits(s, id, at.f, at.i) || (d.size > 1 && E.fits(s, id, at.f, at.i - 1)) : room;
    const act = at ? `data-act="putHere" data-f="${at.f}" data-i="${at.i}"` : 'data-act="pickShop"';
    return `<div class="card">${shopPic(id)}<div>${trayTag(id)}<b>${d.name}</b><span>ค่าเช่า ${baht(d.rent)}/เดือน · กำลังซื้อ ${d.spend}</span>${tags(d)}${comboTag(id)}</div><button class="btn main" ${act} data-id="${id}" ${here ? '' : 'disabled'}>${here ? 'รับ' : 'ที่ไม่พอ'}</button></div>`;
  }).join('');
  sheet(at ? `ล็อกว่าง ${at.f}` : 'ร้านที่มาสมัคร', `${list || '<p>รับครบแล้ว ร้านใหม่มาต้นเดือนหน้า</p>'}<p class="muted">เปลี่ยนรายชื่อต้นเดือน · ดูสูตรใน “คอมโบ/ร้าน”</p>${scoutBtn(at)}`);
}
function shopSheet(x) {
  const d = E.S[x.id], bad = E.troubles(s, x), combos = E.floorCombos(s, x.floor).filter(c => c.shops.includes(x.id)), t = E.traffic(s), up = E.levelCost(x), mood = E.mood(s, x, t);
  const why = { smell: 'โดนกลิ่นกวน GP -30%', sound: 'โดนเสียงกวน GP -30%', price: 'ขายแข่งกับร้านข้างๆ GP หาร 2' }, kinds = [...new Set(bad.map(p => p.kind))];
  const fix = k => { const i = E.data.upgrades.fixtures[k]; return kinds.includes(k) ? `<button class="btn main wide" data-act="fix" data-kind="${k}" data-uid="${x.uid}">ติด${i.name} ${baht(i.cost)}</button>` : ''; };
  sheet(`${d.name} Lv.${x.level}`, `<div class="card">${shopPic(x.id, mood)}<div><b>${d.owner} · ${{ happy: 'ยิ้มแย้ม', main: 'เฉยๆ', sleepy: 'ง่วง ลูกค้าน้อย', angry: 'หน้ามุ่ย' }[mood]}</b><span>ชั้น ${x.floor} · คนผ่าน ${t.byFloor[x.floor]} คน</span>${tags(d)}</div><span></span></div>
  <div class="receipt"><div><span>GP ต่อเทิร์น (คาด)</span><b>฿${baht(E.gpOf(s, x, t))}</b></div><div><span>ค่าเช่าต่อเดือน</span><b>฿${baht(E.rentOf(s, x))}</b></div><div><span>ลูกค้าหลัก</span><b>${d.groups.map(g => GROUPS[g]).join(', ')}</b></div></div>
  <ul class="notes">${combos.map(c => `<li class="good">ติดคอมโบ ${c.name}</li>`).join('')}${kinds.map(k => `<li class="bad">${why[k]}</li>`).join('')}${E.shopMods(s, x).map(m => `<li class="${m.mul < 1 ? 'bad' : 'good'}">เรื่องวุ่นในห้าง GP x${+m.mul.toFixed(2)} อีก ${m.to - s.turn + 1} เทิร์น</li>`).join('')}${t.byFloor[x.floor] < 15 ? '<li class="bad">ชั้นนี้คนน้อยเกินไป ต้องมี 15 คนขึ้นไป</li>' : ''}${x.bad ? `<li class="warn">ไม่พอใจ ${x.bad}/4 เทิร์น ครบแล้วย้ายออก</li>` : ''}</ul>
  <div class="acts">${fix('smell')}${fix('sound')}<button class="btn" data-act="level" data-uid="${x.uid}" ${up ? '' : 'disabled'}>${up ? `อัปเกรด ${baht(up)}` : 'เลเวลสูงสุด'}</button><button class="btn" data-act="moveShop" data-uid="${x.uid}">ย้าย/สลับ ${baht(E.moveCost(x))}</button><button class="btn danger wide" data-act="evictAsk" data-uid="${x.uid}">รื้อร้านออก (เรตติ้ง -2)</button></div>`);
}
const GROUP = { floor: 'ขยายตึก', hub: 'ทางเข้า', common: 'ส่วนกลาง', roof: 'ดาดฟ้า', area: 'ลงทุนรอบห้าง' };
function buildSheet() {
  const all = E.catalog(s);
  const row = i => `<div class="card plain ${i.lock ? 'off' : ''}"><div><b>${i.name}</b><span>${i.text}</span></div><button class="btn" data-act="buy" data-key="${i.key}" ${i.done || i.lock || s.cash < i.cost ? 'disabled' : ''}>${i.done ? 'มีแล้ว' : i.lock || baht(i.cost)}</button></div>`;
  const pos = dlg.open && dlg.dataset.view === 'build' ? dlg.querySelector('.body')?.scrollTop : 0;
  sheet('ต่อเติมและลงทุน', `<p>เงินสด <b>฿${baht(s.cash)}</b></p>${Object.entries(GROUP).map(([g, name]) => `<h3>${name}</h3>${all.filter(i => i.group === g).sort((a, b) => a.done - b.done || (a.lock || '').localeCompare(b.lock || '')).map(row).join('')}`).join('')}`);
  dlg.dataset.view = 'build'; dlg.querySelector('.body').scrollTop = pos || 0;
}
function plazaSheet() {
  const late = calendar(s.turn).late, why = s.event ? `จองแล้ว: ${E.EV[s.event].name}` : late ? 'จองได้เฉพาะต้นเดือน' : s.plazaOff === s.turn ? 'กองถ่ายใช้ลานอยู่ เดือนหน้าค่อยจอง' : 'จองแล้วมีผลทันที 1 เทิร์น งานเดิมต้องเว้น 1 เดือน';
  sheet('กิจกรรมและคำขอ', `<h3>ลูกค้าขอมา</h3>${s.requests.map(q => { const r = E.R[q.who], w = r.reward; return `<div class="card">${regularPic(r.id)}<div><b>${r.name}</b><span>“${r.ask}”</span><div class="tags"><i>เหลือ ${q.until - s.turn + 1} เทิร์น</i><i class="good">+${baht(w.cash)}${w.rating ? ` · เรต +${w.rating}` : ''}${w.fever ? ` · Fever +${w.fever}%` : ''}${w.traffic ? ` · คน +${w.traffic}` : ''}</i></div></div><span></span></div>`; }).join('') || '<p class="muted">ตอนนี้ยังไม่มีคำขอ</p>'}
  <h3>ลานกิจกรรมชั้น 1</h3><p class="muted">${why}</p>${E.data.events.atrium.map(e => `<div class="card plain"><div><b>${e.name}</b><span>${e.text}</span><div class="tags"><i class="${E.inSeason(s, e.id) ? 'good' : ''}">${E.inSeason(s, e.id) ? 'ตรงฤดู! ' : ''}${e.hotText}</i></div></div><button class="btn" data-act="event" data-id="${e.id}" ${E.eventBlock(s, e.id) || s.cash < E.eventCost(s, e.id) ? 'disabled' : ''}>${E.eventBlock(s, e.id).startsWith('เพิ่งจัด') ? 'พักก่อน' : baht(E.eventCost(s, e.id))}</button></div>`).join('')}`);
}
function goalSheet() {
  const goals = E.starGoal(s);
  sheet(s.star < 5 ? `เป้าหมาย ${s.star + 1} ดาว · ${STAR_NAMES[s.star + 1]}` : 'ครบ 5 ดาวแล้ว', `${goals.map(g => `<p><b>${g.label}</b> ${g.now}/${g.need} ${g.done ? '<span class="good">ผ่านแล้ว</span>' : ''}</p><div class="bar"><i style="width:${Math.min(100, g.now / g.need * 100)}%"></i></div>`).join('') || '<p>ไม่มีดาวให้เก็บแล้ว เหลือแต่เก็บค่าเช่า</p>'}<h3>${SEASONS[calendar(s.turn).season].name}ตอนนี้</h3><p>${SEASONS[calendar(s.turn).season].text}</p><h3>บิลสิ้นเดือน (คาด)</h3><p>฿${baht(E.billOf(s) + E.upkeepOf(s))}${s.careStar > 2 ? ` · รวมค่าดูแลตึก ${baht(E.upkeepOf(s))}` : ''}</p>${s.careStar < s.star ? `<p class="bad">เดือนหน้าค่าดูแลตึกขึ้นเป็นราว ฿${baht(E.upkeepOf(s, undefined, s.careStar + 1))}</p>` : ''}<p class="muted">ตั้งแต่ 3 ดาวมีค่าดูแลตึก ยิ่งดาวสูงและชั้นเยอะยิ่งแพง</p>`);
}
// ร้านที่ยังล็อก: เงาดำและเงื่อนไข / ปลดแล้ว: ข้อมูลร้าน คำทักเจ้าของ และปุ่มส่งเทียบเชิญ
function brandCard(d) {
  const size = d.size > 1 ? T.size2 : T.size1;
  if (!s.unlockedShops.includes(d.id)) {
    const { now } = E.unlockProgress(s, d.id), seen = meta.discoveredShops.includes(d.id);
    return `<div class="card brand locked"><div class="shade">${shopPic(d.id)}</div><div><b>${seen ? esc(d.name) : T.lockedName}</b><div class="tags"><i>${size}</i><i>${d.star} ดาว</i></div><span>${esc(d.unlock.hint)}</span><br><span class="muted">(${esc(fillText(now.combo ? 'ตอนนี้ {star}/4 ดาว · เคยติดคอมโบแล้ว' : d.unlock.now, now))})</span></div></div>`;
  }
  const why = E.inviteBlock(s, d.id), cost = baht(E.inviteCost(s, d.id)), text = !why && s.inviteTickets ? T.inviteFree : { wait: fillText(T.inviteWait, { turns: s.inviteCooldown }), poor: fillText(T.invitePoor, { cost }), tray: T.inviteInTray }[why] || fillText(T.invite, { cost });
  return `<div class="card brand">${shopPic(d.id)}<div><b>${esc(d.name)}</b><span>ค่าเช่า ${baht(d.rent)}/เดือน · กำลังซื้อ ${d.spend}</span><div class="tags"><i>${size}</i><i>${d.star} ดาว</i>${s.newPlus && why !== 'star' ? `<i class="good">${T.inviteDiscount}</i>` : ''}</div></div><p class="hello">${esc(d.owner)}: “${esc(d.hello)}”</p>${why === 'star' ? '' : `<button class="btn" data-act="invite" data-id="${d.id}" ${why ? 'disabled' : ''}>${text}</button>`}</div>`;
}
function brandTab() {
  const all = E.data.shops.length, full = meta.discoveredShops.length === all, here = s.unlockedShops.length;
  return `${full ? `<p class="good"><b>${fillText(T.complete, { all })}</b></p>` : ''}${here < meta.discoveredShops.length ? `<p class="muted">รอบนี้ปลดล็อกแล้ว ${here}/${all}</p>` : ''}${s.inviteTickets ? `<p class="good"><b>${fillText(T.inviteTicket, { n: s.inviteTickets })}</b></p>` : ''}${s.star < 2 ? `<p class="muted">${T.inviteStar}</p>` : ''}${[1, 2, 3, 4].map(n => `<h3>${n} ดาว</h3>${E.data.shops.filter(d => d.star === n).map(brandCard).join('')}`).join('')}`;
}
let albumTab = 'combos';
function albumSheet(keep = false) {
  collect(); // เซฟเก่าที่เพิ่งโหลดยังไม่เคยบันทึกลงทำเนียบ
  const pos = keep ? dlg.querySelector('.body')?.scrollTop : 0, tab = (id, text) => `<button class="btn${albumTab === id ? ' main' : ''}" data-act="albumTab" data-tab="${id}" aria-pressed="${albumTab === id}">${text}</button>`;
  sheet('คอมโบและทำเนียบร้าน', `<div class="acts tabs">${tab('shops', fillText(T.tab, { n: meta.discoveredShops.length, all: E.data.shops.length }))}${tab('combos', 'คอมโบ·ลูกค้า')}</div>${albumTab === 'shops' ? brandTab() : comboTab()}`);
  if (pos) dlg.querySelector('.body').scrollTop = pos;
}
function comboTab() {
  const on = E.activeCombos(s).map(a => a.combo.id);
  const lockHints = ids => ids.filter(i => !s.unlockedShops.includes(i) && E.S[i].unlock?.hint)
    .map(i => `<div class="lockhint">ล็อก: <strong>${esc(E.S[i].short)}</strong> (${esc(E.S[i].unlock.hint)})</div>`).join('');
  return `<p class="muted">วาง 3 ร้านนี้บนชั้นเดียวกันเพื่อติดคอมโบ</p>${E.data.combos.map(c => `<div class="card plain"><div><b>${c.name}</b><span>${c.shops.map(i => E.S[i].short).join(' + ')}</span><br><span class="good">${c.text}</span>${c.wing ? '<br><span class="muted">ต้องต่อปีกข้างก่อน</span>' : ''}${lockHints(c.shops)}</div><span class="${s.combosFound.includes(c.id) ? 'good' : 'muted'}">${on.includes(c.id) ? 'ติดอยู่' : s.combosFound.includes(c.id) ? 'เคยทำ' : 'ยังไม่เคย'}</span></div>`).join('')}
  <h3>ลูกค้าประจำ</h3>${E.data.regulars.map(r => `<div class="card">${regularPic(r.id)}<div><b>${r.name} · Rank ${E.rank(s, r.id)}/5</b><span>ชอบ ${r.favs.map(i => E.S[i].short).join(', ')}</span><br><span class="good">เต็ม 5: ${r.perkText}</span></div><span></span></div>`).join('')}`;
}
const xmasPref = () => { const v = store.get(XMAS); return v === '1' ? true : v === '0' ? false : isXmasDate(); };
const xmasText = () => `ธีมคริสต์มาส: ${s.xmasMode ? 'เปิด' : 'ปิด'}`;
const xmasBtn = () => `<button class="btn wide" data-act="xmas" aria-pressed="${s.xmasMode}">${xmasText()}</button>`;

const SOUND = { sfx: 'เสียงเอฟเฟกต์ (SFX)', bgm: 'เพลงประกอบ (BGM)' };
const soundText = k => `${SOUND[k]}: ${audio.prefs[k] ? 'เปิด' : 'ปิด'}`;
const soundBtn = k => `<button class="btn wide" data-act="sound" data-kind="${k}" aria-pressed="${audio.prefs[k]}">${soundText(k)}</button>`;
// ลิงก์เพจมาจาก data/codes.json ยังไม่ใส่ = โชว์ข้อความเฉยๆ ไม่มีลิงก์เสีย
const pageLink = () => { const u = E.data.codes.pageUrl, t = 'ดูโค้ดล่าสุดได้ที่หน้าเพจ'; return /^https:\/\//.test(u) ? `<a class="pagelink" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>` : `<p class="muted">${t}</p>`; };
function redeemCode() {
  const box = $('#redeem'), msg = $('#redeem-msg'), r = E.redeem(s, box.value, meta);
  msg.className = r.ok ? 'good' : 'bad'; msg.textContent = r.ok ? `รับสำเร็จ! ${r.text}` : r.why;
  if (!r.ok) return audio.sfx('bad');
  box.value = ''; done(r, '', 'star');
}
function settingsSheet() {
  sheet('ตั้งค่า', `<h3>วิธีเล่นสั้นๆ</h3><p>ต้นเดือนรับร้านและจองกิจกรรม ปลายเดือนเก็บค่าเช่าแล้วจ่ายบิล วางร้านให้ติดคอมโบ เลี่ยงกลิ่นกับเสียงกวน ปั้นให้ถึง 3 ดาวใน 3 ปี</p><p>ปุ่มมุมขวาล่างคุมเวลา กดวนได้ พัก · 1x · 2x เกจเต็มคือผ่านครึ่งเดือน เปิดหน้าต่างหรือวางร้านอยู่ เวลาหยุดรอให้เอง</p>
  <h3>กรอกโค้ดรับของ</h3><div class="redeem"><input id="redeem" maxlength="60" aria-label="โค้ดรับของ" placeholder="พิมพ์โค้ดที่นี่" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done"><button class="btn main" data-act="redeem">ยืนยัน</button></div><p id="redeem-msg" role="status"></p>${pageLink()}
  <h3>รหัสย้ายเครื่อง</h3><textarea id="code" aria-label="รหัสเซฟ" spellcheck="false" placeholder="กดสร้างรหัส หรือวางรหัสจากเครื่องอื่น"></textarea><div class="acts"><button class="btn" data-act="export">สร้างและคัดลอก</button><button class="btn" data-act="import">โหลดรหัสนี้</button><button class="btn wide" data-act="guide">ภาพสอนเปิดใน Safari / Chrome</button></div>
  <h3>เสียง</h3><div class="acts">${soundBtn('sfx')}${soundBtn('bgm')}</div>
  <h3>ธีม</h3><div class="acts">${xmasBtn()}</div><p class="muted">เมื่อเปิด ลานชั้น 1 ได้บัฟคนเดิน +10% (เปิดอัตโนมัติ 20 ธ.ค.–5 ม.ค.)</p>
  <h3>เกม</h3><p class="muted">คะแนนสูงสุด ${baht(meta.high)} · v${VERSION}</p><div class="acts"><button class="btn danger wide" data-act="restartAsk">เริ่มห้างใหม่</button></div>${coffeeBtn()}${CREDIT}`);
}
function logo() {
  return `<svg class="logo" viewBox="0 0 340 170" role="img" aria-label="เจ้าของห้าง"><path d="M0 0h340v170H0z" fill="#8fcfcf"/><path d="M18 70h304v100H18z" fill="#3f8f93"/><path d="M28 96h62v74H28zM98 96h62v74H98zM180 96h62v74h-62zM250 96h62v74h-62z" fill="#d8efeb"/><path d="M0 162h340v8H0z" fill="#d9cfba"/><path d="M52 12h236v62H52z" fill="#173f42" opacity=".3" transform="translate(4 5)"/><path d="M52 12h236v62H52z" fill="#e4573d"/><path d="M59 19h222v48H59z" fill="#fff3d1"/><text x="170" y="54" text-anchor="middle" font-size="31" font-weight="800" fill="#b23a25">เจ้าของห้าง</text>${[['twenty', 30], ['boba', 104], ['cafe', 188], ['market', 258]].map(([i, x], n) => `<g transform="translate(${x},92) scale(.5)">${person(OWNERS[i], n % 2 ? 'happy' : 'main')}</g>`).join('')}</svg>`;
}
function titleSheet(old) {
  sheet('กู้ชีพห้างเก่าใกล้ร้าง', `${logo()}<p>มีเวลา 3 ปี ปั้นให้ถึง 3 ดาว ก่อนธนาคารจะมาชวนคุย</p>${old ? `<button class="btn main" style="width:100%;margin-bottom:14px" data-act="continue">เล่นต่อ · ${dateText(old.turn)}</button>` : ''}<label for="mall">ชื่อห้าง</label><input id="mall" maxlength="24" value="ห้างเก่าหน้าปากซอย" autocomplete="off"><div class="acts"><button class="btn ${old ? '' : 'main'} wide" data-act="${old ? 'restartAsk' : 'start'}">${old ? 'เริ่มห้างใหม่' : 'รับช่วงกิจการ'}</button></div>${coffeeBtn()}${CREDIT}`, { center: true, lock: true });
}

// ---------- เปิดห้างและคิวป๊อปอัป ----------
const modal = (title, body, opt) => new Promise(r => sheet(title, body, { center: true, ...opt, closed: r }));
const nextBtn = (t = 'ไปต่อ') => `<div class="acts"><button class="btn main wide" data-act="close">${t}</button></div>`;
const noteList = n => (n.length ? `<ul class="notes">${n.map(x => `<li class="${x.type}">${x.text}</li>`).join('')}</ul>` : '');
async function endTurn() {
  if (busy) return;
  placing = null;
  const r = E.endTurn(s);
  if (!say(r)) { if (s.drama) dramaSheet(); else if (s.ended) endSheet(); return; }
  busy = true; save(); render(r.byUid);
  await wait(calm.matches ? 60 : 1250);
  const first = r.monthGp - r.gp, net = r.monthGp + r.rent - r.bill, cash = r.gp + r.rent - r.bill; // ค่าดูแลตึกคิดจากทั้งเดือน กำไรจึงต้องนับทั้งเดือนด้วย
  if (r.late) audio.sfx(net < 0 ? 'cashDown' : 'cashUp');
  if (r.late) await modal(`ใบสรุป ${dateText(r.turn)}`, `<div class="receipt">${first > 0 ? `<div><span>GP ครึ่งเดือนแรก</span><b>+${baht(first)}</b></div>` : ''}<div><span>GP ครึ่งเดือนหลัง${r.fever ? ' (x2)' : ''}</span><b>+${baht(r.gp)}</b></div><div><span>ค่าเช่าทั้งเดือน</span><b>+${baht(r.rent)}</b></div><div><span>บิลประจำเดือน</span><b class="bad">-${baht(r.bill - r.upkeep)}</b></div>${r.upkeep ? `<div><span>ค่าดูแลตึก</span><b class="bad">-${baht(r.upkeep)}</b></div>` : ''}<div class="sum"><span>${net < 0 ? 'ขาดทุน' : 'กำไร'}ทั้งเดือน</span><span>${signed(net)}</span></div></div>${first > 0 ? `<p class="muted">GP ครึ่งเดือนแรกเข้าเงินสดไปแล้ว รอบนี้เงินสด ${signed(cash)}</p>` : ''}<p class="muted">คนเดิน ${r.traffic} · เรตติ้ง ${r.ratingDelta >= 0 ? '+' : ''}${r.ratingDelta}</p>${noteList(r.notes)}${nextBtn()}`);
  else if (r.notes.length) await modal('ข่าวในห้าง', `<p>GP ครึ่งเดือนแรก <b>+${baht(r.gp)}</b></p>${noteList(r.notes)}${nextBtn()}`);
  else toast(`GP ครึ่งเดือนแรก +${baht(r.gp)}`);
  if (r.year) { const y = r.year; await modal(`รางวัลห้างประจำปีที่ ${y.year}`, `<div class="big"><b>อันดับ ${y.place}</b>${y.prize ? `รับ ฿${baht(y.prize.cash)} · เรตติ้ง +${y.prize.rating}` : 'ปีหน้าเอาใหม่'}</div><div class="receipt">${y.table.map((x, i) => `<div class="${x.me ? 'me' : ''}"><span>${i + 1}. ${esc(x.name)}</span><span>${baht(x.score)}</span></div>`).join('')}</div><p class="muted">กำไรดำเนินงาน ${signed(y.net)} · ลงทุน ${baht(y.invest)} · ลูกค้า ${baht(y.visitors)} คน${y.best ? `<br>ร้านทำเงินสูงสุด: ${E.S[y.best.id].name} ${baht(y.best.amount)}` : ''}</p>${nextBtn()}`); }
  if (r.starUp) audio.sfx('star');
  if (r.starUp) await modal('ห้างขึ้นดาว!', `<div class="big"><span>${[1, 2, 3, 4, 5].map(i => star(i <= r.starUp, 36)).join('')}</span><b>${STAR_NAMES[r.starUp]}</b></div><p>${{ 2: 'ขุด B1 ต่อปีกข้าง และลงทุนรอบห้างได้แล้ว', 3: 'เปิด F3-F4 ดาดฟ้า และร้านใหญ่ได้แล้ว', 4: 'เปิด F5, B2 และลานจอดฮอได้แล้ว', 5: 'ตำนานห้างตัวจริง ไม่มีใครเรียกห้างเก่าอีก' }[r.starUp]}</p>${r.starUp > 2 ? '<p class="muted">ค่าดูแลตึกจะขึ้นเดือนละขั้น แตะแถบดาวดูบิลเดือนหน้าได้</p>' : ''}${nextBtn()}`);
  busy = false;
  const next = queued; queued = null;
  if (!s.ended) announce(r.unlocked);
  if (s.ended) endSheet(); else if (s.drama) dramaSheet(); else if (r.newRequest) toast(`${E.R[r.newRequest.who].name} มีคำขอใหม่`);
  if (next && !popupOpen()) run(next);
}
// ระบบพักเวลาให้เองตอนมีหน้าต่างใดๆ เปิด กำลังเลือกที่วาง หรือไม่ได้ดูจออยู่ โดยไม่ล้างความเร็วที่เลือก
const popupOpen = () => !!$('dialog[open]');
let lastStep = performance.now(), held = 0;
function stepClock() {
  const now = performance.now(), dt = (now - lastStep) / 1000;
  lastStep = now;
  const full = clock.tick(dt, popupOpen() || !!placing || tapping || document.hidden || !!s.ended, busy || now < held); // นิ้วยังแตะจอ หรือเทิร์นก่อนยังเล่นไม่จบ รอก่อน
  paintClock();
  if (full) endTurn();
}
function dramaSheet() {
  const d = E.dramaView(s);
  audio.sfx(E.data.events.dramas.find(x => x.id === s.drama)?.bad ? 'bad' : 'good');
  sheet(d.title, `<p>${d.text}</p><div class="choices">${d.choices.map((c, i) => `<button class="btn" data-act="drama" data-i="${i}" ${c.poor ? 'disabled' : ''}>${c.label}<small>${c.hint}${c.poor ? ' · เงินไม่พอ' : ''}</small></button>`).join('')}</div>`, { center: true, lock: true });
}
function endSheet() {
  const e = s.ended, best = e.score > meta.high;
  if (best) { meta.high = e.score; save(); }
  sheet(e.win ? 'กู้ห้างสำเร็จ' : 'จบรอบนี้', `<div class="big">${[1, 2, 3, 4, 5].map(i => star(i <= s.star, 30)).join('')}<b>${esc(e.title)}</b>คะแนนรวม ${baht(e.score)}${best ? ' · สถิติใหม่' : ''}</div><p>${esc(e.reason)}</p><div class="acts">${e.canEndless ? '<button class="btn main wide" data-act="endless">เล่นต่อแบบ Endless</button>' : ''}<button class="btn wide" data-act="newPlus">${e.canEndless ? 'New Game+ พกทำเนียบไปด้วย' : 'เริ่มห้างใหม่'}</button></div>${coffeeBtn()}`, { center: true, lock: true });
}
// เล่นครบ 3 ปีแล้วเริ่มรอบใหม่ = New Game+ และติดตัวไปทุกรอบถัดไป
const plus = () => s.newPlus || s.endless || !!s.ended?.canEndless;
function whatsNewSheet(after) {
  meta.lastSeenVersion = VERSION;
  store.set(META, JSON.stringify(meta));
  sheet(`มีอะไรใหม่ · v${VERSION}`, `<p class="muted">อัปเดตธีม “คริสต์มาสกลางห้าง”</p><ul class="notes">
    <li><b>ต้นคริสต์มาสกลางห้าง + หิมะตก + ไฟราวดาดฟ้า</b> (รับบัฟคนเดิน +10% สลับเปิด/ปิดได้ในตั้งค่า)</li>
    <li><b>ร้านใหม่ 2 ร้าน</b> (ซุ้มโกโก้ร้อนคริสต์มาส, ร้านกล่องของขวัญ — รวมเป็น 29 ร้าน)</li>
    <li><b>งานลานใหม่ “ตลาดคริสต์มาสหน้าห้าง”</b> + <b>ลูกค้าประจำ “ลุงสม ซานต้าพาร์ทไทม์”</b> (Rank 5 เพิ่ม GP หน้าหนาว +10%)</li>
    <li><b>ดราม่าเทศกาล 2 เรื่อง</b> (ไฟต้นคริสต์มาสดับตอนคนแน่น &amp; คิวแลกคูปองจับฉลากแตก)</li>
    <li><b>ปรับบาลานซ์ &amp; ลื่นขึ้น:</b> ลดภาระ SVG/DOM ของร้านและรถให้ลื่นขึ้นบนมือถือ และปรับค่าดูแลตึก 5 ดาว 8 ชั้นให้โหมด Endless ขยายตึกครบแล้วได้กำไรคุ้มขึ้น</li>
  </ul>${nextBtn('รับทราบ')}`, { center: true, closed: after });
}
function begin(name, combosFound = [], newPlus = false) { s = E.newGame({ name, seed: crypto.getRandomValues(new Uint32Array(1))[0], combosFound, newPlus, xmasMode: xmasPref() }); placing = null; pendingWhatsNew = false; meta.lastSeenVersion = VERSION; clock.reset(true); view.x = view.y = null; closeSheet(); save(); render(); }
function resume() { const after = () => { if (s.ended) endSheet(); else if (s.drama) dramaSheet(); }; closeSheet(); render(); if (pendingWhatsNew) { pendingWhatsNew = false; whatsNewSheet(after); } else after(); }
const done = (r, text, sound) => { if (!say(r)) return false; const combo = comboKeys().some(c => !combosOn.includes(c)); if (combo || sound) audio.sfx(combo ? 'combo' : sound); save(); render(); if (r.found?.length) toast(`ค้นพบคอมโบ: ${r.found[0].name}`); else if (text) toast(text); announce(r.unlocked); return true; };
function putAt(f, i) {
  const p = target(f, i);
  if (!p) return toast(E.S[placing.id].size > 1 ? 'ต้องมีล็อกว่างติดกัน 2 ล็อก' : 'วางตรงนี้ไม่ได้');
  const job = placing, r = job.uid ? E.move(s, job.uid, f, p.slot) : E.place(s, job.id, f, p.slot);
  if (r.ok) placing = null;
  const go = r.ok && !job.uid && clock.shopPlaced();
  done(r, job.uid ? 'ย้ายร้านแล้ว' : `${E.S[job.id].name} เข้าตึกแล้ว${go ? ' เวลาเริ่มเดิน' : ''}`, 'place');
}

const ACT = {
  close: closeSheet, tray: () => traySheet(), build: buildSheet, plaza: plazaSheet, goal: goalSheet, album: () => albumSheet(), albumTab: ({ tab }) => { albumTab = tab; albumSheet(); }, settings: settingsSheet, coffee: coffeeSheet, guide: guideSheet, redeem: redeemCode,
  speed: () => { if (!busy && s.ended) return endSheet(); if (!busy && s.drama) return dramaSheet(); clock.press(); paintClock(); },
  sound: ({ kind }) => { audio.set(kind, !audio.prefs[kind]); const b = dlg.querySelector(`[data-kind="${kind}"]`); b.textContent = soundText(kind); b.setAttribute('aria-pressed', audio.prefs[kind]); audio.sfx('tap'); },
  xmas: () => { s.xmasMode = !s.xmasMode; store.set(XMAS, s.xmasMode ? '1' : '0'); save(); const b = dlg.querySelector('[data-act="xmas"]'); if (b) { b.textContent = xmasText(); b.setAttribute('aria-pressed', s.xmasMode); } render(); },
  zoomIn: () => zoomTo(view.r * 1.35), zoomOut: () => zoomTo(view.r / 1.35),
  cancelPlace: () => { placing = null; render(); },
  fever: () => { if (done(E.useFever(s), 'นาทีทองเริ่มแล้ว GP x2 เทิร์นนี้', 'fever')) buzz(); },
  slot: d => { if (placing) return putAt(d.floor, +d.slot); if (d.uid) shopSheet(E.byUid(s, +d.uid)); else traySheet({ f: d.floor, i: +d.slot }); },
  esc: d => {
    if (placing) return;
    const it = E.catalog(s).find(i => i.key === `esc:${d.floor}`);
    if (it.done) return toast('บันไดเลื่อนทำงานปกติ');
    sheet(it.name, `<p>${it.text} จากเดิม 25%</p><div class="acts"><button class="btn main wide" data-act="buyOne" data-key="${it.key}">จ่าย ${baht(it.cost)}</button></div>`);
  },
  pickShop: d => { placing = { id: d.id }; closeSheet(); render(); },
  putHere: d => { placing = { id: d.id }; closeSheet(); putAt(d.f, +d.i); if (placing) { placing = null; render(); } },
  scout: d => { if (done(E.scout(s), T.scoutDone[scoutedLine++ % T.scoutDone.length], 'open')) traySheet(d.f ? { f: d.f, i: +d.i } : null); },
  invite: d => { if (done(E.invite(s, d.id), fillText(T.inviteDone, { shop: E.S[d.id].name }), 'good')) albumSheet(true); },
  moveShop: d => { const x = E.byUid(s, +d.uid); placing = { id: x.id, uid: x.uid }; closeSheet(); render(); },
  level: d => { if (done(E.levelUp(s, +d.uid), 'อัปเกรดร้านแล้ว', 'place')) shopSheet(E.byUid(s, +d.uid)); },
  fix: d => { if (done(E.installFix(s, +d.uid, d.kind), 'ติดตั้งแล้ว', 'place')) shopSheet(E.byUid(s, +d.uid)); },
  evictAsk: d => { const x = E.byUid(s, +d.uid); sheet(`รื้อ${E.S[x.id].name}ไหม`, `<p>ร้านจะหายไปพร้อมเลเวล และเรตติ้งลด 2</p><div class="acts"><button class="btn" data-act="close">เก็บไว้</button><button class="btn danger" data-act="evict" data-uid="${x.uid}">รื้อออก</button></div>`, { center: true }); },
  evict: d => { closeSheet(); done(E.evict(s, +d.uid), 'รื้อร้านแล้ว'); if (s.ended) endSheet(); },
  buy: d => { if (done(E.buy(s, d.key), 'ซื้อแล้ว', 'place')) buildSheet(); },
  buyOne: d => { if (done(E.buy(s, d.key), 'บันไดเลื่อนใช้ได้แล้ว', 'place')) closeSheet(); },
  event: d => { if (done(E.bookEvent(s, d.id), 'จองลานแล้ว', 'place')) closeSheet(); },
  drama: d => { const { title } = E.dramaView(s), r = E.chooseDrama(s, +d.i); if (!say(r)) return; closeSheet(); done(r, r.result ? '' : r.hint); if (s.ended) endSheet(); else if (r.result) sheet(title, `<p>${r.result}</p><p class="muted">${r.hint}</p>${nextBtn()}`, { center: true }); },
  endless: () => { if (done(E.goEndless(s), 'เล่นต่อได้ไม่จำกัดปี')) { closeSheet(); if (s.drama) dramaSheet(); } },
  newPlus: () => begin(s.name, meta.combos, plus()),
  start: () => begin($('#mall').value),
  continue: resume,
  restartAsk: () => { const name = $('#mall')?.value || s.name; sheet('เริ่มห้างใหม่ไหม', `<p>ห้างปัจจุบันจะถูกแทนที่ ทำเนียบคอมโบยังอยู่</p><input id="mall" maxlength="24" aria-label="ชื่อห้าง" value="${esc(name)}"><div class="acts"><button class="btn" data-act="continue">กลับไปห้างเดิม</button><button class="btn danger" data-act="restart">เริ่มใหม่</button></div>`, { center: true, lock: true }); },
  restart: () => begin($('#mall').value, meta.combos, plus()),
  export: async () => { const c = $('#code'); c.value = E.exportSave(s); c.select(); try { await navigator.clipboard.writeText(c.value); toast('คัดลอกรหัสแล้ว'); } catch { toast('คัดลอกรหัสในกล่องได้เลย'); } },
  import: () => {
    const got = E.importSave($('#code').value);
    if (!got) return toast('รหัสไม่ครบหรือไม่ถูกต้อง เกมเดิมยังอยู่');
    pending = got;
    sheet('โหลดห้างจากรหัสไหม', `<p>${esc(got.name)} · ${dateText(got.turn)} · ${got.star} ดาว จะมาแทนห้างที่เล่นอยู่</p><div class="acts"><button class="btn" data-act="close">ยกเลิก</button><button class="btn main" data-act="importYes">โหลดเลย</button></div>`, { center: true });
  },
  importYes: () => { s = pending; s.xmasMode = xmasPref(); pending = null; placing = null; clock.reset(); save(); resume(); toast('โหลดห้างแล้ว'); },
};
let pending = null;
const buzz = () => { try { navigator.vibrate?.(30); } catch { /* เครื่องไม่รองรับการสั่น */ } };
let queued = null; // แตะระหว่างยอดขายกำลังลอย: จำไว้แล้วทำต่อทันทีที่เทิร์นจบ
function run(el) {
  const f = ACT[el.dataset.act];
  if (!f) return;
  if (busy && !/^(close|speed|zoom.*)$/.test(el.dataset.act)) { if (!popupOpen()) queued = el; return; }
  audio.sfx('tap'); f(el.dataset);
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  if (stage.contains(el) && !el.closest('#zoom,#hint') && dragged) { dragged = false; return; }
  if (el.matches('.slot') && !calm.matches) tap(el); else run(el);
});
// แตะร้าน: ยุบแล้วเด้งคืนก่อน ค่อยเปิดแผ่นร้าน
let tapping = false;
async function tap(el) {
  if (tapping || busy) return;
  tapping = true; el.classList.add('tap');
  await wait(190);
  tapping = false; el.classList.remove('tap'); if (!busy && !dlg.open) run(el);
}
document.addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA/.test(e.target.tagName);
  if (e.key === 'Enter' && e.target.id === 'redeem' && !e.isComposing) { e.preventDefault(); redeemCode(); }
  else if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('g[data-act]')) { e.preventDefault(); run(e.target.closest('g[data-act]')); }
  else if (!typing && !dlg.open && e.code === 'KeyZ' && !e.ctrlKey && !e.metaKey) zoomTo(view.r > 1.05 ? 1 : 1.8);
  else if (e.key === 'Escape' && placing) ACT.cancelPlace();
});
// toast และแถบเตือนต้องลอยเหนือ dialog ที่เปิดแบบ modal จึงย้ายเข้าไปอยู่ข้างในตอนเปิด
new MutationObserver(() => { const home = dlg.open ? dlg : $('#app'); for (const el of [toastEl, brandEl]) if (el.parentNode !== home) home.append(el); if (notice && notice.parentNode !== (dlg.open ? dlg : document.body)) (dlg.open ? dlg : document.body).append(notice); }).observe(dlg, { attributes: true, attributeFilter: ['open'], childList: true });

// เวลาต้องไม่จบเทิร์นคานิ้วที่กำลังกด ไม่งั้นปุ่มถูกวาดใหม่แล้วการแตะหาย
addEventListener('pointerdown', () => { held = Infinity; }, true);
for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { held = performance.now() + 120; }, true);
addEventListener('pointermove', e => { if (!e.buttons && held === Infinity) held = 0; }, true);
document.addEventListener('visibilitychange', stepClock);

initVehicleStyles();
const old = loadSave();
let pendingWhatsNew = !!old && meta.lastSeenVersion !== VERSION;
s = old || E.newGame();
s.xmasMode = xmasPref();
clock.reset(s.turn === 1 && s.shops.length === 1);
render();
titleSheet(old);
setInterval(stepClock, 100);
if (isInApp(navigator.userAgent)) guideSheet();
document.documentElement.dataset.ready = '1';
