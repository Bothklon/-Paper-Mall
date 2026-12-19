import test from 'node:test';
import assert from 'node:assert/strict';
import { E, data } from '../tools/load.mjs';
import { calendar, MAIN_TURNS } from '../src/engine.js';
import { play } from '../tools/sim.mjs';

const fresh = (patch = {}) => Object.assign(E.newGame({ seed: 7, name: 'ทดสอบ' }), patch);
let uid = 100;
const put = (s, id, floor, slot, level = 1) => { const x = { uid: uid++, id, floor, slot, level, bad: 0, age: 0, earned: 0, last: 0 }; s.shops.push(x); return x; };
const kinds = (s, x) => E.troubles(s, x).map(p => p.kind);
const finite = (v, path = 's') => { if (typeof v === 'number') assert.ok(Number.isFinite(v), path); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) finite(x, `${path}.${k}`); };

test('ข้อมูลครบ: 27 ร้าน 10 คอมโบ 10 ลูกค้า และ id อ้างถึงกันถูก', () => {
  assert.deepEqual([data.shops.length, data.combos.length, data.regulars.length], [27, 10, 10]);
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
  const s = fresh({ rating: 60, nextRequest: 99 }); s.shops = [];
  ['books', 'cafe', 'bakery'].forEach((i, n) => put(s, i, 'F1', n)); E.endTurn(s); assert.equal(s.star, 1); E.chooseDrama(s, 0);
  ['tutor', 'stationery', 'copy'].forEach((i, n) => put(s, i, 'F2', n)); E.endTurn(s); assert.equal(s.star, 2);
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
