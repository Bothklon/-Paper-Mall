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
const RIVALS = [
  ['ตลาดนัดติดแอร์', 8000, 12000, 16000], ['เซ็นทรัลซอยลึก', 14000, 20000, 26000],
  ['พารากอนชานเมือง', 22000, 32000, 42000], ['เมกะมอลล์แลนด์มาร์ก', 30000, 45000, 60000],
];
const PRIZES = [null, { cash: 20000, rating: 10 }, { cash: 12000, rating: 6 }, { cash: 6000, rating: 3 }];
// ค่าที่เอกสารไม่ได้ระบุตัวเลขไว้ รวมไว้ที่เดียวเพื่อปรับสมดุล
export const TUNE = { peakMul: 1.1, contractTurns: 24, feverBase: 3, feverPerShop: 1, feverPerCombo: 4, quiet: 15, busy: 60, breakChance: 0.05, breakRain: 0.1, rankPoints: 6, earlyOfferRating: 50, wingStar: 2 };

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
  const index = list => Object.fromEntries(list.map(x => [x.id, x]));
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
  function newGame({ name = 'ห้างเก่าหน้าปากซอย', seed = Date.now(), combosFound = [] } = {}) {
    const s = {
      v: SAVE_VERSION, name: String(name).trim().slice(0, 24) || 'ห้างเก่าหน้าปากซอย', rng: seed >>> 0, turn: 1,
      cash: 12000, rating: 45, fever: 0, feverOn: false, star: 1, nextUid: 2,
      floors: { F1: { wing: false, fix: {} }, F2: { wing: false, fix: {} } }, roof: false,
      escalators: { F1: 'broken' }, owned: [],
      shops: [{ uid: 1, id: 'twenty', floor: 'F1', slot: 0, level: 1, bad: 0, age: 0, earned: 0, last: 0 }],
      tray: [], event: null, temp: [], requests: [], nextRequest: 2, cleared: 0,
      regulars: Object.fromEntries(regulars.map(r => [r.id, 0])), perksDone: [],
      combosFound: combosFound.filter(id => C[id]), negTurns: 0, drama: null, lastDrama: null,
      yearStats: newYear(), totalScore: 0, champion: false, trophies: [], ended: null, endless: false, visitors: 0,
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
    const int = (v, d, a, z) => clamp(Math.floor(num(v, d)), a, z);
    s.name = String(raw.name || s.name).slice(0, 24);
    s.rng = num(raw.rng, 1) >>> 0;
    s.turn = int(raw.turn, 1, 1, 99999);
    s.cash = Math.round(num(raw.cash, 12000));
    s.rating = clamp(num(raw.rating, 45), 0, 100);
    s.fever = clamp(num(raw.fever, 0), 0, 100);
    s.star = int(raw.star, 1, 1, 5);
    for (const k of ['negTurns', 'cleared', 'totalScore', 'visitors']) s[k] = Math.max(0, Math.round(num(raw[k], 0)));
    s.nextRequest = int(raw.nextRequest, s.turn + 1, 1, 1e6);
    for (const k of ['feverOn', 'roof', 'champion', 'endless']) s[k] = raw[k] === true;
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
    s.owned = [...new Set(list(raw.owned).filter(id => U[id]))];
    s.combosFound = [...new Set(list(raw.combosFound).filter(id => C[id]))];
    s.perksDone = [...new Set(list(raw.perksDone).filter(id => R[id]))];
    s.regulars = Object.fromEntries(regulars.map(r => [r.id, clamp(num(obj(raw.regulars)[r.id], 0), 0, 999)]));
    s.shops = [];
    let uid = 1;
    for (const x of list(raw.shops)) {
      if (!x || !S[x.id] || !s.floors[x.floor] || !fits(s, x.id, x.floor, x.slot)) continue;
      s.shops.push({ uid: uid++, id: x.id, floor: x.floor, slot: x.slot, level: int(x.level, 1, 1, 3), bad: int(x.bad, 0, 0, 4), age: int(x.age, 0, 0, 1e6), earned: num(x.earned, 0), last: num(x.last, 0) });
    }
    s.nextUid = uid;
    s.tray = list(raw.tray).filter(id => S[id]);
    s.event = EV[raw.event] ? raw.event : null;
    s.drama = D[raw.drama] ? raw.drama : null;
    s.lastDrama = D[raw.lastDrama] ? raw.lastDrama : null;
    s.temp = list(raw.temp).filter(x => x && Number.isFinite(x.amount) && Number.isFinite(x.turns) && x.turns > 0).map(x => ({ amount: x.amount, turns: x.turns }));
    s.requests = list(raw.requests).filter(q => q && R[q.who] && S[q.shop] && Number.isFinite(q.until)).map(q => ({ who: q.who, shop: q.shop, until: q.until }));
    const y = obj(raw.yearStats);
    s.yearStats = newYear();
    for (const k of ['rent', 'gp', 'bills', 'other', 'invest', 'traffic', 'turns']) s.yearStats[k] = num(y[k], 0);
    for (const [k, v] of Object.entries(obj(y.byShop))) if (S[k]) s.yearStats.byShop[k] = num(v, 0);
    s.trophies = list(raw.trophies).filter(t => t && Number.isFinite(t.year) && Number.isFinite(t.rank)).map(t => ({ year: t.year, rank: t.rank }));
    const e = raw.ended;
    s.ended = e && typeof e === 'object' ? { win: e.win === true, reason: String(e.reason || ''), title: String(e.title || ''), score: num(e.score, 0), canEndless: e.canEndless === true } : null;
    return s;
  }
  const hash = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0).toString(36); };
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
    if (s.event && EV[s.event].fx.noise === x.floor && me.tags.includes('hatesSound') && !hasFix(s, x, 'sound')) out.push({ kind: 'sound', from: 0 });
    return out;
  }

  // ---------- การไหลของคน ----------
  const sumFx = (s, key) => s.owned.reduce((n, id) => n + (U[id].fx[key] || 0), 0);
  function traffic(s) {
    const cal = calendar(s.turn), sea = SEASONS[cal.season], floors = builtFloors(s);
    const groups = { student: 12, worker: 9, family: 9, vip: 0 };
    for (const id of s.owned) { const u = U[id].fx; if (u.traffic) groups[u.who] += u.traffic; }
    for (const r of regulars) if (r.perk.groupTraffic && has5(s, r.id)) groups[r.group] += r.perk.groupTraffic;
    if (activeCombos(s).some(a => a.combo.fx.traffic)) groups.family += C.family.fx.traffic;
    if (s.event) groups.family += EV[s.event].fx.traffic || 0;
    let door = Object.values(groups).reduce((a, b) => a + b, 0);
    for (const t of s.temp) door += t.amount;
    door = Math.max(0, door) * sea.traffic * (cal.season === 'rain' ? 0.8 : 1);
    const train = s.floors.B1 ? sumFx(s, 'train') * sea.traffic : 0, heli = s.roof ? sumFx(s, 'heli') * sea.traffic : 0;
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
      byFloor[f] = Math.min(999, Math.round(n));
    }
    return { total: Math.min(999, Math.round(door + train + heli)), byFloor, groups };
  }

  // ---------- รายได้ร้าน ----------
  const rentOf = (s, x) => {
    let n = S[x.id].rent * [0, 1, 1.15, 1.3][x.level];
    n *= Math.max(1, ...floorCombos(s, x.floor).map(c => c.fx.rentMul || 1)); // คอมโบค่าเช่าไม่คูณซ้อน ใช้ตัวสูงสุด
    return Math.round(n);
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
    const ev = s.event && EV[s.event].fx;
    if (ev?.shops?.includes(x.id)) mul *= ev.mul;
    for (const r of regulars) if (has5(s, r.id)) {
      if (r.perk.catGp?.[0] === d.cat) mul *= r.perk.catGp[1];
      if (r.perk.vipSpend && vip) spend *= r.perk.vipSpend;
    }
    if (s.feverOn) mul *= 2;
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
    if (t.byFloor[x.floor] < TUNE.quiet) return 'sleepy';
    return s.feverOn || floorCombos(s, x.floor).some(c => c.shops.includes(x.id)) ? 'happy' : 'main';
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
    return ok({ shop: x, found: discover(s) });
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
      return ok({ swapped: true, found: discover(s) });
    }
    if (x.floor === f && x.slot === slot) return no('ร้านอยู่ตรงนี้อยู่แล้ว');
    if (!fits(s, x.id, f, slot, [uid])) return no('ที่ว่างไม่พอ');
    if (!pay(s, moveCost(x))) return poor(s, moveCost(x));
    x.floor = f; x.slot = slot;
    return ok({ found: discover(s) });
  }
  const levelCost = x => (x.level >= 3 ? 0 : (x.level === 1 ? [3000, 5000] : [6000, 10000])[S[x.id].size - 1]);
  function levelUp(s, uid) {
    const g = guard(s); if (g) return no(g);
    const x = byUid(s, uid); if (!x) return no('ไม่พบร้านนี้');
    if (x.level >= 3) return no('ร้านเลเวลสูงสุดแล้ว');
    const c = levelCost(x); if (!pay(s, c)) return poor(s, c);
    x.level++;
    return ok();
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
    return ok({ item: it });
  }
  const eventCost = (s, id) => Math.round(EV[id].cost * (calendar(s.turn).season === 'school' ? 0.85 : 1));
  function bookEvent(s, id) {
    const g = guard(s); if (g) return no(g);
    if (!EV[id]) return no('ไม่พบอีเวนต์นี้');
    if (calendar(s.turn).late) return no('จองได้เฉพาะต้นเดือน');
    if (s.event) return no('ลานถูกจองแล้วในรอบนี้');
    const c = eventCost(s, id); if (!pay(s, c, 'other')) return poor(s, c);
    s.event = id;
    return ok();
  }
  function useFever(s) {
    const g = guard(s); if (g) return no(g);
    if (s.feverOn) return no('นาทีทองเปิดอยู่แล้ว');
    if (s.fever < 100) return no('หลอด Fever ยังไม่เต็ม');
    if (!calendar(s.turn).late) return no('เปิดนาทีทองได้ตอนปลายเดือน');
    s.feverOn = true; s.fever = 0;
    return ok();
  }

  // ---------- ผู้สมัคร / คำขอ / ดราม่า ----------
  function fillTray(s) {
    const isOpen = id => s.shops.some(x => x.id === id);
    const pool = shops.filter(x => x.star <= s.star).map(x => x.id), out = [];
    const take = from => { const l = from.filter(i => !out.includes(i)); if (l.length) out.push(pick(s, l)); };
    const n = s.turn === 1 ? 3 : 2 + Math.floor(rnd(s) * 2);
    // ร้านที่ลูกค้าขอ มีโอกาสโผล่มาสมัครก่อน
    const asked = s.requests.map(q => q.shop).filter(i => pool.includes(i) && !isOpen(i));
    if (asked.length && rnd(s) < 0.7) take(asked);
    // ร้าน 1 ดาวล้วนทำคอมโบได้แค่ชุดเดียว จึงให้ร้าน 2 ดาวมาดูทำเลล่วงหน้าเมื่อเรตติ้งถึงเกณฑ์
    if (s.star === 1 && s.rating >= TUNE.earlyOfferRating) take(shops.filter(x => x.star === 2 && x.size === 1 && !isOpen(x.id)).map(x => x.id));
    const fresh = pool.filter(i => !isOpen(i));
    while (out.length < n) take(rnd(s) < 0.8 && fresh.some(i => !out.includes(i)) ? fresh : pool);
    s.tray = out;
  }
  function newRequest(s) {
    const open = regulars.filter(r => S[r.want].star <= s.star && !s.requests.some(q => q.who === r.id));
    if (!open.length) return null;
    const missing = open.filter(r => !s.shops.some(x => x.id === r.want));
    const r = pick(s, missing.length ? missing : open), q = { who: r.id, shop: r.want, until: s.turn + r.turns - 1 };
    s.requests.push(q);
    return q;
  }
  function pickDrama(s, season) {
    const open = events.dramas.filter(d => d.id !== s.lastDrama && (!d.season || d.season === season) && (d.needs !== 'escalator' || Object.values(s.escalators).includes('ok')));
    s.drama = s.lastDrama = pick(s, open).id;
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
    const e = ch.fx;
    if (e.cash) { s.cash += e.cash; s.yearStats.other -= e.cash; }
    if (e.rating) bump(s, e.rating);
    if (e.fever) s.fever = clamp(s.fever + e.fever, 0, 100);
    if (e.traffic) s.temp.push({ amount: e.traffic, turns: 1 });
    if (e.break) breakEscalator(s);
    s.drama = null;
    if (s.rating <= 0) finish(s, false, 'เรตติ้งเหลือ 0 ห้างร้างสนิท');
    return ok({ hint: ch.hint });
  }

  // ---------- ดาว / อันดับ / จบเกม ----------
  function starGoal(s) {
    const g = (label, now, need) => ({ label, now: Math.floor(now), need, done: now >= need });
    if (s.star === 1) return [g('เรตติ้ง', s.rating, 55), g('คอมโบที่ติดอยู่', activeCombos(s).length, 2)];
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
    const rep = { ok: true, turn: s.turn, late: cal.late, traffic: t.total, byUid: {}, gp: 0, rent: 0, bill: 0, notes, fever: s.feverOn, requestsDone: [], left: [], year: null, starUp: 0 };
    // 1) GP
    for (const x of s.shops) {
      const n = gpOf(s, x, t);
      rep.byUid[x.uid] = n; x.last = n; x.earned += n; x.age++; rep.gp += n; y.byShop[x.id] = (y.byShop[x.id] || 0) + n;
    }
    s.cash += rep.gp; y.gp += rep.gp; y.traffic += t.total; y.turns++; s.visitors += t.total;
    // 2) เรตติ้งและ Fever
    if (!s.feverOn) s.fever = clamp(s.fever + feverGain(s), 0, 100);
    for (const c of uniqueCombos(s)) if (c.fx.rating) bump(s, c.fx.rating);
    if (s.event) { const e = EV[s.event].fx; if (e.rating) bump(s, e.rating); if (e.fever) s.fever = clamp(s.fever + e.fever, 0, 100); }
    // 3) ความพอใจร้าน (ประเมินพร้อมกันทุกร้านก่อนมีใครย้ายออก)
    for (const { x, p } of s.shops.map(x => ({ x, p: troubles(s, x) }))) {
      if (p.some(q => q.kind === 'smell')) bump(s, -2);
      x.bad = p.some(q => q.kind !== 'price') || t.byFloor[x.floor] < TUNE.quiet ? x.bad + 1 : 0;
      if (x.bad === 3) notes.push({ type: 'warn', text: `${S[x.id].name} เตือนแล้ว เทิร์นหน้าจะย้ายออก` });
    }
    // 4) ค่าเช่าและบิลปลายเดือน เก็บก่อนร้านย้ายออก
    if (cal.late) {
      for (const x of s.shops) { const n = rentOf(s, x); rep.rent += n; y.byShop[x.id] = (y.byShop[x.id] || 0) + n; }
      rep.bill = billOf(s);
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
        notes.push({ type: 'good', text: `${r.name} สมหวัง +${w.cash.toLocaleString('en-US')} บาท` });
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
    rep.ratingDelta = Math.round((s.rating - rating0) * 10) / 10;
    s.temp = s.temp.map(x => ({ ...x, turns: x.turns - 1 })).filter(x => x.turns > 0);
    s.event = null; s.feverOn = false;
    if (s.rating <= 0) finish(s, false, 'เรตติ้งเหลือ 0 ห้างร้างสนิท');
    else if (s.negTurns >= 4) finish(s, false, 'เงินติดลบครบ 4 เทิร์น ธนาคารยึดห้าง');
    else if (s.turn === MAIN_TURNS && !s.endless) finish(s, s.star >= 3, s.star >= 3 ? 'กู้ห้างสำเร็จครบ 3 ปี' : 'อยู่รอดครบ 3 ปี แต่ยังไม่ถึง 3 ดาว', true);
    else if (s.negTurns > 0) notes.push({ type: 'bad', text: `เงินติดลบ ${s.negTurns}/4 เทิร์น ระวังโดนยึด` });
    // 9) ขึ้นเทิร์นใหม่
    s.turn++;
    if (!calendar(s.turn).late) fillTray(s);
    if (s.turn >= s.nextRequest) { rep.newRequest = newRequest(s); s.nextRequest = s.turn + 4 + Math.floor(rnd(s) * 3); }
    if (!s.ended && !cal.late) pickDrama(s, cal.season);
    return rep;
  }

  return {
    S, C, R, U, EV, D, data, newGame, normalize, exportSave, importSave, builtFloors, slotCount, above, below, shopAt, byUid, fits, hasFix, has, rank,
    floorCombos, activeCombos, troubles, traffic, rentOf, gpOf, billOf, feverGain, mood, crowd, place, preview, moveCost, move, levelCost, levelUp, evict, installFix,
    catalog, buy, eventCost, bookEvent, useFever, chooseDrama, starGoal, goEndless, endTurn, guard, profit,
  };
}
