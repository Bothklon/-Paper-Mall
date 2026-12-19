import test from 'node:test';
import assert from 'node:assert/strict';
import { createJudge, gapFor } from '../src/pace.js';

const feed = (j, ms, n) => { let hit = false; for (let i = 0; i < n; i++) hit = j.add(ms) || hit; return hit; };
test('เครื่องไหวหรือสะดุดเป็นครั้งคราวไม่ถูกนับว่าช้า', () => {
  const j = createJudge();
  assert.equal(feed(j, 16.7, 300), false);
  for (let i = 0; i < 300; i++) assert.equal(j.add(i % 10 ? 16.7 : 250), false);
  assert.equal(feed(j, 40, 30), false); assert.equal(feed(j, 16.7, 30), false); assert.equal(feed(j, 40, 30), false);
});
test('ช้าต่อเนื่องสองช่วงจึงลดจังหวะ และล้างค่าได้', () => {
  const j = createJudge();
  feed(j, 40, 59); j.reset(); assert.equal(feed(j, 40, 59), false); assert.equal(j.add(40), true);
});
test('ระยะห่างของจังหวะอยู่ในกรอบ', () => { assert.deepEqual([0, 10, 50, 900].map(gapFor), [83, 83, 125, 200]); });
