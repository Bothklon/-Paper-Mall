import test from 'node:test';
import assert from 'node:assert/strict';
import { E, data } from '../tools/load.mjs';
import { calendar, MAIN_TURNS } from '../src/engine.js';
import { play } from '../tools/sim.mjs';

const fresh = (patch = {}) => Object.assign(E.newGame({ seed: 7, name: 'ทดสอบ' }), patch);
let uid = 100;
const put = (s, id, floor, slot, level = 1) => { const x = { uid: uid++, id, floor, slot, level, bad: 0, age: 0, earned: 0, last: 0 }; s.shops.push(x); return x; };
const kinds = (s, x) => E.troubles(s, x).map(p => p.kind);
const choose = s => E.chooseDrama(s, E.dramaView(s).choices.findLastIndex(c => !c.poor));
const finite = (v, path = 's') => { if (typeof v === 'number') assert.ok(Number.isFinite(v), path); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) finite(x, `${path}.${k}`); };

test('ข้อมูลครบ: 27 ร้าน 10 คอมโบ 13 ลูกค้า และ id อ้างถึงกันถูก', () => {
  assert.deepEqual([data.shops.length, data.combos.length, data.regulars.length], [27, 10, 13]);
  for (const c of data.combos) c.shops.forEach(i => assert.ok(E.S[i], i));
  for (const r of data.regulars) [...r.favs, r.want].forEach(i => assert.ok(E.S[i], i));
  for (const e of data.events.atrium) (e.fx.shops || []).forEach(i => assert.ok(E.S[i], i));
  const size = id => E.C[id].shops.reduce((n, i) => n + E.S[i].size, 0);
  assert.equal(size('family'), 5); assert.equal(size('movie'), 4); assert.equal(size('healthy'), 4); assert.equal(size('party'), 5);
});
test('ปฏิทิน 24 เทิร์น 4 ฤดู', () => {
  assert.deepEqual(calendar(1), { year: 1, month: 1, late: false, season: 'winter', yearEnd: false });
  assert.deepEqual([calendar(7).month, calendar(7).season, calendar(8).late], [4, 'summer', true]);
  assert.deepEqual([calendar(24).yearEnd, calendar(24).season, calendar(25).year], [true, 'winter', 2]);
  const n = {}; for (let t = 1; t <= 24; t++) { const k = calendar(t).season; n[k] = (n[k] || 0) + 1; }
  assert.deepEqual(n, { winter: 6, summer: 6, rain: 6, school: 6 });
});
test('เริ่มเกมตามเอกสาร', () => {
  const s = fresh();
  assert.deepEqual([s.cash, s.rating, s.fever, s.star, s.escalators.F1, s.tray.length], [12000, 45, 0, 1, 'broken', 3]);
  assert.deepEqual([s.shops[0].id, s.shops[0].floor, s.shops[0].slot], ['twenty', 'F1', 0]);
  assert.ok(s.tray.every(i => E.S[i].star === 1));
});
test('คนไหลขึ้นชั้น: ไม่มีบันได -25%, บันไดเลื่อน -10%, ลิฟต์ -5%', () => {
  const s = fresh({ turn: 17 }), f2 = () => E.traffic(s).byFloor.F2;
  s.temp = [{ amount: 970, turns: 1 }];
  assert.equal(f2(), 750); s.escalators.F1 = 'ok'; assert.equal(f2(), 900); s.owned = ['lift']; assert.equal(f2(), 950);
});
test('ฝนลดคนจากประตูแต่ไม่ลดรถไฟฟ้า', () => {
  const s = fresh({ turn: 11, owned: ['train'] }); s.floors.B1 = { wing: false, fix: {} };
  assert.equal(calendar(11).season, 'rain'); assert.equal(E.traffic(s).total, 30 * .8 + 45);
});
test('ร้านแม่เหล็ก +25% ทั้งชั้น', () => {
  const s = fresh({ turn: 17 }); s.temp = [{ amount: 70, turns: 1 }]; put(s, 'arcade', 'F1', 1); assert.equal(E.traffic(s).byFloor.F1, 125);
});
test('GP และค่าเช่าตามสูตร รวมคอมโบแฟชั่นและเลเวล', () => {
  const s = fresh({ turn: 17, shops: [] }); s.temp = [{ amount: 70, turns: 1 }];
  const x = put(s, 'clothes', 'F1', 0); assert.equal(E.gpOf(s, x), 450); // 100 x 30 x 15%
  put(s, 'shoes', 'F1', 1); put(s, 'nails', 'F1', 2); assert.equal(E.gpOf(s, x), 750); // 25%
  x.level = 2; assert.equal(E.gpOf(s, x), 938); assert.equal(E.rentOf(s, x), 2760);
  s.feverOn = true; assert.equal(E.gpOf(s, x), 1875);
});
test('กลิ่น: ข้างๆ และอยู่ใต้ โดน แต่อยู่เหนือไม่โดน', () => {
  for (const [f, i, hit] of [['F1', 1, true], ['F2', 1, false], ['F1', 2, false]]) {
    const s = fresh({ shops: [] }), x = put(s, 'clothes', 'F1', 0); put(s, 'bbq', f === 'F2' ? 'F2' : f, f === 'F2' ? 0 : i);
    assert.equal(kinds(s, x).includes('smell'), hit, `${f}${i}`);
  }
  const s = fresh({ shops: [] }), x = put(s, 'clothes', 'F2', 0), b = put(s, 'bbq', 'F1', 0);
  assert.deepEqual(kinds(s, x), ['smell']); s.cash = 5000; assert.ok(E.installFix(s, b.uid, 'smell').ok); assert.deepEqual(kinds(s, x), []);
});
test('เสียง: ข้างๆ และอยู่เหนือ โดน แต่อยู่ใต้ไม่โดน', () => {
  let s = fresh({ shops: [] }), x = put(s, 'books', 'F1', 0); put(s, 'arcade', 'F2', 0); assert.deepEqual(kinds(s, x), ['sound']);
  s = fresh({ shops: [] }); x = put(s, 'books', 'F2', 0); put(s, 'arcade', 'F1', 0); assert.deepEqual(kinds(s, x), []);
});
test('ร้าน 2 ล็อกกวนร้านข้างทั้งสองฝั่ง และร้านซ้ำติดกัน GP หารสอง', () => {
  const s = fresh({ shops: [], turn: 17 }); s.floors.F1.wing = true;
  const a = put(s, 'clothes', 'F1', 0), c = put(s, 'nails', 'F1', 3); put(s, 'foodcourt', 'F1', 1);
  assert.deepEqual([kinds(s, a), kinds(s, c)], [['smell'], ['smell']]);
  const d = fresh({ shops: [], turn: 17 }), x = put(d, 'boba', 'F1', 0), one = E.gpOf(d, x); put(d, 'boba', 'F1', 1);
  assert.ok(Math.abs(E.gpOf(d, x) - one / 2) <= 1);
});
test('ร้านใหญ่ v0.3: ใช้ 2 ล็อก คอมโบต้องมีปีกข้าง และผลตรงสเปก', () => {
  for (const [id, star, rent, spend] of [['gym', 3, 6000, 52], ['shabu', 4, 7000, 68], ['bowling', 4, 6500, 60]]) { const d = E.S[id]; assert.deepEqual([d.size, d.star, d.rent, d.spend, d.tags.includes('anchor')], [2, star, rent, spend, true]); }
  const h = fresh({ shops: [], turn: 17, rating: 50, star: 3 }); put(h, 'gym', 'F1', 0); const spa = put(h, 'spa', 'F1', 2);
  assert.equal(E.fits(h, 'cafe', 'F1', 3), false); h.floors.F1.wing = true; assert.equal(E.fits(h, 'cafe', 'F1', 3), true);
  const rent = E.rentOf(h, spa); put(h, 'cafe', 'F1', 3); assert.ok(Math.abs(E.rentOf(h, spa) / rent - 1.25) < 0.01);
  assert.deepEqual(E.activeCombos(h).map(a => a.combo.id), ['healthy']); assert.equal(kinds(h, spa).length, 0);
  const p = fresh({ shops: [], turn: 17, star: 4 }); p.floors.F1.wing = true; const bowl = put(p, 'bowling', 'F1', 0); put(p, 'shabu', 'F1', 2);
  const gp = E.gpOf(p, bowl), fever = E.feverGain(p), ar = put(p, 'arcade', 'F1', 4);
  assert.deepEqual(E.activeCombos(p).map(a => a.combo.id), ['party']); assert.ok(Math.abs(E.gpOf(p, bowl) / gp - 1.3) < 0.02, 'GP +30%');
  assert.equal(E.feverGain(p), fever + 1 + 4 + 5); ar.floor = 'F2'; assert.equal(E.activeCombos(p).length, 0);
});
test('คอมโบไม่ซ้อน: ค่าเช่าใช้ตัวคูณสูงสุด เรตติ้งและ Fever คงที่นับครั้งเดียวต่อชื่อ', () => {
  const rows = (s, f, ids) => { let at = 0; s.floors[f] = { wing: true, fix: {} }; for (const id of ids) { put(s, id, f, at); at += E.S[id].size; } };
  const s = fresh({ shops: [], turn: 17, star: 4 }); rows(s, 'F1', ['gym', 'spa', 'cafe', 'clinic', 'perfume']);
  assert.deepEqual(E.activeCombos(s).map(a => a.combo.id).sort(), ['healthy', 'luxury']); assert.equal(E.rentOf(s, s.shops[0]), 7800);
  const gain = floors => { const t = fresh({ shops: [], turn: 17, star: 4, rating: 50 }); floors.forEach(f => rows(t, f, ['gym', 'spa', 'cafe'])); t.shops.forEach(x => { x.bad = 0; }); E.endTurn(t); return t.rating; };
  assert.equal(gain(['F1', 'F2']), gain(['F1'])); assert.ok(gain(['F1']) >= 52);
  const base = fresh({ shops: [], turn: 17, star: 4 }); rows(base, 'F1', ['arcade', 'figures', 'it']); const nerd = E.feverGain(base);
  rows(base, 'F2', ['bowling', 'shabu', 'arcade']); const calm = base.shops.filter(x => x.floor === 'F2' && !kinds(base, x).length).length;
  assert.equal(E.feverGain(base), nerd + (calm + 4) * 1.5 + 5);
});
test('บิลรายเดือนและส่วนลด', () => {
  const s = fresh({ turn: 18 }); assert.equal(E.billOf(s), 2700); s.owned = ['aircon']; assert.equal(E.billOf(s), 2160);
  s.owned = []; s.turn = 6; assert.equal(E.billOf(s), 3240);
});
test('ย้าย สลับ อัปเกรด รื้อ คิดเงินถูก และเงินไม่พอทำไม่ได้', () => {
  const s = fresh({ cash: 20000 }), a = s.shops[0], b = put(s, 'cafe', 'F1', 1);
  assert.ok(E.move(s, a.uid, 'F2', 0).ok); assert.equal(s.cash, 19000);
  assert.ok(E.move(s, a.uid, 'F1', 1).swapped); assert.equal(s.cash, 17500); assert.deepEqual([b.floor, b.slot], ['F2', 0]);
  E.levelUp(s, a.uid); E.levelUp(s, a.uid); assert.equal(s.cash, 8500); assert.equal(E.levelUp(s, a.uid).ok, false);
  E.evict(s, b.uid); assert.equal(s.rating, 43);
  s.cash = 10; assert.equal(E.move(s, a.uid, 'F2', 2).ok, false); assert.equal(s.cash, 10);
});
test('วางร้าน 2 ล็อกเกินขอบหรือทับร้านไม่ได้', () => {
  const s = fresh(); s.tray = ['market'];
  assert.equal(E.place(s, 'market', 'F1', 2).ok, false); assert.equal(E.place(s, 'market', 'F1', 0).ok, false); assert.ok(E.place(s, 'market', 'F1', 1).ok);
});
test('ร้านโดนกวนครบ 4 เทิร์นย้ายออก เรตติ้ง -3', () => {
  const s = fresh({ cash: 1e5 }), x = put(s, 'books', 'F1', 1); put(s, 'arcade', 'F1', 2);
  for (let i = 0; i < 4; i++) { const r = E.endTurn(s); if (i === 2) assert.ok(r.notes.some(n => n.type === 'warn')); if (i === 3) assert.ok(r.left.includes('books')); if (s.drama) E.chooseDrama(s, 0); }
  assert.equal(E.byUid(s, x.uid), null);
});
test('คำขอสำเร็จได้เงิน และเทิร์นเดียวกันคิดครั้งเดียว', () => {
  const s = fresh({ nextRequest: 99 }); s.requests = [{ who: 'ek', shop: 'cafe', until: 4 }]; put(s, 'cafe', 'F1', 1);
  const before = s.cash, r = E.endTurn(s); assert.equal(s.cash - before, r.gp + 2500); assert.deepEqual([s.cleared, s.requests.length], [1, 0]);
});
test('Fever ใช้ได้ปลายเดือนเมื่อเต็มเท่านั้น', () => {
  const s = fresh({ fever: 100 }); assert.equal(E.useFever(s).ok, false); s.turn = 2; assert.ok(E.useFever(s).ok); assert.equal(s.fever, 0); E.endTurn(s); assert.equal(s.feverOn, false);
});
test('แพ้เมื่อเงินติดลบ 4 เทิร์นติด และเมื่อเรตติ้ง 0', () => {
  const s = fresh({ cash: -50000 });
  for (let i = 0; i < 4; i++) { assert.equal(s.ended, null); E.endTurn(s); if (s.drama) E.chooseDrama(s, 1); }
  assert.equal(s.ended.win, false);
  const z = fresh({ rating: 2 }); E.evict(z, 1); assert.ok(z.ended);
});
test('จบ 72 เทิร์น: 3 ดาวชนะ, 2 ดาวไม่ชนะ, แล้วเล่น Endless ได้', () => {
  for (const [star, win] of [[3, true], [2, false]]) {
    const s = fresh({ turn: MAIN_TURNS, star }); E.endTurn(s); assert.equal(s.ended.win, win);
    assert.ok(E.goEndless(s).ok); assert.ok(E.endTurn(s).ok); assert.equal(s.ended, null);
  }
});
test('ขึ้นดาวตามเงื่อนไข และดาวไม่หาย', () => {
  const s = fresh({ rating: 60, nextRequest: 99 }), none = fresh({ rating: 60 }); s.shops = []; E.endTurn(none); assert.equal(none.star, 1);
  ['books', 'cafe', 'bakery'].forEach((i, n) => put(s, i, 'F1', n)); E.endTurn(s); assert.equal(s.star, 2); E.chooseDrama(s, 0);
  s.rating = 10; E.endTurn(s); assert.equal(s.star, 2);
});
test('ดราม่าค้างต้องเลือกก่อนเล่นต่อ', () => {
  const s = fresh(); E.endTurn(s); assert.ok(s.drama); assert.equal(E.endTurn(s).ok, false); assert.equal(E.chooseDrama(s, 9).ok, false); assert.ok(E.chooseDrama(s, 0).ok); assert.ok(E.endTurn(s).ok);
});
test('เซฟ: ส่งออก-นำเข้าตรงกัน และเล่นต่อได้ผลเดิม', () => {
  const { s } = play('smart', 5, 30), t = E.importSave(E.exportSave(s));
  assert.equal(t.name, s.name); assert.equal(t.cash, s.cash); assert.deepEqual(E.traffic(t), E.traffic(s));
  const a = E.endTurn(s), b = E.endTurn(t); assert.equal(a.gp, b.gp); assert.equal(s.cash, t.cash); assert.deepEqual(s.tray, t.tray);
  const code = E.exportSave(s); assert.equal(E.importSave(code.slice(0, -3)), null); assert.equal(E.importSave('มั่ว'), null);
});
test('เซฟเก่าหรือเพี้ยนไม่ทำให้เกิด NaN', () => {
  const bad = [{ shops: [] }, { shops: [{ id: 'boba', floor: 'F1', slot: 0 }], cash: 'x', rating: null, turn: -4, fever: NaN }, { shops: [null, { id: 'ไม่มี' }, { id: 'market', floor: 'F1', slot: 2 }, { id: 'boba', floor: 'F9', slot: 0 }], floors: [], escalators: 5, regulars: null, yearStats: 'a', temp: [{}], requests: [{ who: 'x' }], drama: 'x', event: 'y', ended: null }];
  for (const raw of bad) { const s = E.normalize(raw); finite(s); E.endTurn(s); finite(s); }
  for (const raw of [null, 5, [], {}, 'x']) assert.equal(E.normalize(raw), null);
});
test('บอตเล่นครบทุกแบบ ไม่มีค่าเพี้ยน ปล่อยเฉยแพ้ และเล่นเก่งมีทางชนะ', () => {
  let wins = 0;
  for (let i = 0; i < 25; i++) { for (const b of ['idle', 'casual', 'smart']) { const { s } = play(b, i * 31 + 3); finite(s); if (b === 'idle') assert.equal(s.ended.win, false); if (b === 'smart' && s.ended.win) wins++; } }
  assert.ok(wins >= 12, `ชนะ ${wins}/25`);
});
test('รหัสเซฟแปลกปลอม: ชื่อแบบ constructor และตัวเลขยักษ์ไม่ผ่าน ไม่มี NaN และเกมไม่ค้าง', () => {
  for (const odd of ['constructor', '__proto__', 'toString', 'hasOwnProperty', ['boba']]) {
    const shop = (id, floor) => ({ id, floor, slot: 0, level: 1 });
    const raw = { shops: [shop(odd, 'F1'), shop('boba', odd), shop('cafe', 'F1')], cash: 1e308, totalScore: 1e308, monthGp: 1e308, tray: [odd], owned: [odd], combosFound: [odd], perksDone: [odd], event: odd, drama: odd, lastDrama: odd, temp: [{ amount: 1e308, turns: 9 }], requests: [{ who: odd, shop: 'boba', until: 9 }, { who: 'ek', shop: odd, until: 9 }], yearStats: { gp: 1e308, byShop: JSON.parse('{"constructor":5,"__proto__":5}') } };
    const s = E.importSave(E.exportSave(raw));
    assert.deepEqual(s.shops.map(x => x.id), ['cafe']); assert.deepEqual([s.tray, s.owned, s.combosFound, s.perksDone, s.requests, s.event, s.drama], [[], [], [], [], [], null, null]);
    for (let i = 0; i < 30; i++) { finite(s); assert.ok(E.endTurn(s).ok); if (s.drama) E.chooseDrama(s, 0); }
    finite(s);
  }
});
test('ป้ายใบ้คอมโบ: ที่ว่างพอ ครบชุด ต้องเปลี่ยนร้าน และไม่ใบ้เมื่อเป็นไปไม่ได้', () => {
  const s = fresh({ shops: [] }), tip = id => { const h = E.comboHints(s, id)[0]; return h && [h.floor, h.combo.id, h.left, h.swap]; };
  assert.equal(tip('cafe'), undefined); put(s, 'books', 'F1', 0); assert.deepEqual(tip('cafe'), ['F1', 'chill', 1, false]);
  put(s, 'bakery', 'F1', 1); assert.deepEqual(tip('cafe'), ['F1', 'chill', 0, false]); assert.equal(tip('boba'), undefined);
  put(s, 'twenty', 'F1', 2); assert.deepEqual(tip('cafe'), ['F1', 'chill', 0, true]);
  s.shops.pop(); put(s, 'cafe', 'F1', 2); put(s, 'cafe', 'F2', 0); s.shops = s.shops.filter(x => x.floor === 'F1'); assert.equal(tip('fastfood'), undefined);
  const m = fresh({ shops: [] }); put(m, 'toys', 'F1', 0); assert.equal(E.comboHints(m, 'market').length, 0); m.floors.F1.wing = true; assert.equal(E.comboHints(m, 'market')[0].combo.id, 'family');
});
test('ค่าดูแลตึก: เริ่มที่ 3 ดาว แพงขึ้นตามดาวและชั้น และคาดการณ์ตรงกับที่เก็บจริง', () => {
  const at = (star, floors = []) => { const s = fresh({ star, careStar: Math.max(2, star), turn: 18 }); floors.forEach(f => { s.floors[f] = { wing: false, fix: {} }; }); return E.upkeepOf(s, 100000); };
  assert.deepEqual([at(1), at(2)], [0, 0]); assert.ok(at(3) > 0 && at(4) > at(3) && at(5) > at(4)); assert.ok(at(3, ['F3', 'F4']) > at(3, ['F3']) + 1000);
  const s = fresh({ star: 3, careStar: 3, turn: 18, monthGp: 5000 }), plan = E.upkeepOf(s), r = E.endTurn(s); assert.equal(r.upkeep, plan); assert.equal(s.monthGp, 0); assert.equal(r.bill, 2700 + plan);
  const j = fresh({ star: 5, turn: 18 }), steps = []; for (let i = 0; i < 7; i++) { if (j.drama) choose(j); const q = E.endTurn(j); if (q.late) steps.push([q.upkeep > 0, j.careStar]); } assert.deepEqual(steps, [[false, 3], [true, 4], [true, 5], [true, 5]]); // ขึ้นเดือนละขั้น
  assert.equal(E.normalize({ shops: [], star: 5 }).careStar, 2);
});
test('กิจกรรม: ดันหมวดร้านต่างกัน และจัดถูกฤดูแรงกว่า', () => {
  const lift = (event, id, turn) => { const s = fresh({ shops: [], turn }), x = put(s, id, 'F1', 0), t = { byFloor: { F1: 100 } }, a = E.gpOf(s, x, t); s.event = event; return +(E.gpOf(s, x, t) / a).toFixed(1); };
  assert.deepEqual([lift('foodfair', 'cafe', 17), lift('foodfair', 'cafe', 1), lift('foodfair', 'books', 1)], [1.6, 2.2, 1]);
  assert.deepEqual([lift('bookfair', 'books', 1), lift('bookfair', 'books', 17)], [1.8, 2.6]); assert.deepEqual([lift('petfair', 'toys', 1), lift('petfair', 'toys', 11), lift('petfair', 'cafe', 11)], [1.4, 1.8, 1]);
});
test('ชุดอีเวนต์: ครบ 12 เรื่อง ตัดเรื่องซ้ำ ทุกเรื่องมีทางฟรีหรือได้เงิน และเติมชื่อครบไม่มีวงเล็บหลุด', () => {
  const pack = ['acdown', 'roofleak', 'powerdip', 'filmcrew', 'viral', 'rainrush', 'rentcut', 'neighborwar', 'exposed', 'payday', 'festival', 'megamall'];
  pack.forEach(id => assert.ok(E.D[id], id)); ['hotair', 'leak', 'blackout'].forEach(id => assert.ok(!E.D[id], id)); assert.ok(E.D.rival);
  for (const id of pack) {
    const s = fresh({ turn: 8 }); put(s, 'bbq', 'F1', 1); put(s, 'clothes', 'F1', 2); s.drama = id;
    if (id === 'festival') s.turn = 6;
    const v = E.dramaView(s); assert.doesNotMatch(JSON.stringify(v), /[{][a-zA-Z]+[}]|undefined|NaN/, id); assert.ok(v.choices.some(c => !c.cost), id);
    v.choices.forEach((c, i) => { const g = structuredClone(s); g.cash = 1e6; const r = E.chooseDrama(g, i); assert.ok(r.ok && r.result && r.hint, id); finite(g); assert.ok(E.endTurn(g).ok); finite(g); });
  }
  const war = fresh(); put(war, 'bbq', 'F1', 1); const b = put(war, 'clothes', 'F1', 2); war.drama = 'neighborwar'; const w = E.dramaView(war);
  assert.ok(w.text.includes(E.S.bbq.name) && w.text.includes(E.S[b.id].name) && w.choices[0].label === 'ติดเครื่องฟอกให้');
});
test('ราคาอีเวนต์คูณตามดาว เงินไม่พอจ่ายไม่ได้แต่ทางฟรีเลือกได้', () => {
  const cost = star => E.dramaView(fresh({ star, turn: 8, drama: 'acdown' })).choices[0].cost;
  assert.deepEqual([1, 2, 3, 4, 5].map(cost), [2000, 3000, 5000, 8000, 12000]);
  const s = fresh({ star: 4, turn: 8, drama: 'acdown', cash: 7999 }); assert.equal(E.chooseDrama(s, 0).ok, false); assert.deepEqual([s.cash, s.drama], [7999, 'acdown']);
  s.cash = 8000; assert.ok(E.chooseDrama(s, 0).ok); assert.deepEqual([s.cash, s.drama, s.yearStats.other], [0, null, 8000]);
  const debt = fresh({ turn: 8, drama: 'acdown', cash: -500 }); assert.deepEqual(E.dramaView(debt).choices.map(c => c.poor), [true, true, false]); assert.ok(E.chooseDrama(debt, 2).ok); // ติดลบอยู่ต้องไม่ติดหน้าจอ
  const f = fresh({ star: 3, turn: 2, drama: 'filmcrew', cash: 0 }); E.chooseDrama(f, 0); assert.equal(f.cash, 10000);
});
test('เงื่อนไขเกิดตามฤดู ดาว ปี ร้านกวนกัน และเทศกาลล่วงหน้า 1 เทิร์น', () => {
  const can = s => E.dramaPool(s).map(d => d.id);
  const one = can(fresh({ turn: 2 })); ['powerdip', 'filmcrew', 'exposed', 'megamall', 'acdown', 'roofleak', 'rainrush', 'neighborwar', 'stuck', 'festival'].forEach(id => assert.ok(!one.includes(id), id)); ['viral', 'payday', 'rentcut'].forEach(id => assert.ok(one.includes(id), id));
  assert.ok(can(fresh({ turn: 8 })).includes('acdown')); ['roofleak', 'rainrush'].forEach(id => assert.ok(can(fresh({ turn: 12 })).includes(id)));
  assert.ok(!can(fresh({ turn: 20, star: 3 })).includes('megamall')); assert.ok(!can(fresh({ turn: 28, star: 2 })).includes('megamall')); assert.ok(can(fresh({ turn: 28, star: 3 })).includes('megamall'));
  const c = fresh({ turn: 2 }); put(c, 'bbq', 'F1', 1); put(c, 'clothes', 'F1', 2); assert.ok(can(c).includes('neighborwar'));
  assert.deepEqual(Array.from({ length: 72 }, (_, i) => i + 1).filter(turn => can(fresh({ turn })).includes('festival')), [6, 24, 30, 48, 54]);
  for (const turn of [5, 23]) { const s = fresh({ turn }); E.endTurn(s); assert.equal(s.drama, 'festival'); }
});
test('เหตุซวยไม่มาสองเดือนติดกัน และเรื่องเดิมเว้นอย่างน้อย 8 เทิร์น', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const s = E.newGame({ seed }), seen = []; s.star = 1 + seed % 5; s.endless = true;
    for (let i = 0; i < 90; i++) { s.cash = 1e6; s.rating = 90; s.ended = null; if (!s.shops.length) put(s, 'twenty', 'F1', 0); E.endTurn(s); if (s.drama) { seen.push([s.turn, s.drama]); E.chooseDrama(s, 0); } }
    assert.ok(seen.length > 35);
    seen.forEach(([t, id], i) => { const p = seen[i - 1]; if (p && t - p[0] <= 2) assert.ok(!(E.D[id].bad && E.D[p[1]].bad), `${p[1]} แล้ว ${id}`); const q = seen.slice(0, i).findLast(x => x[1] === id); if (q) assert.ok(t - q[0] >= 8, id); });
  }
});
test('ผลชั่วคราว: ตรงชั้น ตรงร้าน ตรงเทิร์น แล้วหมดเอง', () => {
  const s = fresh({ turn: 8, drama: 'acdown' }), up = put(s, 'boba', 'F2', 0); s.scene = { floor: 'F2' }; const a = E.traffic(s).byFloor; E.chooseDrama(s, 1); const b = E.traffic(s).byFloor;
  assert.equal(b.F1, a.F1); assert.ok(Math.abs(b.F2 - a.F2 * .7) <= 1); E.endTurn(s); assert.deepEqual(s.mods, []);
  const r = fresh({ turn: 2, drama: 'rentcut' }), x = put(r, 'boba', 'F1', 1), t = { byFloor: { F1: 100 } }; r.scene = { floor: 'F1', uid: x.uid }; const rent = E.rentOf(r, x), gp = E.gpOf(r, x, t); E.chooseDrama(r, 0);
  assert.equal(E.rentOf(r, x), rent / 2); assert.equal(E.gpOf(r, x, t), gp); E.endTurn(r); assert.equal(E.rentOf(r, x), rent); assert.ok(Math.abs(E.gpOf(r, x, t) / gp - 1.2) < .01);
  const f = fresh({ turn: 2, star: 2, drama: 'filmcrew' }); E.chooseDrama(f, 0); E.endTurn(f); if (f.drama) choose(f); assert.equal(E.bookEvent(f, 'foodfair').ok, false); assert.ok(E.traffic(f).total > E.traffic({ ...f, mods: [] }).total);
  const l = fresh({ turn: 12, drama: 'roofleak' }); E.chooseDrama(l, 0); for (const [turn, yes] of [[14, false], [16, false], [36, true]]) assert.equal(E.dramaPool({ ...l, turn, dramaLog: {}, lastDrama: null }).some(d => d.id === 'roofleak'), yes);
  const m = fresh({ turn: 28, star: 3, drama: 'megamall' }); assert.equal(E.dramaView(m).choices[1].mods[0].mul, .75); m.floors.F1.wing = true; put(m, 'market', 'F1', 1); put(m, 'market', 'F1', 3); assert.equal(E.dramaView(m).choices[1].mods[0].mul, .9);
  void up;
});
test('เซฟกลางเรื่องวุ่น: ผลเท่าเดิม และข้อมูลฉากปลอมไม่พัง', () => {
  const s = fresh({ turn: 2, drama: 'viral' }); s.shops = []; put(s, 'boba', 'F1', 0); const x = put(s, 'cafe', 'F1', 1); s.scene = { floor: 'F1', uid: x.uid };
  const g = E.importSave(E.exportSave(s)); assert.equal(E.dramaView(g).title, E.dramaView(s).title); E.chooseDrama(s, 0); E.chooseDrama(g, 0);
  const h = E.importSave(E.exportSave(s)); for (const k of [g, h]) assert.deepEqual(k.shops.map(q => E.gpOf(k, q)), s.shops.map(q => E.gpOf(s, q)));
  for (const odd of ['constructor', '__proto__', 1e308, null, {}]) {
    const n = E.normalize({ ...s, drama: 'viral', scene: { floor: odd, uid: odd }, mods: [odd, { kind: 'gp', from: 1, to: 1e308, mul: 1e308, add: -1e308, floor: odd }, { kind: odd, from: 1, to: 3 }], dramaLog: { viral: odd, x: 1 }, calm: odd, eventLog: { concert: odd }, plazaOff: odd });
    assert.ok(n); finite(n); assert.ok(E.dramaView(n)); choose(n); finite(n); assert.ok(E.endTurn(n).ok); finite(n);
  }
  assert.equal(E.normalize({ ...s, drama: 'leak', lastDrama: 'hotair' }).drama, null);
  assert.equal(E.normalize({ ...s, shops: [], drama: 'viral' }).drama, null);
});
test('กิจกรรมเดิมจองเดือนติดกันไม่ได้ งานอื่นจองได้ แล้วจองซ้ำได้เดือนถัดไป', () => {
  const s = fresh({ cash: 1e5 }), next = () => { for (let i = 0; i < 2; i++) { E.endTurn(s); if (s.drama) { s.drama = s.scene = null; } } };
  assert.equal(E.eventCost(s, 'concert'), 6000); assert.ok(E.bookEvent(s, 'concert').ok); next(); assert.equal(E.bookEvent(s, 'concert').ok, false); assert.ok(E.bookEvent(E.importSave(E.exportSave(s)), 'foodfair').ok); assert.equal(E.bookEvent(E.importSave(E.exportSave(s)), 'concert').ok, false); next(); assert.ok(E.bookEvent(s, 'concert').ok);
});
test('ห้าง 1 ดาว: รายชื่อผู้สมัครมีร้านช่วยต่อคอมโบบ่อยกว่าเดิม และลูกค้าใหม่ 3 รายขอร้านใหญ่ได้รางวัล', () => {
  let help = 0; const n = 300;
  for (let seed = 1; seed <= n; seed++) { const s = E.newGame({ seed }); s.shops = []; put(s, 'books', 'F1', 0); s.turn = 2; E.endTurn(s); help += s.tray.some(id => E.comboHints(s, id).length) ? 1 : 0; }
  assert.ok(help / n >= .6, String(help / n));
  for (const [who, shop, cash] of [['healthy', 'gym', 6000], ['officegang', 'shabu', 8000], ['weekend', 'bowling', 7500]]) {
    const s = fresh({ star: 4 }); s.floors.F1.wing = true; put(s, shop, 'F1', 1); s.requests = [{ who, shop, until: 9 }]; const r = E.endTurn(s);
    assert.deepEqual(r.requestsDone, [who]); assert.ok(r.notes.some(q => q.text.includes(E.R[who].thanks))); assert.equal(s.cash, 12000 + r.gp + cash); assert.equal(s.regulars[who], 4);
  }
});
