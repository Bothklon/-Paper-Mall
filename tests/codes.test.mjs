import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine } from '../src/engine.js';
import { world } from '../src/art.js';
import { E as real, data } from '../tools/load.mjs';

// ใช้โค้ดทดสอบแยกต่างหาก ชื่อโค้ดจริงจะได้ไม่หลุดใน repo
const H = real.codeHash, E = createEngine({ ...data, codes: { pageUrl: '', list: [
  { hash: H('CASH'), scope: 'perRun', reward: { cash: 5000 }, text: 'เงิน' }, { hash: H('TICKET'), scope: 'perRun', reward: { inviteTicket: 1 }, text: 'ตั๋ว' },
  { hash: H('FEVER'), scope: 'perRun', reward: { fever: 100 }, text: 'Fever' }, { hash: H('SIGN'), scope: 'permanent', reward: { perk: 'fanSign' }, text: 'ป้าย' }] } });
const game = () => E.newGame({ seed: 7 }), device = () => ({ codes: [], perks: [] });

test('ไฟล์โค้ดจริง: hash ไม่ซ้ำ ประเภทและรางวัลถูก มีข้อความครบ', () => {
  const { list, pageUrl } = data.codes;
  assert.ok(pageUrl === '' || pageUrl.startsWith('https://'));
  assert.equal(new Set(list.map(c => c.hash)).size, list.length); assert.deepEqual(real.codeList(list.map(c => c.hash)), list.map(c => c.hash));
  for (const c of list) {
    assert.ok(['perRun', 'permanent'].includes(c.scope) && c.text); assert.ok(Object.keys(c.reward).length);
    for (const [k, v] of Object.entries(c.reward)) assert.ok(k === 'perk' ? v === 'fanSign' && c.scope === 'permanent' : ['cash', 'inviteTicket', 'fever'].includes(k) && v > 0 && c.scope === 'perRun', k);
  }
});
test('hash ตรงกับ FNV-1a 32 บิต และไม่สนตัวเล็กใหญ่หรือช่องว่างหัวท้าย', () => {
  assert.equal(H('A'), 0xc40bf6cc.toString(36)); assert.equal(H('FOOBAR'), H('  fooBar\n')); assert.notEqual(H('FOO BAR'), H('FOOBAR'));
});
test('โค้ดถูก: ได้ของครั้งเดียว กรอกซ้ำไม่ได้', () => {
  const s = game(), d = device(), cash = s.cash;
  assert.equal(E.redeem(s, ' cash ', d).text, 'เงิน'); assert.equal(s.cash, cash + 5000);
  const again = E.redeem(s, 'CASH', d); assert.equal(again.ok, false); assert.match(again.why, /ไปแล้ว/); assert.equal(s.cash, cash + 5000);
  assert.ok(E.redeem(s, 'fever', d).ok); assert.equal(s.fever, 100); assert.deepEqual(d, device());
});
test('โค้ดผิดหรือว่าง: ไม่มีอะไรเปลี่ยน', () => {
  const s = game(), d = device(), before = JSON.stringify(s);
  assert.match(E.redeem(s, 'NOPE', d).why, /ไม่ถูกต้อง/); assert.equal(E.redeem(s, '   ', d).ok, false); assert.equal(JSON.stringify(s), before); assert.deepEqual(d, device());
});
test('เริ่มรอบใหม่: รีเซ็ตเฉพาะ perRun ของถาวรยังอยู่และใช้ซ้ำไม่ได้', () => {
  const d = device(); let s = game(); assert.ok(E.redeem(s, 'CASH', d).ok); assert.ok(E.redeem(s, 'SIGN', d).ok); assert.deepEqual(s.redeemedCodes, [H('CASH')]);
  s = game(); assert.deepEqual(s.redeemedCodes, []); assert.ok(E.redeem(s, 'CASH', d).ok); assert.equal(E.redeem(s, 'SIGN', d).ok, false); assert.deepEqual(d, { codes: [H('SIGN')], perks: ['fanSign'] });
});
test('เกมจบแล้ว: โค้ดต่อรอบไม่ถูกกินฟรี แต่โค้ดถาวรยังใช้ได้', () => {
  const s = game(), d = device(); s.ended = { win: false, reason: '', title: '', score: 0, canEndless: false };
  assert.equal(E.redeem(s, 'CASH', d).ok, false); assert.deepEqual(s.redeemedCodes, []); assert.ok(E.redeem(s, 'SIGN', d).ok);
});
test('ตั๋วเชิญฟรี: ไม่เสียเงิน ข้ามคูลดาวน์ ไม่เริ่มคูลดาวน์ ใช้ได้ครั้งเดียว และยังต้อง 2 ดาว', () => {
  const s = game(), d = device(); E.redeem(s, 'TICKET', d); s.tray = []; s.cash = 0;
  assert.equal(E.invite(s, 'cafe').ok, false); assert.equal(s.inviteTickets, 1);
  s.star = 2; s.inviteCooldown = 3; const [a, b] = s.unlockedShops;
  assert.ok(E.invite(s, a).ok); assert.deepEqual([s.cash, s.inviteCooldown, s.inviteTickets, s.invitedShopId], [0, 3, 0, a]); assert.equal(E.inviteBlock(s, b), 'wait');
});
test('เซฟเก่าและเซฟเพี้ยน: ไม่มีช่องโค้ดก็เล่นได้ ไม่มี NaN', () => {
  const old = game(); delete old.redeemedCodes; delete old.inviteTickets; const n = E.normalize(old); assert.deepEqual([n.redeemedCodes, n.inviteTickets], [[], 0]);
  const bad = E.normalize({ ...game(), redeemedCodes: [H('CASH'), H('CASH'), '<img>', 5, null], inviteTickets: 'x' }); assert.deepEqual([bad.redeemedCodes, bad.inviteTickets], [[H('CASH')], 0]);
  const s = game(); E.redeem(s, 'CASH', device()); assert.equal(E.redeem(E.importSave(E.exportSave(s)), 'CASH', device()).ok, false);
});
test('ป้ายแฟนเพจขึ้นเฉพาะเครื่องที่ปลดล็อก', () => { assert.ok(!world(E, game()).svg.includes('fansign')); assert.ok(world(E, game(), ['fanSign']).svg.includes('fansign')); });
