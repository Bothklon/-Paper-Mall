// ลอจิกเกมล้วน ไม่แตะ DOM — ใช้ได้ทั้งเบราว์เซอร์ เทสต์ และบอตจำลอง
export const SAVE_VERSION = 1;
export const MAIN_TURNS = 72;
export const ORDER = ['B2', 'B1', 'F1', 'F2', 'F3', 'F4', 'F5'];
export const GROUPS = { student: 'นักเรียน', worker: 'คนทำงาน', family: 'ครอบครัว', vip: 'สายเปย์' };
export const STAR_NAMES = ['', 'ห้างเก่า', 'ห้างชุมชน', 'ห้างประจำย่าน', 'แลนด์มาร์ก', 'ตำนานห้าง'];
export const SEASONS = {
  winter: { name: 'หน้าหนาว', text: 'คน +20% · GP ทุกร้าน +20% · Fever ไว', traffic: 1.2 },
  summer: { name: 'หน้าร้อน', text: 'คน +15% · เครื่องดื่ม/เกม/หนัง +20% · ค่าไฟ +20%', traffic: 1.15, shops: ['boba', 'cafe', 'dessert', 'arcade', 'cinema'] },
  rain: { name: 'หน้าฝน', text: 'คนจากประตูหน้า -20%', traffic: 1 },
  school: { name: 'เปิดเทอม', text: 'หนังสือ/เครื่องเขียน/กวดวิชา +20% · อีเวนต์ลด 15%', traffic: 1, shops: ['books', 'stationery', 'tutor'] },
};
export const RIVALS = [
  ['ตลาดนัดติดแอร์', 8000, 16000, 20000], ['เซ็นทรัลซอยลึก', 14000, 30000, 42000],
  ['พารากอนชานเมือง', 22000, 50000, 70000], ['เมกะมอลล์แลนด์มาร์ก', 32000, 80000, 106000],
];
// ราคาของเรื่องวุ่นในห้างคูณตามดาว: 1 ดาวไม่ล้ม 5 ดาวต้องคิดหนัก
export const STAR_SCALE = [0, 1, 1.5, 2.5, 4, 6];
const PRIZES = [null, { cash: 20000, rating: 10 }, { cash: 12000, rating: 6 }, { cash: 6000, rating: 3 }];
// ค่าที่เอกสารไม่ได้ระบุตัวเลขไว้ รวมไว้ที่เดียวเพื่อปรับสมดุล
export const TUNE = { peakMul: 1.1, contractTurns: 24, feverBase: 3, feverPerShop: 1, feverPerCombo: 4, quiet: 15, busy: 60, breakChance: 0.05, breakRain: 0.1, rankPoints: 6, wingStar: 2, dramaRest: 8, eventRest: 2, helpOdds: 0.6,
  scoutCost: 1000, scoutUp: 1.5, inviteStar: 2, inviteRest: 4, inviteMul: [0, 1.5, 2], invitePlus: 0.7, // นายหน้า: ฐานคูณตามดาว กดซ้ำแพงขึ้น / เทียบเชิญ: เท่าของค่าเช่าตามขนาดร้าน พักกี่เทิร์น ส่วนลด New Game+
  // ค่าดูแลตึกรายเดือน เริ่มที่ 3 ดาว: ค่าคงที่ต่อชั้น + สัดส่วนของยอดทั้งเดือน (GP + ค่าเช่า) และชั้นที่เกิน upkeepFree บวกสัดส่วนเพิ่ม
  upkeepFlat: [0, 0, 0, 1000, 4500, 9000], upkeepRate: [0, 0, 0, 0.28, 0.43, 0.58], upkeepFree: 3, upkeepFloor: 0.035,
  endlessFlat: [0, 0, 0, 1000, 4500, 5000], endlessRate: [0, 0, 0, 0.28, 0.43, 0.45], endlessFloor: 0.01 }; // หลังจบ 3 ปี: ต่อชั้นแล้วต้องได้กำไรเพิ่ม ไม่ใช่ขาดทุน

// ธีมคริสต์มาส: เปิดอัตโนมัติช่วง 20 ธ.ค.–5 ม.ค. ตามวันที่เครื่องผู้เล่น (ui.js เป็นคนอ่าน override จาก localStorage)
export function isXmasDate(d = new Date()) {
  const m = d.getMonth(), day = d.getDate();
  return (m === 11 && day >= 20) || (m === 0 && day <= 5);
}

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const ok = (extra = {}) => ({ ok: true, ...extra });
const no = why => ({ ok: false, why });

export function calendar(turn) {
  const t = turn - 1, month = Math.floor((t % 24) / 2) + 1;
  const season = month === 12 || month <= 2 ? 'winter' : month <= 5 ? 'summer' : month <= 8 ? 'rain' : 'school';
  return { year: Math.floor(t / 24) + 1, month, late: t % 2 === 1, season, yearEnd: t % 24 === 23 };
}
export function dateText(turn) {
  const c = calendar(turn);
  return `ปีที่ ${c.year} · ${c.late ? 'ปลาย' : 'ต้น'}เดือน ${c.month}`;
}

export function createEngine(data) {
  const { shops, combos, regulars, upgrades, events } = data;
  const index = list => Object.assign(Object.create(null), Object.fromEntries(list.map(x => [x.id, x]))); // ไม่มี prototype ชื่ออย่าง constructor จึงไม่หลุดการตรวจ
  const S = index(shops), C = index(combos), R = index(regulars), U = index(upgrades.items), EV = index(events.atrium), D = index(events.dramas);

  // ---------- สุ่มแบบมี seed: โหลดเซฟแล้วได้ผลเดิม ----------
  function rnd(s) {
    s.rng = (s.rng + 0x6D2B79F5) >>> 0;
    let t = s.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const pick = (s, a) => a[Math.floor(rnd(s) * a.length)];
  const newYear = () => ({ rent: 0, gp: 0, bills: 0, other: 0, invest: 0, traffic: 0, turns: 0, byShop: {} });

  // ---------- สร้างเกม / เซฟ ----------
  const starters = () => shops.filter(x => !x.unlock).map(x => x.id);
  function newGame({ name = 'ห้างเก่าหน้าปากซอย', seed = Date.now(), combosFound = [], newPlus = false, xmasMode = false } = {}) {
    const s = {
      v: SAVE_VERSION, name: String(name).trim().slice(0, 24) || 'ห้างเก่าหน้าปากซอย', rng: seed >>> 0, turn: 1,
      cash: 12000, rating: 45, fever: 0, feverOn: false, star: 1, nextUid: 2,
      floors: { F1: { wing: false, fix: {} }, F2: { wing: false, fix: {} } }, roof: false,
      escalators: { F1: 'broken' }, owned: [],
      shops: [{ uid: 1, id: 'twenty', floor: 'F1', slot: 0, level: 1, bad: 0, age: 0, earned: 0, last: 0 }],
      tray: [], event: null, temp: [], requests: [], nextRequest: 2, cleared: 0,
      regulars: Object.fromEntries(regulars.map(r => [r.id, 0])), perksDone: [],
      combosFound: combosFound.filter(id => C[id]), negTurns: 0, drama: null, lastDrama: null,
      yearStats: newYear(), totalScore: 0, champion: false, trophies: [], ended: null, endless: false, visitors: 0, monthGp: 0, careStar: 2, // careStar = ขั้นค่าดูแลตึก ไล่ตามดาวเดือนละขั้น
      scene: null, dramaLog: {}, calm: {}, mods: [], eventLog: {}, plazaOff: 0, // ฉากของเรื่องวุ่น / เทิร์นที่เกิดล่าสุด / กันเรื่องเดิมถึงเทิร์นไหน / ผลชั่วคราว / กิจกรรมที่เพิ่งจัด / เทิร์นที่ลานปิด
      // ร้านที่ปลดล็อกรอบนี้ / รอดันเข้าคิวต้นเดือน / ในรายชื่อที่ติดป้ายแบรนด์ใหม่ / ครั้งที่เปิดนาทีทอง / จ้างนายหน้าเดือนนี้ / พักเทียบเชิญอีกกี่เทิร์น / ร้านที่เชิญมา (ช่องแรก)
      unlockedShops: starters(), newlyUnlockedQueue: [], newInTray: [], feverCount: 0, refreshCountThisMonth: 0, inviteCooldown: 0, invitedShopId: null, newPlus: newPlus === true,
      redeemedCodes: [], inviteTickets: 0, xmasMode: xmasMode === true, // โค้ดแบบต่อรอบที่ใช้แล้ว (เก็บค่า hash) / ตั๋วเชิญฟรีที่เหลือ / โหมดธีมคริสต์มาส
    };
    fillTray(s);
    return s;
  }

  // รับเซฟจากรุ่นไหนก็ได้ เติมค่าที่ขาด ตัดค่าที่เพี้ยน ไม่ให้เกิด NaN
  function normalize(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Array.isArray(raw.shops)) return null;
    const s = newGame({ seed: 1 });
    const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
    const list = v => (Array.isArray(v) ? v : []);
    const known = (map, id) => typeof id === 'string' && !!map[id];
    const money = (v, d) => clamp(Math.round(num(v, d)), -1e12, 1e12);
    const int = (v, d, a, z) => clamp(Math.floor(num(v, d)), a, z);
    s.name = String(raw.name || s.name).slice(0, 24);
    s.rng = num(raw.rng, 1) >>> 0;
    s.turn = int(raw.turn, 1, 1, 99999);
    s.cash = money(raw.cash, 12000);
    s.rating = clamp(num(raw.rating, 45), 0, 100);
    s.fever = clamp(num(raw.fever, 0), 0, 100);
    s.star = int(raw.star, 1, 1, 5);
    s.careStar = Math.min(int(raw.careStar, 2, 2, 5), Math.max(2, s.star));
    for (const k of ['negTurns', 'cleared', 'totalScore', 'visitors', 'monthGp']) s[k] = Math.max(0, money(raw[k], 0));
    s.nextRequest = int(raw.nextRequest, s.turn + 1, 1, 1e6);
    for (const k of ['feverOn', 'roof', 'champion', 'endless', 'xmasMode']) s[k] = raw[k] === true;
    const rf = obj(raw.floors);
    s.floors = {};
    for (const f of ORDER) {
      if (f !== 'F1' && f !== 'F2' && !rf[f]) continue;
      const fix = {};
      for (const [k, v] of Object.entries(obj(rf[f]?.fix))) if (/^[0-5]$/.test(k)) fix[k] = { smell: v?.smell === true, sound: v?.sound === true };
      s.floors[f] = { wing: rf[f]?.wing === true, fix };
    }
    s.escalators = {};
    for (const f of ORDER) if (s.floors[f] && ['ok', 'broken'].includes(obj(raw.escalators)[f])) s.escalators[f] = raw.escalators[f];
    s.owned = [...new Set(list(raw.owned).filter(id => known(U, id)))];
    s.combosFound = [...new Set(list(raw.combosFound).filter(id => known(C, id)))];
    s.perksDone = [...new Set(list(raw.perksDone).filter(id => known(R, id)))];
    s.regulars = Object.fromEntries(regulars.map(r => [r.id, clamp(num(obj(raw.regulars)[r.id], 0), 0, 999)]));
    s.shops = [];
    let uid = 1;
    const uids = new Map();
    for (const x of list(raw.shops)) {
      if (!x || !known(S, x.id) || !ORDER.includes(x.floor) || !fits(s, x.id, x.floor, x.slot)) continue;
      uids.set(x.uid, uid);
      s.shops.push({ uid: uid++, id: x.id, floor: x.floor, slot: x.slot, level: int(x.level, 1, 1, 3), bad: int(x.bad, 0, 0, 4), age: int(x.age, 0, 0, 1e6), earned: money(x.earned, 0), last: money(x.last, 0) });
    }
    s.nextUid = uid;
    s.tray = [...new Set(list(raw.tray).filter(id => known(S, id)))].slice(0, 3);
    s.event = known(EV, raw.event) ? raw.event : null;
    s.drama = known(D, raw.drama) ? raw.drama : null;
    s.lastDrama = known(D, raw.lastDrama) ? raw.lastDrama : null;
    const log = (v, map, max) => Object.fromEntries(Object.entries(obj(v)).filter(([k]) => known(map, k)).map(([k, n]) => [k, int(n, 0, 0, max)]));
    s.dramaLog = log(raw.dramaLog, D, s.turn);
    if (s.lastDrama) s.dramaLog[s.lastDrama] ??= s.turn;
    s.calm = log(raw.calm, D, s.turn + 10);
    s.eventLog = log(raw.eventLog, EV, s.turn);
    if (s.event) s.eventLog[s.event] = s.turn;
    s.plazaOff = int(raw.plazaOff, 0, 0, s.turn + 1);
    s.mods = list(raw.mods).filter(m => m && ['gp', 'people', 'rent'].includes(m.kind) && Number.isFinite(m.from) && Number.isFinite(m.to) && (!m.floor || (ORDER.includes(m.floor) && s.floors[m.floor])) && (!m.uid || uids.has(m.uid))).slice(0, 40)
      .map(m => ({ kind: m.kind, mul: clamp(num(m.mul, 1), 0, 3), add: clamp(num(m.add, 0), -99, 99), floor: m.floor ? String(m.floor) : '', uid: m.uid ? uids.get(m.uid) : 0, from: int(m.from, s.turn, 1, s.turn + 1), to: int(m.to, s.turn, 1, s.turn + 2) }));
    if (s.drama) { // ฉากต้องตรงกับตึกจริง ถ้าไม่ตรงใช้ฉากแรกที่เข้าเงื่อนไข
      const was = { ...obj(raw.scene) };
      if (was.uid) was.uid = uids.get(was.uid); if (was.uidB) was.uidB = uids.get(was.uidB);
      const all = places(s, D[s.drama]);
      s.scene = all.find(p => Object.entries(p).every(([k, v]) => was[k] === v)) || all[0] || null;
      if (!s.scene) s.drama = null;
    }
    s.temp = list(raw.temp).filter(x => x && Number.isFinite(x.amount) && Number.isFinite(x.turns) && x.turns > 0).map(x => ({ amount: clamp(x.amount, -999, 999), turns: x.turns }));
    // เซฟก่อนมีระบบปลดล็อก: ร้านเริ่มต้น + ร้านที่เปิดอยู่ แล้วตรวจเงื่อนไข 1 ครั้งท้ายฟังก์ชัน
    const ids = v => [...new Set(list(v).filter(id => known(S, id)))];
    s.unlockedShops = [...new Set([...starters(), ...s.shops.map(x => x.id), ...ids(raw.unlockedShops)])];
    s.newlyUnlockedQueue = ids(raw.newlyUnlockedQueue).filter(id => s.unlockedShops.includes(id));
    s.newInTray = ids(raw.newInTray).filter(id => s.tray.includes(id));
    s.feverCount = int(raw.feverCount, 0, 0, 1e6);
    s.refreshCountThisMonth = int(raw.refreshCountThisMonth, 0, 0, 20);
    s.inviteCooldown = int(raw.inviteCooldown, 0, 0, TUNE.inviteRest);
    s.invitedShopId = known(S, raw.invitedShopId) && s.tray[0] === raw.invitedShopId ? raw.invitedShopId : null;
    s.newPlus = raw.newPlus === true;
    s.redeemedCodes = codeList(raw.redeemedCodes);
    s.inviteTickets = int(raw.inviteTickets, 0, 0, 99);
    s.requests = list(raw.requests).filter(q => q && known(R, q.who) && known(S, q.shop) && Number.isFinite(q.until)).map(q => ({ who: q.who, shop: q.shop, until: q.until }));
    const y = obj(raw.yearStats);
    s.yearStats = newYear();
    for (const k of ['rent', 'gp', 'bills', 'other', 'invest', 'traffic', 'turns']) s.yearStats[k] = money(y[k], 0);
    for (const [k, v] of Object.entries(obj(y.byShop))) if (known(S, k)) s.yearStats.byShop[k] = money(v, 0);
    s.trophies = list(raw.trophies).filter(t => t && Number.isFinite(t.year) && Number.isFinite(t.rank)).map(t => ({ year: t.year, rank: t.rank }));
    const e = raw.ended;
    s.ended = e && typeof e === 'object' ? { win: e.win === true, reason: String(e.reason || '').slice(0, 120), title: String(e.title || '').slice(0, 60), score: money(e.score, 0), canEndless: e.canEndless === true } : null;
    checkShopUnlocks(s);
    if (!Array.isArray(raw.unlockedShops)) s.newlyUnlockedQueue = []; // เซฟเก่า: ร้านพวกนี้เคยมาสมัครอยู่แล้ว ไม่ต้องต่อคิวแบรนด์ใหม่
    s.requests = s.requests.filter(q => s.unlockedShops.includes(q.shop) || s.tray.includes(q.shop)); // คำขอเก่าที่รอบนี้ยังทำไม่ได้
    return s;
  }
  const hash = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0).toString(36); };
  // ---------- โค้ดรับของ ----------
  // ตัวโค้ดเก็บเป็น FNV-1a 32 บิต (ฐาน 36) ใน data/codes.json กันคนเปิดไฟล์อ่านง่ายๆ ไม่ใช่การเข้ารหัสจริง
  const codeHash = text => hash(String(text).trim().toUpperCase());
  const codeList = v => (Array.isArray(v) ? [...new Set(v.filter(h => typeof h === 'string' && /^[0-9a-z]{1,7}$/.test(h)))] : []);
  // device = ของถาวรประจำเครื่อง { codes, perks } หน้าจอเป็นคนเก็บลงเครื่อง
  function redeem(s, text, device) {
    if (!String(text).trim()) return no('พิมพ์โค้ดก่อนนะ');
    const h = codeHash(text), c = (data.codes?.list || []).find(x => x.hash === h);
    if (!c) return no('โค้ดไม่ถูกต้อง ลองเช็กตัวสะกดอีกครั้ง');
    const forever = c.scope === 'permanent', used = forever ? device.codes : s.redeemedCodes, r = c.reward;
    if (used.includes(h)) return no(forever ? 'เครื่องนี้ใช้โค้ดนี้ไปแล้ว' : 'รอบนี้ใช้โค้ดนี้ไปแล้ว');
    if (!forever) { const g = guard(s); if (g) return no(g); }
    used.push(h);
    if (r.perk && !device.perks.includes(r.perk)) device.perks.push(r.perk);
    if (r.cash) s.cash += r.cash;
    if (r.inviteTicket) s.inviteTickets += r.inviteTicket;
    if (r.fever) s.fever = clamp(s.fever + r.fever, 0, 100);
    return won(s, { text: c.text });
  }
  function exportSave(s) {
    let bin = '';
    for (const b of new TextEncoder().encode(JSON.stringify(s))) bin += String.fromCharCode(b);
    const body = btoa(bin);
    return `PM1.${hash(body)}.${body}`;
  }
  function importSave(code) {
    const [tag, sum, body] = String(code).replace(/\s+/g, '').split('.');
    if (tag !== 'PM1' || !body || hash(body) !== sum) return null;
    try { return normalize(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(body), c => c.charCodeAt(0))))); } catch { return null; }
  }

  // ---------- ผังตึก ----------
  const builtFloors = s => ORDER.filter(f => s.floors[f]);
  const slotCount = (s, f) => (s.floors[f]?.wing ? 6 : 3);
  const above = (s, f) => builtFloors(s)[builtFloors(s).indexOf(f) + 1] || null;
  const below = (s, f) => builtFloors(s)[builtFloors(s).indexOf(f) - 1] || null;
  const cells = x => Array.from({ length: S[x.id].size }, (_, i) => x.slot + i);
  const shopAt = (s, f, slot) => s.shops.find(x => x.floor === f && cells(x).includes(slot)) || null;
  const byUid = (s, uid) => s.shops.find(x => x.uid === uid) || null;
  function fits(s, id, f, slot, ignore = []) {
    if (!s.floors[f] || !Number.isInteger(slot) || slot < 0 || slot + S[id].size > slotCount(s, f)) return false;
    return cells({ id, slot }).every(c => { const x = shopAt(s, f, c); return !x || ignore.includes(x.uid); });
  }
  const hasFix = (s, x, kind) => cells(x).some(c => s.floors[x.floor].fix[c]?.[kind]);
  const has = (s, id) => s.owned.includes(id);
  const rank = (s, id) => Math.min(5, 1 + Math.floor((s.regulars[id] || 0) / TUNE.rankPoints));
  const has5 = (s, id) => rank(s, id) >= 5;

  function floorCombos(s, f) {
    const ids = new Set(s.shops.filter(x => x.floor === f).map(x => x.id));
    return combos.filter(c => c.shops.every(i => ids.has(i)));
  }
  const activeCombos = s => builtFloors(s).flatMap(f => floorCombos(s, f).map(c => ({ floor: f, combo: c })));
  // โบนัสคงที่ต่อเทิร์น (เรตติ้ง, Fever) นับครั้งเดียวต่อชื่อคอมโบ แม้ติดหลายชั้น
  const uniqueCombos = s => [...new Set(activeCombos(s).map(a => a.combo))];

  // ร้านนี้ไปต่อคอมโบชั้นไหนได้บ้าง: มีเพื่อนร่วมสูตรอยู่แล้ว และที่พอใส่ตัวที่ขาดครบ
  // swap = ที่ว่างไม่พอ ต้องเปลี่ยนร้านที่ไม่ได้อยู่ในคอมโบไหนออก (ร้านเหล่านั้นอยู่ใน out)
  function comboHints(s, id) {
    const tips = [];
    for (const f of builtFloors(s)) {
      const here = s.shops.filter(x => x.floor === f), on = new Set(here.map(x => x.id));
      if (on.has(id)) continue;
      const width = list => list.reduce((n, i) => n + S[i].size, 0), free = slotCount(s, f) - width(here.map(x => x.id)), locked = new Set(floorCombos(s, f).flatMap(c => c.shops));
      const fit = Array.from({ length: slotCount(s, f) }, (_, i) => i).some(i => fits(s, id, f, i));
      for (const c of combos) {
        const miss = c.shops.filter(i => !on.has(i)), out = here.filter(x => !locked.has(x.id) && !c.shops.includes(x.id));
        if (!c.shops.includes(id) || miss.length === c.shops.length || width(miss) > free + width(out.map(x => x.id))) continue;
        tips.push({ floor: f, combo: c, left: miss.length - 1, swap: !fit || width(miss) > free, out: out.map(x => x.uid) });
      }
    }
    return tips.sort((a, b) => a.swap - b.swap || a.left - b.left);
  }

  // ผลของกิจกรรมที่จองไว้ จัดถูกฤดูได้ผลแรงขึ้นตาม hot
  const inSeason = (s, id) => EV[id].season === calendar(s.turn).season;
  const eventFx = s => (s.event ? { ...EV[s.event].fx, ...(inSeason(s, s.event) ? EV[s.event].hot : {}) } : {});

  // ปัญหาที่ร้าน x กำลังโดน
  function troubles(s, x) {
    const me = S[x.id], mine = cells(x), out = [];
    const beside = o => o.floor === x.floor && (o.slot + S[o.id].size === x.slot || x.slot + me.size === o.slot);
    const overlap = o => cells(o).some(c => mine.includes(c));
    for (const o of s.shops) {
      if (o.uid === x.uid) continue;
      const them = S[o.id], side = beside(o);
      if (me.tags.includes('hatesSmell') && them.tags.includes('smell') && (side || (o.floor === below(s, x.floor) && overlap(o))) && !hasFix(s, x, 'smell') && !hasFix(s, o, 'smell')) out.push({ kind: 'smell', from: o.uid });
      if (me.tags.includes('hatesSound') && them.tags.includes('sound') && (side || (o.floor === above(s, x.floor) && overlap(o))) && !hasFix(s, x, 'sound') && !hasFix(s, o, 'sound')) out.push({ kind: 'sound', from: o.uid });
      if (o.id === x.id && side) out.push({ kind: 'price', from: o.uid });
    }
    if (s.event && eventFx(s).noise === x.floor && me.tags.includes('hatesSound') && !hasFix(s, x, 'sound')) out.push({ kind: 'sound', from: 0 });
    return out;
  }

  // ---------- ผลชั่วคราวจากเรื่องวุ่นในห้าง ----------
  const liveMods = (s, kind, f = '', uid = 0) => s.mods.filter(m => m.kind === kind && m.from <= s.turn && s.turn <= m.to && (m.uid ? m.uid === uid : m.floor === f));
  const mulOf = list => list.reduce((n, m) => n * m.mul, 1);
  const shopMods = (s, x, kind = 'gp') => [...liveMods(s, kind), ...liveMods(s, kind, x.floor), ...liveMods(s, kind, '-', x.uid)];

  // ---------- การไหลของคน ----------
  const sumFx = (s, key) => s.owned.reduce((n, id) => n + (U[id].fx[key] || 0), 0);
  function traffic(s) {
    const cal = calendar(s.turn), sea = SEASONS[cal.season], floors = builtFloors(s);
    const groups = { student: 12, worker: 9, family: 9, vip: 0 };
    for (const id of s.owned) { const u = U[id].fx; if (u.traffic) groups[u.who] += u.traffic; }
    for (const r of regulars) if (r.perk.groupTraffic && has5(s, r.id)) groups[r.group] += r.perk.groupTraffic;
    if (activeCombos(s).some(a => a.combo.fx.traffic)) groups.family += C.family.fx.traffic;
    if (s.event) groups.family += eventFx(s).traffic || 0;
    let door = Object.values(groups).reduce((a, b) => a + b, 0);
    const wide = liveMods(s, 'people'), buzz = mulOf(wide);
    for (const t of [...s.temp, ...wide.map(m => ({ amount: m.add }))]) door += t.amount;
    door = Math.max(0, door) * sea.traffic * (cal.season === 'rain' ? 0.8 : 1) * (s.xmasMode ? 1.1 : 1) * buzz;
    const train = s.floors.B1 ? sumFx(s, 'train') * sea.traffic * buzz : 0, heli = s.roof ? sumFx(s, 'heli') * sea.traffic * buzz : 0;
    groups.worker += train; groups.vip += heli;
    const keep = low => (has(s, 'lift') ? 0.95 : s.escalators[low] === 'ok' ? 0.9 : 0.75);
    const spread = (n, from, to) => {
      const a = floors.indexOf(from), b = floors.indexOf(to);
      for (let i = Math.min(a, b); i < Math.max(a, b); i++) n *= keep(floors[i]);
      return n;
    };
    const top = floors.at(-1), byFloor = {};
    for (const f of floors) {
      let n = spread(door, 'F1', f) + (train ? spread(train, 'B1', f) : 0) + (heli ? spread(heli * (has(s, 'lift') ? 0.95 : 0.75), top, f) : 0);
      if (s.shops.some(x => x.floor === f && S[x.id].tags.includes('anchor'))) n *= 1.25;
      for (const c of floorCombos(s, f)) n *= c.fx.floorTraffic || 1;
      const here = liveMods(s, 'people', f);
      n = n * mulOf(here) + here.reduce((k, m) => k + m.add, 0);
      byFloor[f] = clamp(Math.round(n), 0, 999);
    }
    return { total: Math.min(999, Math.round(door + train + heli)), byFloor, groups };
  }

  // ---------- รายได้ร้าน ----------
  const rentOf = (s, x) => {
    let n = S[x.id].rent * [0, 1, 1.15, 1.3][x.level];
    n *= Math.max(1, ...floorCombos(s, x.floor).map(c => c.fx.rentMul || 1)); // คอมโบค่าเช่าไม่คูณซ้อน ใช้ตัวสูงสุด
    return Math.round(n * mulOf(shopMods(s, x, 'rent')));
  };
  function gpOf(s, x, t = traffic(s)) {
    const d = S[x.id], cal = calendar(s.turn), sea = SEASONS[cal.season], vip = d.groups.includes('vip');
    let spend = d.spend * [0, 1, 1.25, 1.5][x.level], rate = 0.15, mul = 1;
    for (const id of s.owned) spend *= U[id].fx.spendMul || 1;
    for (const c of floorCombos(s, x.floor)) {
      rate = Math.max(rate, c.fx.gpRate || 0);
      mul *= (c.fx.gpMul || 1) * (cal.season === 'school' ? c.fx.schoolGpMul || 1 : 1);
    }
    if (cal.season === 'winter' || sea.shops?.includes(x.id)) mul *= 1.2;
    if (d.peak.includes(cal.season)) mul *= TUNE.peakMul;
    const ev = eventFx(s);
    if (ev.shops?.includes(x.id) || d.groups.includes(ev.group)) mul *= ev.mul;
    for (const r of regulars) if (has5(s, r.id)) {
      if (r.perk.catGp?.[0] === d.cat) mul *= r.perk.catGp[1];
      if (r.perk.winterGp && cal.season === 'winter') mul *= r.perk.winterGp;
      if (r.perk.vipSpend && vip) spend *= r.perk.vipSpend;
    }
    if (s.feverOn) mul *= 2;
    mul *= mulOf(shopMods(s, x));
    const kinds = new Set(troubles(s, x).map(p => p.kind));
    if (kinds.has('smell')) mul *= 0.7;
    if (kinds.has('sound')) mul *= 0.7;
    if (kinds.has('price')) mul *= 0.5;
    return Math.round(t.byFloor[x.floor] * spend * rate * mul);
  }
  function billOf(s) {
    const used = s.shops.reduce((n, x) => n + S[x.id].size, 0);
    const n = 1500 + 500 * (builtFloors(s).length + (s.roof ? 1 : 0)) + 200 * used;
    return Math.round(n * (calendar(s.turn).season === 'summer' ? 1.2 : 1) * (has(s, 'aircon') ? 0.8 : 1));
  }
  // ค่าดูแลตึกตามดาวและจำนวนชั้น คิดจากยอดจริงของเดือน ตอนคาดการณ์ใช้ยอดที่เก็บแล้ว + เทิร์นที่เหลือ
  function monthSales(s) {
    const t = traffic(s), gp = s.shops.reduce((n, x) => n + gpOf(s, x, t), 0);
    return s.monthGp + gp * (calendar(s.turn).late ? 1 : 2) + s.shops.reduce((n, x) => n + rentOf(s, x), 0);
  }
  function upkeepOf(s, sales = monthSales(s), step = s.careStar) {
    const n = builtFloors(s).length + (s.roof ? 1 : 0);
    const flat = (s.endless ? TUNE.endlessFlat : TUNE.upkeepFlat)[step];
    const rate = (s.endless ? TUNE.endlessRate : TUNE.upkeepRate)[step];
    const extra = s.endless ? TUNE.endlessFloor : TUNE.upkeepFloor;
    return rate ? Math.round(flat * n + sales * (rate + extra * Math.max(0, n - TUNE.upkeepFree))) : 0;
  }
  function feverGain(s) {
    const act = activeCombos(s), calm = s.shops.filter(x => !troubles(s, x).length).length;
    let n = TUNE.feverBase + calm * TUNE.feverPerShop + act.length * TUNE.feverPerCombo;
    if (act.some(a => a.combo.fx.feverMul)) n *= 1.5;
    if (calendar(s.turn).season === 'winter') n *= 1.25;
    if (has5(s, 'ball')) n *= 1.1;
    return n + uniqueCombos(s).reduce((m, c) => m + (c.fx.fever || 0), 0);
  }
  function mood(s, x, t = traffic(s)) {
    if (troubles(s, x).some(p => p.kind !== 'price') || x.bad >= 3) return 'angry';
    const own = mulOf(shopMods(s, x).filter(m => m.uid || m.floor));
    if (own < 1) return 'angry';
    if (t.byFloor[x.floor] < TUNE.quiet) return 'sleepy';
    return s.feverOn || own > 1 || floorCombos(s, x.floor).some(c => c.shops.includes(x.id)) ? 'happy' : 'main';
  }
  const crowd = (s, x, t = traffic(s)) => (t.byFloor[x.floor] < TUNE.quiet ? 0 : s.feverOn || t.byFloor[x.floor] >= TUNE.busy ? 3 : 1 + ((x.uid + s.turn) % 2));

  // ---------- ตรวจและจ่าย ----------
  const guard = s => (s.ended ? 'เกมรอบนี้จบแล้ว' : s.drama ? 'จัดการเรื่องในห้างก่อน' : '');
  function pay(s, cost, bucket = 'invest') {
    if (s.cash < cost) return false;
    s.cash -= cost; s.yearStats[bucket] += cost;
    return true;
  }
  const poor = (s, cost) => no(`ขาดอีก ${(cost - s.cash).toLocaleString('en-US')} บาท`);
  const bump = (s, n) => { s.rating = clamp(s.rating + n, 0, 100); };

  // ---------- คำสั่งผู้เล่น ----------
  function place(s, id, f, slot) {
    const g = guard(s); if (g) return no(g);
    if (!s.tray.includes(id)) return no('ร้านนี้ไม่อยู่ในรายชื่อผู้สมัครแล้ว');
    if (!fits(s, id, f, slot)) return no(S[id].size > 1 ? 'ต้องมีล็อกว่างติดกัน 2 ล็อก' : 'ล็อกนี้ไม่ว่าง');
    s.tray.splice(s.tray.indexOf(id), 1);
    const x = { uid: s.nextUid++, id, floor: f, slot, level: 1, bad: 0, age: 0, earned: 0, last: 0 };
    s.shops.push(x);
    s.newInTray = s.newInTray.filter(i => i !== id);
    if (s.invitedShopId === id) s.invitedShopId = null;
    if (!s.unlockedShops.includes(id)) s.unlockedShops.push(id); // รายชื่อค้างจากเซฟเก่า
    return won(s, { shop: x, found: discover(s) });
  }
  function discover(s) {
    const found = [];
    for (const { combo } of activeCombos(s)) if (!s.combosFound.includes(combo.id)) { s.combosFound.push(combo.id); found.push(combo); }
    return found;
  }
  // ผลที่จะเกิดถ้าวางตรงนี้ (ใช้โชว์ดาว/เครื่องหมายเตือนบนล็อก)
  function preview(s, id, f, slot, moving = 0) {
    if (!fits(s, id, f, slot, moving ? [moving] : [])) return null;
    const rest = { ...s, shops: s.shops.filter(o => o.uid !== moving) };
    const t = { ...s, shops: [...rest.shops, { uid: -1, id, floor: f, slot, level: 1 }] };
    const count = g => g.shops.reduce((n, o) => n + troubles(g, o).length, 0);
    return { combos: floorCombos(t, f).filter(c => c.shops.includes(id)), troubles: count(t) - count(rest) };
  }
  const moveCost = x => (S[x.id].size > 1 ? 2000 : 1000);
  function move(s, uid, f, slot) {
    const g = guard(s); if (g) return no(g);
    const x = byUid(s, uid); if (!x) return no('ไม่พบร้านนี้');
    const other = s.floors[f] ? shopAt(s, f, slot) : null;
    if (other && other.uid !== uid) {
      if (S[other.id].size !== S[x.id].size) return no('สลับได้เฉพาะร้านขนาดเท่ากัน');
      if (!pay(s, 1500)) return poor(s, 1500);
      [x.floor, x.slot, other.floor, other.slot] = [other.floor, other.slot, x.floor, x.slot];
      return won(s, { swapped: true, found: discover(s) });
    }
    if (x.floor === f && x.slot === slot) return no('ร้านอยู่ตรงนี้อยู่แล้ว');
    if (!fits(s, x.id, f, slot, [uid])) return no('ที่ว่างไม่พอ');
    if (!pay(s, moveCost(x))) return poor(s, moveCost(x));
    x.floor = f; x.slot = slot;
    return won(s, { found: discover(s) });
  }
  const levelCost = x => (x.level >= 3 ? 0 : (x.level === 1 ? [3000, 5000] : [6000, 10000])[S[x.id].size - 1]);
  function levelUp(s, uid) {
    const g = guard(s); if (g) return no(g);
    const x = byUid(s, uid); if (!x) return no('ไม่พบร้านนี้');
    if (x.level >= 3) return no('ร้านเลเวลสูงสุดแล้ว');
    const c = levelCost(x); if (!pay(s, c)) return poor(s, c);
    x.level++;
    return won(s);
  }
  function evict(s, uid) {
    const g = guard(s); if (g) return no(g);
    if (!byUid(s, uid)) return no('ไม่พบร้านนี้');
    s.shops = s.shops.filter(x => x.uid !== uid);
    bump(s, -2);
    if (s.rating <= 0) finish(s, false, 'เรตติ้งเหลือ 0 ห้างร้างสนิท');
    return ok();
  }
  function installFix(s, uid, kind) {
    const g = guard(s); if (g) return no(g);
    const x = byUid(s, uid), item = upgrades.fixtures[kind];
    if (!x || !item) return no('ติดตั้งไม่ได้');
    if (hasFix(s, x, kind)) return no('ล็อกนี้ติดแล้ว');
    if (!pay(s, item.cost)) return poor(s, item.cost);
    s.floors[x.floor].fix[x.slot] = { ...s.floors[x.floor].fix[x.slot], [kind]: true };
    return ok();
  }
  // รายการซื้อทั้งหมดพร้อมสถานะ: done / lock / cost
  function catalog(s) {
    const out = [];
    for (const f of upgrades.floors) out.push({
      key: `floor:${f.id}`, group: 'floor', name: f.name, cost: f.cost, text: f.id === 'RF' ? 'เปิดพื้นที่สวนและลานจอดฮอ' : 'เพิ่ม 3 ล็อก',
      done: f.id === 'RF' ? s.roof : !!s.floors[f.id], lock: s.star < f.star ? `ต้อง ${f.star} ดาว` : !s.floors[f.needs] ? `ต้องมี ${f.needs} ก่อน` : '',
    });
    for (const f of builtFloors(s)) out.push({ key: `wing:${f}`, group: 'floor', name: `ต่อปีกข้าง ${f}`, cost: upgrades.wings[f], text: 'เพิ่มอีก 3 ล็อก', done: s.floors[f].wing, lock: s.star < TUNE.wingStar ? `ต้อง ${TUNE.wingStar} ดาว` : '' });
    for (const f of builtFloors(s)) {
      const up = above(s, f), st = s.escalators[f], broken = st === 'broken';
      if (up) out.push({ key: `esc:${f}`, group: 'common', name: `${broken ? 'ซ่อม' : ''}บันไดเลื่อน ${f}-${up}`, cost: broken ? upgrades.escalator.repair : upgrades.escalator.cost, text: 'คนหายระหว่างชั้นเหลือ 10%', done: st === 'ok', lock: '' });
    }
    for (const u of upgrades.items) {
      const missing = u.needs && !(u.needs === 'RF' ? s.roof : s.floors[u.needs]);
      out.push({ key: `item:${u.id}`, group: u.group, name: u.name, cost: u.cost, text: u.text, done: has(s, u.id), lock: s.star < u.star ? `ต้อง ${u.star} ดาว` : missing ? `ต้องมี${u.needs === 'RF' ? 'ดาดฟ้า' : ` ${u.needs} `}ก่อน` : '' });
    }
    return out;
  }
  function buy(s, key) {
    const g = guard(s); if (g) return no(g);
    const it = catalog(s).find(x => x.key === key);
    if (!it) return no('ไม่พบรายการนี้');
    if (it.done) return no('มีแล้ว');
    if (it.lock) return no(it.lock);
    if (!pay(s, it.cost)) return poor(s, it.cost);
    const [type, id] = key.split(':');
    if (type === 'floor' && id === 'RF') s.roof = true;
    else if (type === 'floor') s.floors[id] = { wing: false, fix: {} };
    else if (type === 'wing') s.floors[id].wing = true;
    else if (type === 'esc') s.escalators[id] = 'ok';
    else { s.owned.push(id); if (U[id].fx.ratingOnce) bump(s, U[id].fx.ratingOnce); }
    return won(s, { item: it });
  }
  const eventCost = (s, id) => Math.round(EV[id].cost * (calendar(s.turn).season === 'school' ? 0.85 : 1));
  // เหตุที่จองกิจกรรมนี้ไม่ได้ตอนนี้ ว่าง = จองได้
  const eventBlock = (s, id) => (calendar(s.turn).late ? 'จองได้เฉพาะต้นเดือน' : s.event ? 'ลานถูกจองแล้วในรอบนี้' : s.plazaOff === s.turn ? 'กองถ่ายใช้ลานอยู่' : s.eventLog[id] && s.turn - s.eventLog[id] <= TUNE.eventRest ? 'เพิ่งจัดไปเดือนก่อน ขอพักก่อน' : '');
  function bookEvent(s, id) {
    const g = guard(s); if (g) return no(g);
    if (!EV[id]) return no('ไม่พบอีเวนต์นี้');
    const why = eventBlock(s, id); if (why) return no(why);
    const c = eventCost(s, id); if (!pay(s, c, 'other')) return poor(s, c);
    s.event = id; s.eventLog[id] = s.turn;
    return won(s);
  }
  function useFever(s) {
    const g = guard(s); if (g) return no(g);
    if (s.feverOn) return no('นาทีทองเปิดอยู่แล้ว');
    if (s.fever < 100) return no('หลอด Fever ยังไม่เต็ม');
    if (!calendar(s.turn).late) return no('เปิดนาทีทองได้ตอนปลายเดือน');
    s.feverOn = true; s.fever = 0; s.feverCount++;
    return won(s);
  }

  // ---------- ปลดล็อกแบรนด์ ----------
  const best = (s, ids) => Math.max(0, ...s.shops.filter(x => ids.includes(x.id)).map(x => x.level));
  const wings = s => builtFloors(s).filter(f => s.floors[f].wing).length;
  // แต่ละชนิดคืนรายการ [ชื่อค่า, ตอนนี้, ต้องได้] ครบทุกแถวถือว่าผ่าน ชื่อค่าตรงกับช่องเติมในข้อความ now
  const NEEDS = {
    star_only: () => [],
    category_count: (s, u) => [['count', s.shops.filter(x => S[x.id].cat === u.cat).length, u.count]],
    shop_level: (s, u) => [['level', best(s, u.shopIds), u.level]],
    shop_present: (s, u) => [['count', best(s, u.shopIds) ? 1 : 0, 1]],
    rating: (s, u) => [['rating', Math.floor(s.rating), u.rating]],
    traffic: (s, u) => [['traffic', traffic(s).total, u.traffic]],
    expansion: (s, u) => (u.need === 'any' ? [['count', wings(s) + (s.floors.B1 ? 1 : 0), 1]] : [['f3', ['F3', 'F4', 'F5'].some(f => s.floors[f]) ? 1 : 0, 1], ['wing', wings(s), 1]]),
    fever_and_shop: (s, u) => [['fever', s.feverCount, u.fever], ...NEEDS.shop_present(s, u)],
    shop_level_or_combo: (s, u) => (s.combosFound.includes(u.comboId) ? [['combo', 1, 1]] : NEEDS.shop_level(s, u)),
    compound: (s, u) => u.all.flatMap(c => NEEDS[c.type](s, c)),
  };
  // ความคืบหน้าของร้าน: now = ค่าปัจจุบัน (ไม่เกินเป้า) ไว้เติมในข้อความเงื่อนไข
  function unlockProgress(s, id) {
    const u = S[id].unlock; if (!u) return { done: true, now: {} };
    const rows = [['star', s.star, u.minStar], ...NEEDS[u.type](s, u)];
    return { done: rows.every(([, n, need]) => n >= need), now: Object.fromEntries(rows.map(([k, n, need]) => [k, Math.min(n, need)])) };
  }
  // ปลดแล้วไม่ล็อกกลับ คืนเฉพาะร้านที่เพิ่งปลดในจังหวะนี้
  function checkShopUnlocks(s) {
    const got = shops.filter(x => !s.unlockedShops.includes(x.id) && unlockProgress(s, x.id).done).map(x => x.id);
    s.unlockedShops.push(...got); s.newlyUnlockedQueue.push(...got);
    return got;
  }
  const won = (s, extra = {}) => ok({ ...extra, unlocked: checkShopUnlocks(s) });

  // ---------- นายหน้าและเทียบเชิญ ----------
  const scoutCost = s => Math.round(TUNE.scoutCost * STAR_SCALE[s.star] * TUNE.scoutUp ** s.refreshCountThisMonth / 100) * 100;
  function scout(s) {
    const g = guard(s); if (g) return no(g);
    const c = scoutCost(s); if (!pay(s, c, 'other')) return poor(s, c);
    s.refreshCountThisMonth++;
    fillTray(s, true);
    return ok({ cost: c });
  }
  const inviteCost = (s, id) => Math.round(S[id].rent * TUNE.inviteMul[S[id].size] * (s.newPlus ? TUNE.invitePlus : 1) / 10) * 10;
  // เหตุที่เชิญร้านนี้ไม่ได้ตอนนี้ ว่าง = เชิญได้
  const inviteBlock = (s, id) => (!s.unlockedShops.includes(id) ? 'locked' : s.star < TUNE.inviteStar ? 'star' : s.tray.includes(id) ? 'tray' : s.inviteTickets > 0 ? '' : s.inviteCooldown > 0 ? 'wait' : s.cash < inviteCost(s, id) ? 'poor' : '');
  function invite(s, id) {
    const g = guard(s); if (g) return no(g);
    if (!S[id]) return no('ไม่พบร้านนี้');
    const why = inviteBlock(s, id), free = s.inviteTickets > 0, c = free ? 0 : inviteCost(s, id);
    if (why) return why === 'poor' ? poor(s, c) : no({ locked: 'ร้านนี้ยังไม่ปลดล็อก', star: `เชิญได้ตอน ${TUNE.inviteStar} ดาว`, tray: 'อยู่ในรายชื่อแล้ว', wait: `เชิญได้อีกใน ${s.inviteCooldown} เทิร์น` }[why]);
    if (free) s.inviteTickets--; // ตั๋วฟรี: ไม่เสียเงิน ข้ามเวลาพัก และไม่เริ่มนับพักใหม่
    else { pay(s, c, 'other'); s.inviteCooldown = TUNE.inviteRest; }
    s.invitedShopId = id;
    s.newlyUnlockedQueue = s.newlyUnlockedQueue.filter(i => i !== id);
    s.tray.unshift(id);
    if (s.tray.length > 3) { // เต็ม 3 ช่อง: ร้านท้ายสุดที่ไม่ใช่แบรนด์ใหม่ถอยให้ก่อน ถ้าใหม่หมดให้กลับไปต่อคิวเดือนหน้า
      const at = s.tray.findLastIndex((i, n) => n > 0 && !s.newInTray.includes(i)), [off] = s.tray.splice(at < 0 ? 3 : at, 1);
      if (s.newInTray.includes(off)) { s.newInTray = s.newInTray.filter(i => i !== off); s.newlyUnlockedQueue.unshift(off); }
    }
    return ok({ cost: c });
  }

  // ---------- ผู้สมัคร / คำขอ / ดราม่า ----------
  // scouted = จ้างนายหน้ากลางเดือน: คงร้านที่เชิญไว้ช่องแรก ที่เหลือเป็นหน้าใหม่ที่ไม่ซ้ำรายชื่อเดิม
  function fillTray(s, scouted = false) {
    const isOpen = id => s.shops.some(x => x.id === id), out = scouted && s.invitedShopId ? [s.invitedShopId] : [];
    const pool = shops.map(x => x.id).filter(i => s.unlockedShops.includes(i) && !(scouted && s.tray.includes(i)));
    const take = from => { const l = from.filter(i => !out.includes(i)); if (l.length) out.push(pick(s, l)); };
    const n = scouted || s.turn === 1 ? 3 : 2 + Math.floor(rnd(s) * 2);
    if (!scouted) { // ต้นเดือน: แบรนด์ที่เพิ่งปลดล็อกได้ช่องแน่นอน 1 ช่อง ที่เหลือรอคิวเดือนถัดไป
      s.invitedShopId = null; s.refreshCountThisMonth = 0;
      s.newlyUnlockedQueue = s.newlyUnlockedQueue.filter(i => !isOpen(i));
      if (s.newlyUnlockedQueue.length) out.push(s.newlyUnlockedQueue[0]);
    }
    // ร้านที่ลูกค้าขอ มีโอกาสโผล่มาสมัครก่อน
    const asked = s.requests.map(q => q.shop).filter(i => pool.includes(i) && !isOpen(i));
    if (asked.length && rnd(s) < 0.7) take(asked);
    // ห้าง 1 ดาว: ให้ 1 ช่องเป็นร้านที่ต่อคอมโบกับร้านในตึกได้ เลือกชุดที่ใกล้ครบที่สุดก่อน
    if (s.star === 1 && rnd(s) < TUNE.helpOdds) {
      const near = pool.filter(i => !isOpen(i))
        .flatMap(id => comboHints(s, id).filter(h => h.combo.shops.every(i => s.unlockedShops.includes(i))).slice(0, 1).map(h => ({ id, n: h.left + (h.swap ? 10 : 0) })));
      const least = Math.min(...near.map(h => h.n));
      take(near.filter(h => h.n === least).map(h => h.id));
    }
    const fresh = pool.filter(i => !isOpen(i));
    while (out.length < n) take(rnd(s) < 0.8 && fresh.some(i => !out.includes(i)) ? fresh : pool);
    s.tray = out;
    s.newInTray = out.filter(i => s.newlyUnlockedQueue.includes(i));
    s.newlyUnlockedQueue = s.newlyUnlockedQueue.filter(i => !out.includes(i));
  }
  function newRequest(s) {
    const open = regulars.filter(r => s.unlockedShops.includes(r.want) && !s.requests.some(q => q.who === r.id));
    if (!open.length) return null;
    const missing = open.filter(r => !s.shops.some(x => x.id === r.want));
    const r = pick(s, missing.length ? missing : open), q = { who: r.id, shop: r.want, until: s.turn + r.turns - 1 };
    s.requests.push(q);
    return q;
  }
  // ที่เกิดเหตุทั้งหมดที่เป็นไปได้ตอนนี้ ว่าง = เรื่องนี้ยังไม่เข้าเงื่อนไข
  function places(s, d) {
    const used = builtFloors(s).filter(f => s.shops.some(x => x.floor === f)), at = x => ({ floor: x.floor, uid: x.uid });
    if (d.pick === 'floor') return used.map(floor => ({ floor }));
    if (d.pick === 'top') return used.slice(-1).map(floor => ({ floor }));
    if (d.pick === 'shop') return s.shops.map(at);
    if (d.pick === 'quiet') {
      const t = traffic(s).byFloor, low = Math.min(...used.map(f => t[f]));
      return s.shops.filter(x => t[x.floor] === low).map(at);
    }
    if (d.pick === 'clash') return s.shops.flatMap(x => troubles(s, x).filter(p => p.from && p.kind !== 'price').map(p => ({ ...at(x), uidB: p.from, kind: p.kind })));
    if (d.pick === 'festival') { const c = calendar(s.turn); return c.late && (c.month === 3 || c.month === 12) && (s.endless || s.turn < MAIN_TURNS) ? [{ kind: c.month === 3 ? 'songkran' : 'newyear' }] : []; }
    return [{}];
  }
  // เรื่องเดิมพัก 8 เทิร์น และเหตุซวยไม่มาสองเดือนติดกัน ถ้าไม่มีเรื่องเข้าเงื่อนไขเลย เดือนนั้นสงบ
  function dramaPool(s) {
    const cal = calendar(s.turn), last = s.lastDrama, unlucky = !!last && D[last].bad && s.turn - s.dramaLog[last] <= 2;
    return events.dramas.filter(d => !(d.bad && unlucky) && !(s.dramaLog[d.id] && s.turn - s.dramaLog[d.id] < TUNE.dramaRest) && !(s.calm[d.id] >= s.turn)
      && (!d.season || d.season === cal.season) && s.star >= (d.star || 1) && cal.year >= (d.year || 1)
      && (d.needs !== 'escalator' || Object.values(s.escalators).includes('ok')) && places(s, d).length);
  }
  function pickDrama(s) {
    const open = dramaPool(s), d = open.find(x => x.pick === 'festival') || (open.length ? pick(s, open) : null); // เทศกาลมาตามปฏิทิน ไม่ต้องลุ้น
    if (!d) return;
    s.scene = pick(s, places(s, d));
    s.drama = s.lastDrama = d.id; s.dramaLog[d.id] = s.turn;
  }
  // เรื่องที่พร้อมโชว์: เติมชื่อร้าน ชั้น และราคาตามดาวแล้ว
  function dramaView(s) {
    const d = D[s.drama]; if (!d) return null;
    const c = s.scene || places(s, d)[0] || {}, a = byUid(s, c.uid), b = byUid(s, c.uidB), money = n => Math.round(n * STAR_SCALE[s.star]);
    const kind = { smell: 'Smell', sound: 'Sound', songkran: 'Songkran', newyear: 'Newyear' }[c.kind] || '', big = s.shops.filter(x => S[x.id].size > 1).length >= 2;
    const fill = (t, o = {}) => t.replace(/\{(\w+)\}/g, (_, k) => ({ floor: c.floor, shop: a && S[a.id].name, owner: a && S[a.id].owner, shopB: b && S[b.id].name, festival: c.kind === 'songkran' ? 'สงกรานต์' : 'ปีใหม่', ...o })[k] ?? '');
    return { id: d.id, title: fill(d.title), text: fill(d[`text${kind}`] || d.text), choices: d.choices.map(ch => {
      const cost = money(ch.cost || 0), gain = money(ch.gain || 0), o = { cost: cost.toLocaleString('en-US'), gain: gain.toLocaleString('en-US') };
      return { label: fill(ch[`label${kind}`] || ch.label), hint: fill(big && ch.hintBig || ch.hint, o), result: ch.result ? fill(ch.result, o) : '', cost, gain, poor: cost > 0 && s.cash < cost, mods: big && ch.fx.big || ch.fx.mods || [] };
    }) };
  }
  function breakEscalator(s) {
    const good = Object.keys(s.escalators).filter(f => s.escalators[f] === 'ok');
    if (!good.length) return null;
    const f = pick(s, good);
    s.escalators[f] = 'broken';
    return f;
  }
  function chooseDrama(s, index) {
    const ch = s.drama && D[s.drama].choices[index];
    if (!ch) return no('ไม่มีตัวเลือกนี้');
    const e = ch.fx, v = dramaView(s).choices[index], at = s.scene || places(s, D[s.drama])[0] || {};
    if (v.cost && !pay(s, v.cost, 'other')) return poor(s, v.cost);
    if (v.gain) { s.cash += v.gain; s.yearStats.other -= v.gain; }
    for (const m of v.mods) { const from = s.turn + (m.from || 0); s.mods.push({ kind: m.kind, mul: m.mul ?? 1, add: m.add || 0, floor: m.on === 'floor' ? at.floor : '', uid: m.on === 'shop' ? at.uid : 0, from, to: from + m.turns - 1 }); }
    if (e.calm) s.calm[s.drama] = e.calm === 'season' ? (calendar(s.turn).year - 1) * 24 + 16 : s.turn + e.calm; // หน้าฝนจบเทิร์นที่ 16 ของปี
    if (e.plazaOff) s.plazaOff = s.turn + 1;
    if (e.cash) { s.cash += e.cash; s.yearStats.other -= e.cash; }
    if (e.rating) bump(s, e.rating);
    if (e.fever) s.fever = clamp(s.fever + e.fever, 0, 100);
    if (e.traffic) s.temp.push({ amount: e.traffic, turns: 1 });
    if (e.break) breakEscalator(s);
    s.drama = s.scene = null;
    if (s.rating <= 0) finish(s, false, 'เรตติ้งเหลือ 0 ห้างร้างสนิท');
    return won(s, { hint: v.hint, result: v.result });
  }

  // ---------- ดาว / อันดับ / จบเกม ----------
  function starGoal(s) {
    const g = (label, now, need) => ({ label, now: Math.floor(now), need, done: now >= need });
    if (s.star === 1) return [g('เรตติ้ง', s.rating, 55), g('คอมโบที่ติดอยู่', activeCombos(s).length, 1)];
    if (s.star === 2) return [g('เรตติ้ง', s.rating, 70), g('คนเดินต่อเทิร์น', traffic(s).total, 80)];
    if (s.star === 3) return [g('เรตติ้ง', s.rating, 85), g('คำขอที่ทำสำเร็จ', s.cleared, 5)];
    if (s.star === 4) return [g('เรตติ้ง', s.rating, 95), g('อันดับ 1 สิ้นปี', s.champion ? 1 : 0, 1)];
    return [];
  }
  function checkStar(s) {
    let up = 0;
    while (s.star < 5 && starGoal(s).every(g => g.done)) up = ++s.star;
    return up;
  }
  const profit = y => y.rent + y.gp - y.bills - y.other;
  function yearEnd(s, year) {
    const y = s.yearStats, net = profit(y), avg = y.turns ? y.traffic / y.turns : 0;
    const score = Math.max(0, Math.round(net / 10 + s.rating * 100 + activeCombos(s).length * 800 + avg * 30));
    const table = RIVALS.map(([name, ...p]) => ({ name, score: p[year - 1] ?? p[2] + (p[2] - p[1]) * (year - 3) }));
    table.push({ name: s.name, score, me: true });
    table.sort((a, b) => b.score - a.score || (a.me ? -1 : 1));
    const spot = table.findIndex(x => x.me) + 1, prize = PRIZES[spot] || null;
    if (prize) { s.cash += prize.cash; bump(s, prize.rating); s.trophies.push({ year, rank: spot }); }
    if (spot === 1) s.champion = true;
    s.totalScore += score;
    const best = Object.entries(y.byShop).sort((a, b) => b[1] - a[1])[0];
    s.yearStats = newYear();
    return { year, table, place: spot, prize, score, net, invest: y.invest, visitors: y.traffic, best: best ? { id: best[0], amount: best[1] } : null };
  }
  function finish(s, win, reason, canEndless = false) {
    const title = win ? { 3: 'ผู้กู้ชีพห้างประจำย่าน', 4: 'เจ้าพ่อแลนด์มาร์ก', 5: 'ตำนานแห่งซอยลึก' }[s.star] : canEndless ? 'ผู้จัดการมือใหม่ใจสู้' : 'อดีตเจ้าของห้าง';
    s.ended = { win, reason, title, score: Math.max(0, s.totalScore + s.star * 5000 + Math.round(s.cash / 10)), canEndless };
  }
  function goEndless(s) {
    if (!s.ended?.canEndless) return no('รอบนี้เล่นต่อไม่ได้');
    s.ended = null; s.endless = true;
    return ok();
  }

  // ---------- เปิดห้าง: จบ 1 เทิร์น ----------
  function endTurn(s) {
    const g = guard(s); if (g) return no(g);
    const cal = calendar(s.turn), t = traffic(s), y = s.yearStats, notes = [], rating0 = s.rating;
    const rep = { ok: true, turn: s.turn, late: cal.late, traffic: t.total, byUid: {}, gp: 0, monthGp: 0, rent: 0, bill: 0, upkeep: 0, notes, fever: s.feverOn, requestsDone: [], left: [], year: null, starUp: 0 };
    // 1) GP
    for (const x of s.shops) {
      const n = gpOf(s, x, t);
      rep.byUid[x.uid] = n; x.last = n; x.earned += n; x.age++; rep.gp += n; y.byShop[x.id] = (y.byShop[x.id] || 0) + n;
    }
    s.monthGp += rep.gp; rep.monthGp = s.monthGp; s.cash += rep.gp; y.gp += rep.gp; y.traffic += t.total; y.turns++; s.visitors += t.total;
    // 2) เรตติ้งและ Fever
    if (!s.feverOn) s.fever = clamp(s.fever + feverGain(s), 0, 100);
    for (const c of uniqueCombos(s)) if (c.fx.rating) bump(s, c.fx.rating);
    if (s.event) { const e = eventFx(s); if (e.rating) bump(s, e.rating); if (e.fever) s.fever = clamp(s.fever + e.fever, 0, 100); }
    // 3) ความพอใจร้าน (ประเมินพร้อมกันทุกร้านก่อนมีใครย้ายออก)
    for (const { x, p } of s.shops.map(x => ({ x, p: troubles(s, x) }))) {
      if (p.some(q => q.kind === 'smell')) bump(s, -2);
      x.bad = p.some(q => q.kind !== 'price') || t.byFloor[x.floor] < TUNE.quiet ? x.bad + 1 : 0;
      if (x.bad === 3) notes.push({ type: 'warn', text: `${S[x.id].name} เตือนแล้ว เทิร์นหน้าจะย้ายออก` });
    }
    // 4) ค่าเช่าและบิลปลายเดือน เก็บก่อนร้านย้ายออก
    if (cal.late) {
      for (const x of s.shops) { const n = rentOf(s, x); rep.rent += n; y.byShop[x.id] = (y.byShop[x.id] || 0) + n; }
      rep.upkeep = upkeepOf(s, s.monthGp + rep.rent);
      rep.bill = billOf(s) + rep.upkeep;
      s.monthGp = 0;
      if (s.careStar < s.star) s.careStar++;
      s.cash += rep.rent - rep.bill; y.rent += rep.rent; y.bills += rep.bill;
    }
    // 5) ร้านขอย้ายออก / หมดสัญญา (เรตติ้งต่ำกว่า 50 มีโอกาสไม่ต่อ)
    for (const x of [...s.shops]) {
      let why = x.bad >= 4 ? 'ทนไม่ไหว ปิดร้านหนี' : '';
      if (!why && x.age % TUNE.contractTurns === 0 && rnd(s) < (50 - s.rating) / 50) why = 'หมดสัญญาแล้วไม่ต่อ';
      if (why) { s.shops = s.shops.filter(o => o !== x); bump(s, -3); rep.left.push(x.id); notes.push({ type: 'bad', text: `${S[x.id].name} ${why}` }); }
    }
    // 6) ลูกค้าประจำและคำขอ
    s.requests = s.requests.filter(q => {
      const r = R[q.who];
      if (s.shops.some(x => x.id === q.shop)) {
        const w = r.reward;
        s.cash += w.cash; y.other -= w.cash;
        if (w.rating) bump(s, w.rating);
        if (w.fever) s.fever = clamp(s.fever + w.fever, 0, 100);
        if (w.traffic) s.temp.push({ amount: w.traffic, turns: 2 }); // หักทิ้ง 1 ตอนจบเทิร์นนี้ เหลือผลเทิร์นหน้า
        s.cleared++; s.regulars[r.id] += 3; rep.requestsDone.push(r.id);
        notes.push({ type: 'good', text: `${r.name} สมหวัง +${w.cash.toLocaleString('en-US')} บาท${r.thanks ? ` “${r.thanks}”` : ''}` });
        return false;
      }
      if (s.turn >= q.until) { notes.push({ type: 'warn', text: `คำขอของ${r.name}หมดเวลา` }); return false; }
      return true;
    });
    for (const r of regulars) {
      if (s.shops.some(x => r.favs.includes(x.id))) s.regulars[r.id]++;
      if (has5(s, r.id) && !s.perksDone.includes(r.id)) {
        s.perksDone.push(r.id);
        if (r.perk.ratingOnce) bump(s, r.perk.ratingOnce);
        notes.push({ type: 'good', text: `${r.name} สนิทเต็ม: ${r.perkText}` });
      }
    }
    // 7) ของพัง
    if (cal.late && rnd(s) < (cal.season === 'rain' ? TUNE.breakRain : TUNE.breakChance)) {
      const f = breakEscalator(s);
      if (f) notes.push({ type: 'bad', text: `บันไดเลื่อนชั้น ${f} พัง` });
    }
    // 8) สิ้นปี ดาว และแพ้ชนะ
    if (cal.yearEnd) rep.year = yearEnd(s, cal.year);
    s.negTurns = s.cash < 0 ? s.negTurns + 1 : 0;
    rep.starUp = checkStar(s);
    rep.unlocked = checkShopUnlocks(s); // ยังนับผลกิจกรรมและนาทีทองของเทิร์นนี้
    rep.ratingDelta = Math.round((s.rating - rating0) * 10) / 10;
    s.temp = s.temp.map(x => ({ ...x, turns: x.turns - 1 })).filter(x => x.turns > 0);
    s.mods = s.mods.filter(m => m.to > s.turn);
    s.event = null; s.feverOn = false;
    if (s.rating <= 0) finish(s, false, 'เรตติ้งเหลือ 0 ห้างร้างสนิท');
    else if (s.negTurns >= 4) finish(s, false, 'เงินติดลบครบ 4 เทิร์น ธนาคารยึดห้าง');
    else if (s.turn === MAIN_TURNS && !s.endless) finish(s, s.star >= 3, s.star >= 3 ? 'กู้ห้างสำเร็จครบ 3 ปี' : 'อยู่รอดครบ 3 ปี แต่ยังไม่ถึง 3 ดาว', true);
    else if (s.negTurns > 0) notes.push({ type: 'bad', text: `เงินติดลบ ${s.negTurns}/4 เทิร์น ระวังโดนยึด` });
    // 9) ขึ้นเทิร์นใหม่
    s.turn++;
    s.inviteCooldown = Math.max(0, s.inviteCooldown - 1);
    rep.unlocked.push(...checkShopUnlocks(s));
    if (!calendar(s.turn).late) fillTray(s);
    if (s.turn >= s.nextRequest) { rep.newRequest = newRequest(s); s.nextRequest = s.turn + 4 + Math.floor(rnd(s) * 3); }
    if (!s.ended && !cal.late) pickDrama(s);
    return rep;
  }

  return {
    S, C, R, U, EV, D, data, newGame, normalize, codeHash, codeList, redeem, exportSave, importSave, builtFloors, slotCount, above, below, shopAt, byUid, fits, hasFix, has, rank,
    floorCombos, activeCombos, comboHints, troubles, traffic, rentOf, gpOf, billOf, upkeepOf, eventFx, inSeason, feverGain, unlockProgress, checkShopUnlocks, scoutCost, scout, inviteCost, inviteBlock, invite, mood, crowd, place, preview, moveCost, move, levelCost, levelUp, evict, installFix,
    catalog, buy, eventCost, eventBlock, bookEvent, useFever, shopMods, dramaPool, dramaView, chooseDrama, starGoal, goEndless, endTurn, guard, profit,
  };
}
