import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { QR, GUIDE, isInApp } from '../src/support.js';

test('เด้งภาพสอนเฉพาะเบราว์เซอร์ในแอป ไม่เด้งใน Safari/Chrome/Edge', () => {
  const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)', and = 'Mozilla/5.0 (Linux; Android 15; Pixel 9';
  for (const ua of [`${ios} Mobile/15E148 [FBAN/FBIOS;FBAV/480.0]`, `${ios} Mobile/15E148 Safari Line/14.5.0`, `${ios} Mobile/15E148 Instagram 340.0`, `${and}; wv) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0]`, `${ios} musical_ly_36.0`]) assert.ok(isInApp(ua), ua);
  for (const ua of [`${ios} Version/18.0 Mobile/15E148 Safari/604.1`, `${ios} CriOS/130.0 Mobile/15E148 Safari/604.1`, `${and}) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36`, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36 Edg/130.0', '', undefined]) assert.ok(!isInApp(ua), ua);
});
test('ไฟล์ QR และภาพสอนมีจริงและเป็นภาพ', () => {
  const read = p => readFileSync(new URL(`../${p}`, import.meta.url));
  assert.equal(read(QR).subarray(1, 4).toString(), 'PNG');
  const g = read(GUIDE); assert.equal(g.readUInt16BE(0), 0xffd8); assert.ok(g.length < 200_000);
});
