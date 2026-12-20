import test from 'node:test';
import assert from 'node:assert/strict';
import { E, data } from '../tools/load.mjs';
import { calendar, isXmasDate, MAIN_TURNS } from '../src/engine.js';
import { play } from '../tools/sim.mjs';

const fresh = (patch = {}) => Object.assign(E.newGame({ seed: 7, name: 'ทดสอบ' }), patch);
let uid = 100;
const put = (s, id, floor, slot, level = 1) => { const x = { uid: uid++, id, floor, slot, level, bad: 0, age: 0, earned: 0, last: 0 }; s.shops.push(x); return x; };
const kinds = (s, x) => E.troubles(s, x).map(p => p.kind);
const choose = s => E.chooseDrama(s, E.dramaView(s).choices.findLastIndex(c => !c.poor));
const finite = (v, path = 's') => { if (typeof v === 'number') assert.ok(Number.isFinite(v), path); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) finite(x, `${path}.${k}`); };

test('ข้อมูลครบ: 29 ร้าน 10 คอมโบ 14 ลูกค้า และ id อ้างถึงกันถูก', () => {
  assert.deepEqual([data.shops.length, data.combos.length, data.regulars.length], [29, 10, 14]);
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
test('ค่าดูแลตึกใน Endless: ถูกลงเฉพาะหลังจบ 3 ปี เกมหลักใช้สูตรใหม่', () => {
  const at = (endless, star, floors = []) => { const s = fresh({ star, careStar: star, turn: 80, endless, floors: { GF: { wing: false, fix: {} }, F1: { wing: false, fix: {} }, F2: { wing: false, fix: {} } } }); floors.forEach(f => { s.floors[f] = { wing: false, fix: {} }; }); return [E.builtFloors(s).length, E.upkeepOf(s, 100000)]; };
  for (const [star, mainFlat, endFlat, main, after] of [[3, 1000, 1000, 28000, 28000], [4, 4500, 4500, 43000, 43000], [5, 9000, 5000, 58000, 45000]]) for (const add of [[], ['F3'], ['F3', 'F4'], ['F3', 'F4', 'B1']]) {
    const [n, a] = at(false, star, add), [, b] = at(true, star, add), over = Math.max(0, n - 3);
    assert.equal(a, mainFlat * n + main + 3500 * over); assert.equal(b, endFlat * n + after + 1000 * over);
  }
  // เซฟ Endless เดิมไม่มีฟิลด์ใหม่ โหลดแล้วได้อัตราใหม่ทันที และคาดการณ์ตรงกับที่เก็บจริง
  const s = E.normalize(JSON.parse(JSON.stringify(fresh({ star: 5, careStar: 5, turn: 80, endless: true, monthGp: 5000 })))), plan = E.upkeepOf(s), r = E.endTurn(s);
  assert.ok(Number.isFinite(plan) && plan > 0); assert.equal(r.upkeep, plan); assert.ok(Number.isFinite(s.cash));
});
test('xmasMode: ช่วงวันที่ 20 ธ.ค.–5 ม.ค., บัฟลานชั้น 1 +10% และรองรับเซฟเก่า', () => {
  assert.equal(isXmasDate(new Date(2026, 11, 19)), false);
  assert.equal(isXmasDate(new Date(2026, 11, 20)), true);
  assert.equal(isXmasDate(new Date(2026, 11, 31)), true);
  assert.equal(isXmasDate(new Date(2027, 0, 1)), true);
  assert.equal(isXmasDate(new Date(2027, 0, 5)), true);
  assert.equal(isXmasDate(new Date(2027, 0, 6)), false);
  const a = fresh({ turn: 17, xmasMode: false }), b = fresh({ turn: 17, xmasMode: true });
  a.temp = [{ amount: 70, turns: 1 }]; b.temp = [{ amount: 70, turns: 1 }];
  assert.equal(E.traffic(a).byFloor.F1, 100);
  assert.equal(E.traffic(b).byFloor.F1, 110);
  assert.equal(E.traffic(b).total, 110);
  // เซฟเก่าที่ไม่มี xmasMode โหลดแล้วเป็น false และไม่มี NaN
  const old = E.normalize({ shops: [{ id: 'twenty', floor: 'F1', slot: 0 }] });
  assert.equal(old.xmasMode, false); finite(old);
});
test('คอนเทนต์คริสต์มาส: cocoa_stand, gift_shop, xmasmarket, santa_uncle, ดราม่าใหม่ 2 เรื่อง และเซฟเก่า v0.8.3', () => {
  assert.ok(E.S.cocoa_stand && E.S.gift_shop && E.EV.xmasmarket && E.R.santa_uncle);
  assert.ok(E.D.xmas_blackout && E.D.xmas_raffle_queue);
  // ปลดล็อก 2 ร้านใหม่
  const s = fresh({ star: 2, rating: 55 }); s.shops = [];
  assert.equal(E.unlockProgress(s, 'cocoa_stand').done, false);
  put(s, 'cafe', 'F1', 0); assert.equal(E.unlockProgress(s, 'cocoa_stand').done, true);
  assert.equal(E.unlockProgress(s, 'gift_shop').done, false);
  s.rating = 60; assert.equal(E.unlockProgress(s, 'gift_shop').done, true);
  // งานลาน xmasmarket: ตรงหน้าหนาวคูณ GP x2 ให้ร้านอาหารและ gift_shop
  const m = fresh({ turn: 1, shops: [] }), g = put(m, 'gift_shop', 'F1', 0), t = { byFloor: { F1: 100 } };
  const baseGp = E.gpOf(m, g, t);
  m.event = 'xmasmarket'; assert.equal(E.gpOf(m, g, t), Math.round(baseGp * 2));
  assert.equal(E.eventFx(m).traffic, 50); assert.equal(E.eventFx(m).rating, 2);
  // ลุงสม Rank 5 เพิ่ม GP หน้าหนาว +10% ถาวร (ไม่บวกหน้าร้อน)
  const w = fresh({ turn: 1, shops: [] }), c = put(w, 'cocoa_stand', 'F1', 0);
  const w0 = E.gpOf(w, c, t);
  w.regulars.santa_uncle = 24; // Rank 5
  assert.ok(Math.abs(E.gpOf(w, c, t) / w0 - 1.1) < 0.02);
  w.turn = 7; // summer
  const sum5 = E.gpOf(w, c, t); w.regulars.santa_uncle = 0; assert.equal(sum5, E.gpOf(w, c, t));
  // ดราม่าใหม่ 2 เรื่องมีทางฟรี และเลือกได้ครบทุกชอยส์โดยไม่เกิด NaN
  for (const id of ['xmas_blackout', 'xmas_raffle_queue']) {
    const d = fresh({ turn: 2, star: 2, cash: 50000, drama: id });
    const v = E.dramaView(d);
    assert.equal(v.choices.length, 3); assert.ok(v.choices.some(ch => !ch.cost));
    v.choices.forEach((_, i) => { const cp = structuredClone(d); assert.ok(E.chooseDrama(cp, i).ok); finite(cp); });
  }
  // เซฟเก่า v0.8.3 (ไม่มี santa_uncle ใน regulars และไม่มี cocoa_stand/gift_shop) โหลดได้ครบไม่หาย
  const v083 = { v: 1, name: 'ห้างเก่า v0.8.3', rng: 42, turn: 30, cash: 45000, rating: 78, star: 3, careStar: 3, floors: { F1: { wing: false, fix: {} }, F2: { wing: false, fix: {} }, F3: { wing: false, fix: {} } }, escalators: { F1: 'ok', F2: 'ok' }, shops: [{ uid: 1, id: 'cafe', floor: 'F1', slot: 0, level: 2 }, { uid: 2, id: 'books', floor: 'F1', slot: 1, level: 2 }], regulars: { mint: 12, ek: 6 }, unlockedShops: ['twenty', 'cafe', 'books'] };
  const loaded = E.normalize(v083);
  assert.ok(loaded); finite(loaded);
  assert.equal(loaded.shops.length, 2); assert.equal(loaded.cash, 45000); assert.equal(loaded.regulars.santa_uncle, 0);
  assert.ok(loaded.unlockedShops.includes('cocoa_stand') && loaded.unlockedShops.includes('gift_shop'));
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

// ---------- ปลดล็อกแบรนด์ นายหน้า และเทียบเชิญ ----------
const met = (s, id) => E.unlockProgress(s, id).done;
const only = (patch = {}) => { const s = fresh(patch); s.shops = []; return s; };
const withRule = (unlock, run) => { const old = E.S.clinic.unlock; E.S.clinic.unlock = { minStar: 1, hint: '', now: '', ...unlock }; try { run(); } finally { E.S.clinic.unlock = old; } };

test('ปลดล็อก: เริ่ม 10 ร้าน อีก 19 ร้านมีเงื่อนไขและข้อความเติมค่าครบ', () => {
  const s = fresh();
  assert.equal(s.unlockedShops.length, 10); assert.equal(data.shops.filter(d => d.unlock).length, 19);
  for (const d of data.shops) {
    assert.ok(d.hello, d.id); if (!d.unlock) continue;
    const { done, now } = E.unlockProgress(s, d.id); assert.equal(done, false, d.id);
    assert.equal(d.unlock.minStar, d.star, d.id);
    for (const [, k] of d.unlock.now.matchAll(/\{(\w+)\}/g)) assert.ok(Number.isFinite(now[k]), `${d.id} {${k}}`);
  }
});
test('ปลดล็อก star_only, category_count, shop_level', () => {
  const s = only({ star: 1 }); assert.equal(met(s, 'it'), false); s.star = 2; assert.equal(met(s, 'it'), true);
  put(s, 'cafe', 'F1', 0); assert.equal(met(s, 'bbq'), false); put(s, 'boba', 'F1', 1); assert.equal(met(s, 'bbq'), true);
  const b = put(s, 'books', 'F1', 2); assert.equal(met(s, 'tutor'), false); b.level = 2; assert.equal(met(s, 'tutor'), true);
  s.star = 1; assert.equal(met(s, 'tutor'), false);
});
test('ปลดล็อก rating, traffic, expansion', () => {
  const s = only({ star: 3, rating: 69.9 }); assert.equal(met(s, 'perfume'), false); s.rating = 70; assert.equal(met(s, 'perfume'), true);
  const base = E.traffic(s).total; assert.ok(base > 0);
  const need = E.S.market.unlock.traffic; s.temp = [{ amount: -1e5, turns: 1 }]; assert.equal(met(s, 'market'), false);
  s.temp = [{ amount: need * 20, turns: 1 }]; assert.equal(met(s, 'market'), true);
  assert.equal(met(s, 'foodcourt'), false); s.floors.F1.wing = true; assert.equal(met(s, 'foodcourt'), true);
  s.star = 4; assert.equal(met(s, 'cinema'), false); s.floors.F3 = { wing: false, fix: {} }; assert.equal(met(s, 'cinema'), true); s.floors.F1.wing = false; assert.equal(met(s, 'cinema'), false);
  s.floors.B1 = { wing: false, fix: {} }; assert.equal(met(s, 'foodcourt'), true);
});
test('ปลดล็อก fever_and_shop และ shop_level_or_combo', () => {
  const s = only({ star: 4, feverCount: 2 }); assert.equal(met(s, 'bowling'), false); put(s, 'arcade', 'F2', 0); assert.equal(met(s, 'bowling'), true); s.feverCount = 1; assert.equal(met(s, 'bowling'), false);
  const b = put(s, 'bbq', 'F2', 1, 2); assert.equal(met(s, 'shabu'), false); b.level = 3; assert.equal(met(s, 'shabu'), true);
  s.shops = []; assert.equal(met(s, 'shabu'), false); s.combosFound = ['feast']; assert.equal(met(s, 'shabu'), true); s.star = 3; assert.equal(met(s, 'shabu'), false);
});
test('compound: คลินิกต้องครบทั้งดาว สปา และเรตติ้ง', () => {
  const s = only({ star: 3, rating: 80 }); assert.equal(met(s, 'clinic'), false);
  put(s, 'spa', 'F1', 0); assert.equal(met(s, 'clinic'), true);
  s.rating = 74.9; assert.equal(met(s, 'clinic'), false); s.rating = 75; s.star = 2; assert.equal(met(s, 'clinic'), false);
});
test('compound: ใช้ได้กับเงื่อนไขทุกชนิด ขาดข้อเดียวก็ไม่ผ่าน', () => {
  const full = () => { const s = only({ star: 4, rating: 90, feverCount: 2, combosFound: ['feast'], temp: [{ amount: 9999, turns: 1 }] }); s.floors.F1.wing = true; s.floors.F3 = { wing: false, fix: {} }; put(s, 'arcade', 'F2', 0, 2); put(s, 'cafe', 'F1', 0, 2); return s; };
  const rules = {
    star_only: [{}, null],
    category_count: [{ cat: 'food', count: 1 }, s => { s.shops = s.shops.filter(x => x.id !== 'cafe'); }],
    shop_level: [{ shopIds: ['cafe'], level: 2 }, s => { s.shops[1].level = 1; }],
    shop_present: [{ shopIds: ['cafe'] }, s => { s.shops.pop(); }],
    rating: [{ rating: 80 }, s => { s.rating = 79; }],
    traffic: [{ traffic: 80 }, s => { s.temp = [{ amount: -1e5, turns: 1 }]; }],
    expansion: [{ need: 'f3_and_wing' }, s => { s.floors.F1.wing = false; }],
    fever_and_shop: [{ fever: 2, shopIds: ['arcade'] }, s => { s.feverCount = 1; }],
    shop_level_or_combo: [{ shopIds: ['bbq'], level: 3, comboId: 'feast' }, s => { s.combosFound = []; }],
  };
  const used = data.shops.flatMap(d => (d.unlock ? [d.unlock.type, ...(d.unlock.all || []).map(c => c.type)] : [])).filter(x => x !== 'compound');
  for (const type of used) assert.ok(rules[type], type);
  for (const [type, [p, spoil]] of Object.entries(rules)) withRule({ type: 'compound', all: [{ type: 'star_only' }, { type, ...p }] }, () => {
    const s = full(); assert.equal(met(s, 'clinic'), true, type);
    if (spoil) { spoil(s); assert.equal(met(s, 'clinic'), false, `${type} ขาดแล้วต้องไม่ผ่าน`); }
  });
  withRule({ minStar: 5, type: 'compound', all: [{ type: 'star_only' }] }, () => assert.equal(met(full(), 'clinic'), false));
});
test('ปลดล็อกทันทีหลังอัปเกรด แจ้งครั้งเดียว และไม่ล็อกกลับเมื่อร้านเงื่อนไขหายไป', () => {
  const s = fresh({ star: 2, cash: 1e6 }); E.checkShopUnlocks(s);
  const b = put(s, 'books', 'F1', 1), r = E.levelUp(s, b.uid);
  assert.ok(r.ok); assert.ok(r.unlocked.includes('tutor')); assert.ok(s.newlyUnlockedQueue.includes('tutor'));
  s.shops = []; s.star = 1; assert.deepEqual(E.checkShopUnlocks(s), []); assert.ok(s.unlockedShops.includes('tutor'));
  assert.ok(E.normalize(JSON.parse(JSON.stringify(s))).unlockedShops.includes('tutor'));
});
test('แบรนด์ใหม่ได้ช่องในรายชื่อต้นเดือนถัดไปแน่นอน ที่เหลือรอคิว', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const s = E.newGame({ seed, name: 'คิว' }); s.turn = 2; s.cash = 1e6; s.unlockedShops.push('it', 'toys'); s.newlyUnlockedQueue = ['it', 'toys'];
    E.endTurn(s); assert.equal(s.turn, 3);
    assert.ok(s.tray.includes('it') && s.newInTray.includes('it'), `seed ${seed}`); assert.ok(s.tray.includes('toys') || s.newlyUnlockedQueue.includes('toys'));
    assert.equal(new Set(s.tray).size, s.tray.length); assert.ok(s.tray.every(i => s.unlockedShops.includes(i)));
  }
});
test('รายชื่อและคำขอลูกค้าประจำไม่หลุดร้านที่ยังล็อกตลอดเกม', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const s = E.newGame({ seed, name: 'ล็อก' });
    for (let i = 0; i < 40 && !s.ended; i++) { s.cash = Math.max(s.cash, 50000); while (s.drama) choose(s); E.endTurn(s); for (const id of [...s.tray, ...s.requests.map(q => q.shop)]) assert.ok(s.unlockedShops.includes(id), `${seed}/${s.turn} ${id}`); }
  }
});
test('นายหน้า: ราคาตามดาว กดซ้ำแพงขึ้น 1.5 เท่า ต้นเดือนกลับราคาเดิม เงินไม่พอไม่เปลี่ยนอะไร', () => {
  const s = fresh({ cash: 1e6 }), c = E.scoutCost(s), old = [...s.tray], cash = s.cash;
  assert.equal(c, 1000); assert.ok(E.scout(s).ok); assert.equal(s.cash, cash - c); assert.equal(s.tray.length, 3); assert.ok(s.tray.every(i => !old.includes(i)));
  assert.equal(E.scoutCost(s), 1500); E.scout(s); assert.ok(E.scoutCost(s) > 2000);
  const star = fresh({ star: 3 }); assert.ok(E.scoutCost(star) > c);
  s.turn = 2; E.endTurn(s); assert.equal(s.refreshCountThisMonth, 0);
  const p = fresh({ cash: 999 }), tray = [...p.tray]; assert.equal(E.scout(p).ok, false); assert.deepEqual([p.cash, p.refreshCountThisMonth, p.tray], [999, 0, tray]);
});
test('เทียบเชิญ: ราคาตามขนาดร้าน พัก 4 เทิร์น New Game+ ลด 30%', () => {
  const s = fresh({ star: 1, cash: 1e6, tray: ['boba', 'shoes', 'copy'] }); assert.equal(E.inviteBlock(s, 'cafe'), 'star'); assert.equal(E.inviteBlock(s, 'cinema'), 'locked');
  s.star = 2; s.unlockedShops.push('foodcourt');
  assert.equal(E.inviteCost(s, 'cafe'), Math.round(E.S.cafe.rent * 1.5 / 10) * 10); assert.equal(E.inviteCost(s, 'foodcourt'), E.S.foodcourt.rent * 2);
  const cost = E.inviteCost(s, 'cafe'); assert.equal(E.inviteCost({ ...s, newPlus: true }, 'cafe'), Math.round(E.S.cafe.rent * 1.05 / 10) * 10);
  assert.equal(E.inviteBlock(s, 'boba'), 'tray'); assert.ok(E.invite(s, 'cafe').ok); assert.equal(s.cash, 1e6 - cost); assert.equal(s.tray[0], 'cafe'); assert.equal(s.tray.length, 3); assert.equal(s.inviteCooldown, 4);
  assert.equal(E.inviteBlock(s, 'books'), 'wait'); assert.equal(E.invite(s, 'books').ok, false);
  E.scout(s); assert.equal(s.tray[0], 'cafe');
  for (let i = 0; i < 4; i++) { assert.equal(E.inviteBlock(s, 'bakery') === 'wait' || s.tray.includes('bakery'), true); while (s.drama) choose(s); E.endTurn(s); s.cash = 1e6; }
  assert.equal(s.inviteCooldown, 0); assert.equal(E.invite(s, 'ไม่มีจริง').ok, false); assert.equal(E.invite(s, '__proto__').ok, false);
});
test('เซฟ v0.4 ที่ไม่มีระบบปลดล็อกเล่นต่อได้ ร้านที่เปิดอยู่ถือว่าปลดแล้ว', () => {
  const raw = JSON.parse(JSON.stringify(fresh({ star: 2, turn: 9 }))); raw.shops.push({ uid: 50, id: 'cinema', floor: 'F2', slot: 0, level: 1 });
  for (const k of ['unlockedShops', 'newlyUnlockedQueue', 'newInTray', 'feverCount', 'refreshCountThisMonth', 'inviteCooldown', 'invitedShopId', 'newPlus']) delete raw[k];
  const s = E.normalize(raw); finite(s); assert.ok(['boba', 'cinema', 'it', 'toys'].every(i => s.unlockedShops.includes(i))); assert.deepEqual(s.newlyUnlockedQueue, []); assert.equal(s.newPlus, false);
  s.cash = 1e6; while (s.drama) choose(s); E.endTurn(s); finite(s); assert.ok(Number.isFinite(E.scoutCost(s)) && Number.isFinite(E.inviteCost(s, 'boba')));
});
test('เซฟปลอมในช่องปลดล็อกถูกกรอง ไม่มี NaN หรือข้อความแปลกปลอม', () => {
  const x = '<img src=x onerror=1>';
  for (const bad of [x, null, 7, {}, [x, '__proto__', 'constructor', null, 3, 'cafe', 'cafe']]) {
    const s = E.normalize({ ...JSON.parse(JSON.stringify(fresh())), unlockedShops: bad, newlyUnlockedQueue: bad, newInTray: bad, tray: bad, feverCount: x, refreshCountThisMonth: 1e99, inviteCooldown: 'NaN', invitedShopId: x, newPlus: x });
    finite(s); assert.doesNotMatch(JSON.stringify(s), /<img|__proto__|constructor/); assert.equal(new Set(s.unlockedShops).size, s.unlockedShops.length); assert.ok(s.unlockedShops.length >= 10); assert.equal(s.newPlus, false); assert.equal(s.invitedShopId, null); assert.ok(Number.isFinite(E.scoutCost(s)));
  }
});
test('ใบสรุปปลายเดือนรู้ GP ทั้งเดือน ไม่ใช่แค่ครึ่งหลัง', () => {
  const s = fresh({ turn: 1 }); put(s, 'boba', 'F1', 1);
  const a = E.endTurn(s); assert.equal(a.monthGp, a.gp); if (s.drama) choose(s);
  const b = E.endTurn(s); assert.equal(b.late, true); assert.equal(b.monthGp, a.gp + b.gp); assert.equal(s.monthGp, 0);
});
