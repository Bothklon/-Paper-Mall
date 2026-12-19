import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudio, loadPrefs, savePrefs, AUDIO_KEY, SFX, LEVELS } from '../src/audio.js';

const mem = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const broken = { getItem() { throw new Error('ปิด'); }, setItem() { throw new Error('เต็ม'); } };
const fakeDoc = () => { const on = {}; return { hidden: false, addEventListener: (n, f) => { on[n] = f; }, on }; };
const useAll = a => { a.attach(); a.unlock(); for (const n of Object.keys(SFX)) a.sfx(n); a.sfx('ไม่มีเสียงนี้'); a.set('sfx', false); a.set('bgm', false); a.set('bgm', true); a.set('sfx', true); a.visibility(); };

test('เสียง: ค่าเริ่มต้นเปิดทั้งคู่ เซฟและโหลดค่าปิดเสียงได้', () => {
  const s = mem();
  assert.deepEqual(loadPrefs(s), { sfx: true, bgm: true });
  const a = createAudio({ win: {}, storage: s });
  a.set('bgm', false);
  assert.deepEqual(createAudio({ win: {}, storage: s }).prefs, { sfx: true, bgm: false });
  a.set('sfx', false);
  assert.deepEqual(JSON.parse(s.getItem(AUDIO_KEY)), { sfx: false, bgm: false });
  assert.equal(savePrefs(s, { sfx: true, bgm: true }), true);
  assert.deepEqual(loadPrefs(s), { sfx: true, bgm: true });
});

test('เสียง: ค่าที่เสียหรือที่เก็บพังไม่ทำให้ล้ม', () => {
  for (const s of [mem({ [AUDIO_KEY]: '{พัง' }), mem({ [AUDIO_KEY]: 'null' }), broken, null]) assert.deepEqual(loadPrefs(s), { sfx: true, bgm: true });
  assert.equal(savePrefs(broken, { sfx: false, bgm: false }), false);
  const a = createAudio({ win: {}, storage: broken });
  a.set('sfx', false);
  assert.equal(a.prefs.sfx, false);
});

test('เสียง: ไม่มี AudioContext เล่นเกมต่อได้เงียบๆ', () => {
  const a = createAudio({ win: { document: fakeDoc() }, storage: mem() });
  assert.doesNotThrow(() => useAll(a));
  assert.equal(a.context, null);
  assert.equal(a.playing, false);
  assert.doesNotThrow(() => useAll(createAudio({ win: {} })));
});

test('เสียง: AudioContext ที่สร้างไม่ได้ก็ไม่โยน Error', () => {
  const Bad = function () { throw new Error('เครื่องเสียงไม่ว่าง'); };
  const a = createAudio({ win: { document: fakeDoc() }, storage: mem(), AudioContext: Bad });
  assert.doesNotThrow(() => useAll(a));
  assert.equal(a.context, null);
});

test('เสียง: ปลดล็อกเมื่อแตะ หยุดเพลงตอนพับจอ และกลับมาเล่นต่อ', () => {
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
  const node = () => ({ connect() {}, start() {}, stop() {}, gain: param(), frequency: param(), Q: param(), threshold: param(), ratio: param() });
  class Fake {
    currentTime = 0; sampleRate = 100; state = 'suspended'; destination = {};
    createGain() { return node(); } createOscillator() { return node(); } createBiquadFilter() { return node(); } createDynamicsCompressor() { return node(); } createBufferSource() { return node(); }
    createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; }
    resume() { this.state = 'running'; return Promise.resolve(); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
  }
  const doc = fakeDoc(), a = createAudio({ win: { document: doc, addEventListener() {} }, storage: mem(), AudioContext: Fake });
  a.attach();
  assert.equal(a.context, null, 'ห้ามสร้างก่อนผู้เล่นแตะ');
  doc.on.pointerup();
  assert.equal(a.context.state, 'running');
  assert.equal(a.playing, true);
  doc.hidden = true; doc.on.visibilitychange();
  assert.equal(a.playing, false);
  assert.equal(a.context.state, 'suspended');
  doc.hidden = false; doc.on.visibilitychange();
  assert.equal(a.playing, true);
  a.set('bgm', false);
  assert.equal(a.playing, false);
});

test('เสียง: เพลงเบากว่าเอฟเฟกต์', () => assert.ok(LEVELS.bgm < LEVELS.sfx));
