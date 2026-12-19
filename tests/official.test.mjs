import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isOfficialHost, unofficialNotice, OFFICIAL_URL, CREDIT } from '../src/official.js';
import { world, bust, OWNERS } from '../src/art.js';
import { E } from '../tools/load.mjs';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
test('โดเมนที่อนุญาต: เว็บทางการ เครื่องตัวเอง และ file://', () => {
  for (const h of ['bothklon.github.io', 'BOTHKLON.github.io', 'localhost', '127.0.0.1', '']) { assert.equal(isOfficialHost(h), true, h); assert.equal(unofficialNotice(h), null); }
  assert.equal(isOfficialHost(new URL(OFFICIAL_URL).hostname), true);
});
test('โดเมนอื่นไม่อนุญาต รวมชื่อที่ตั้งใจทำให้คล้าย', () => {
  for (const h of ['example.com', 'someone.github.io', 'github.io', 'bothklon.github.io.evil.com', 'evil-bothklon.github.io', 'x.bothklon.github.io', 'bothklon-github.io', 'localhost.evil.com', '127.0.0.1.evil.com', '127.0.0.2', ' ']) assert.equal(isOfficialHost(h), false, h);
});
test('ลิขสิทธิ์ เครดิต และลายน้ำอยู่ครบ', () => {
  assert.match(read('LICENSE'), /All Rights Reserved/); assert.match(CREDIT, /© Bothklon/);
  for (const f of ['LICENSE', 'README.md', 'src/art.js']) { assert.ok(read(f).includes(OFFICIAL_URL), f); assert.ok(read(f).includes('Bothklon'), f); }
  const mark = '<!-- © Bothklon / Paper-Mall -->';
  assert.equal(world(E, E.newGame({ seed: 1 })).svg.split(mark).length, 2); assert.ok(bust(OWNERS.cafe).includes(mark));
});
