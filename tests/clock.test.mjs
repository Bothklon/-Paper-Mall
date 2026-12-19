import test from 'node:test';
import assert from 'node:assert/strict';
import { createClock, SECONDS, SPEED_KEY } from '../src/clock.js';

const box = (v = {}) => ({ v, get: k => v[k] ?? null, set: (k, x) => { v[k] = x; } });
const run = (c, seconds, blocked = false, hold = false) => { let n = 0; for (let i = 0; i < Math.round(seconds * 10); i++) n += c.tick(.1, blocked, hold); return n; };

test('กดวน พัก → 1x → 2x → พัก', () => {
  const c = createClock();
  assert.equal(c.manualPaused, true);
  assert.deepEqual([c.press(), c.press(), c.press()], [1, 2, 0]);
});

test('1x ใช้ 7 วินาที 2x ใช้ 3.5 วินาทีต่อเทิร์น และเกจเริ่มใหม่', () => {
  assert.deepEqual(SECONDS, { 1: 7, 2: 3.5 });
  const a = createClock(); a.press();
  assert.equal(run(a, 6.9), 0); assert.equal(run(a, .1), 1); assert.equal(a.progress, 0); assert.equal(run(a, 21), 3);
  const b = createClock(); b.press(); b.press();
  assert.equal(run(b, 3.4), 0); assert.equal(run(b, .1), 1);
});

test('ระบบพักชั่วคราว: เกจค้าง ไม่ล้างความเร็ว แล้วเดินต่อจากจุดเดิม', () => {
  const c = createClock(); c.press(); c.press(); run(c, 1.4);
  const at = c.progress;
  assert.equal(run(c, 60, true), 0);
  assert.equal(c.progress, at); assert.equal(c.autoPaused, true); assert.equal(c.manualPaused, false); assert.equal(c.speed, 2);
  c.tick(.1); assert.equal(c.autoPaused, false); assert.ok(c.progress > at);
});

test('ผู้เล่นกดพักเอง: ปิดป๊อปอัปแล้วยังพักอยู่ เกจไม่หาย', () => {
  const c = createClock(); c.press(); run(c, 2); c.press(); c.press();
  const at = c.progress; run(c, 3, true); run(c, 30);
  assert.equal(c.manualPaused, true); assert.equal(c.autoPaused, false); assert.equal(c.progress, at); assert.ok(at > 0);
});

test('เกมใหม่: พักก่อน วางร้านแรกแล้วเดิน 1x ครั้งเดียว', () => {
  const c = createClock(box({ [SPEED_KEY]: '2' })); c.reset(true);
  assert.equal(run(c, 20), 0); assert.equal(c.shopPlaced(), true); assert.equal(c.speed, 1);
  run(c, 3); assert.equal(c.favorite, 2, 'เริ่มเองไม่ทับความเร็วที่ชอบ');
  c.press(); c.press(); assert.equal(c.speed, 0); assert.equal(c.shopPlaced(), false); assert.equal(c.speed, 0);
});

test('กดเวลาเองก่อนวางร้านแรก: ระบบไม่เปลี่ยนให้อีก', () => {
  const c = createClock(); c.reset(true); c.press(); c.press(); c.press();
  assert.equal(c.shopPlaced(), false); assert.equal(c.manualPaused, true);
});

test('โหลดเซฟ: พัก เกจ 0 และวางร้านแล้วไม่เดินเอง', () => {
  const c = createClock(); c.press(); run(c, 2); c.reset();
  assert.deepEqual([c.speed, c.progress, c.shopPlaced()], [0, 0, false]);
});

test('จำความเร็วที่ชอบ กดผ่านเฉยๆ ไม่นับ และยังกดวนได้ครบ 3 ระดับ', () => {
  const b = box(), c = createClock(b); c.press(); run(c, 2); c.press(); run(c, .3); c.press();
  assert.equal(c.press(), 1, 'แค่กดผ่าน 2x ไปหาพัก');
  c.press(); run(c, 2); assert.equal(b.v[SPEED_KEY], '2');
  const d = createClock(b);
  assert.deepEqual([d.press(), d.press(), d.press()], [2, 1, 0]);
});

test('ค่าที่จำไว้เสีย หรือเครื่องหน่วง เวลาไม่พังและไม่กระโดด', () => {
  for (const bad of ['NaN', '0', '9', '{', '']) assert.equal(createClock(box({ [SPEED_KEY]: bad })).favorite, 1);
  const c = createClock(); c.press();
  assert.equal(c.tick(3600), false); assert.ok(c.progress < .05);
  c.tick(NaN); c.tick(-5); assert.ok(c.progress > 0 && c.progress < .05);
});

test('เกจเต็มตอนนิ้วยังกดอยู่: รอปล่อยก่อนแล้วจบเทิร์นครั้งเดียว', () => {
  const c = createClock(); c.press();
  assert.equal(run(c, 9, false, true), 0); assert.equal(c.progress, 1);
  assert.equal(c.tick(.1), true); assert.equal(c.progress, 0); assert.equal(c.tick(.1), false);
});
