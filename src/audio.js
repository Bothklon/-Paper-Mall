// เสียงทั้งเกมสังเคราะห์ด้วย Web Audio API ไม่มีไฟล์เสียง โทนไม้/กระดาษ นุ่มหู
// ใช้: const audio = createAudio(); audio.attach(); แล้วเรียก audio.sfx(ชื่อ) ทุกคำสั่งพังเงียบ ไม่โยน Error
export const AUDIO_KEY = 'paper-mall.audio';
export const LEVELS = { master: 1.6, sfx: .9, bgm: .24 }; // เพลงเบากว่าเอฟเฟกต์ เล่นยาว 72 เทิร์นไม่ล้าหู
const UI_SOUNDS = new Set(['tap', 'open', 'close']); // เสียงหน้าจอ หลีกให้เสียงเหตุการณ์ที่มาพร้อมกัน
const DUCK = { fever: 1.3, star: 2.2, cashUp: .8, cashDown: .9, combo: .9, good: .7, bad: .8 }; // วินาทีที่หรี่เพลงลง
const hz = n => 440 * 2 ** ((n - 69) / 12);

export function loadPrefs(storage) {
  try { const p = JSON.parse(storage.getItem(AUDIO_KEY)) || {}; return { sfx: p.sfx !== false, bgm: p.bgm !== false }; } catch { return { sfx: true, bgm: true }; }
}
export function savePrefs(storage, p) {
  try { storage.setItem(AUDIO_KEY, JSON.stringify({ sfx: !!p.sfx, bgm: !!p.bgm })); return true; } catch { return false; }
}

// ---------- เครื่องดนตรี ----------
function env(c, out, t, dur, peak, attack = .006) {
  const g = c.createGain();
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  g.connect(out);
  return g;
}
function tone(k, t, freq, { dur = .2, peak = .2, type = 'sine', attack, to, out = k.sfx } = {}) {
  const o = k.c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  o.connect(env(k.c, out, t, dur, peak, attack));
  o.start(t); o.stop(t + dur + .02);
}
function noise(k, t, { dur = .06, peak = .15, freq = 1500, q = 1, type = 'bandpass', attack = .002, to, out = k.sfx } = {}) {
  const src = k.c.createBufferSource(), flt = k.c.createBiquadFilter();
  src.buffer = k.noise;
  flt.type = type; flt.Q.value = q;
  flt.frequency.setValueAtTime(freq, t);
  if (to) flt.frequency.exponentialRampToValueAtTime(to, t + dur);
  src.connect(flt); flt.connect(env(k.c, out, t, dur, peak, attack));
  src.start(t, Math.random() * .5); src.stop(t + dur + .02);
}
const knock = (k, t, f, peak = .25) => { tone(k, t, f, { dur: .07, peak, to: f * .7, attack: .002 }); tone(k, t, f * 2.7, { dur: .025, peak: peak * .25, attack: .001 }); noise(k, t, { dur: .025, peak: peak * .5, freq: f * 3.5, q: 1.5 }); };
// กระดิ่งนุ่ม: เสียงหลักกับฮาร์มอนิกเบาๆ
const bell = (k, t, n, peak = .16, dur = .45, out) => { tone(k, t, hz(n), { dur, peak, out }); tone(k, t, hz(n) * 2.01, { dur: dur * .5, peak: peak * .18, out }); };
const horn = (k, t, n, dur, peak = .1) => { tone(k, t, hz(n), { dur, peak, type: 'triangle', attack: .025 }); tone(k, t, hz(n) * 1.004, { dur, peak: peak * .5, type: 'triangle', attack: .025 }); };
const coin = (k, t, n, peak = .1) => { bell(k, t, n, peak, .18); bell(k, t + .045, n + 5, peak * .8, .22); };

export const SFX = {
  tap: (k, t) => knock(k, t, 420, .32),
  open: (k, t) => { noise(k, t, { dur: .13, peak: .12, freq: 700, to: 2400, q: .8, attack: .04 }); knock(k, t + .07, 360, .2); },
  close: (k, t) => { noise(k, t, { dur: .11, peak: .09, freq: 2200, to: 600, q: .8, attack: .03 }); knock(k, t + .05, 280, .2); },
  place: (k, t) => { tone(k, t, 190, { dur: .16, peak: .4, to: 80, attack: .003 }); knock(k, t, 260, .22); bell(k, t + .12, 84, .11, .35); bell(k, t + .19, 88, .08, .4); },
  cashUp: (k, t) => { noise(k, t, { dur: .05, peak: .18, freq: 1800, q: 2 }); knock(k, t + .05, 300, .18); coin(k, t + .12, 79); coin(k, t + .22, 83); bell(k, t + .34, 88, .12, .6); },
  cashDown: (k, t) => { knock(k, t, 200, .25); [64, 60, 55].forEach((n, i) => { tone(k, t + .08 + i * .15, hz(n), { dur: .34, peak: .2, type: 'triangle', attack: .015 }); }); noise(k, t + .08, { dur: .3, peak: .04, freq: 500, type: 'lowpass' }); },
  combo: (k, t) => { [72, 76, 79, 83, 86].forEach((n, i) => bell(k, t + i * .065, n, .13, .4)); bell(k, t + .33, 88, .1, .65); },
  fever: (k, t) => { noise(k, t, { dur: .35, peak: .08, freq: 500, to: 3500, q: 1.2, attack: .25 }); [[0, 67], [.11, 67], [.22, 72]].forEach(([d, n]) => horn(k, t + d, n, .12, .14)); [72, 76, 79].forEach(n => horn(k, t + .36, n, .6, .09)); tone(k, t + .36, 130, { dur: .2, peak: .25, to: 70 }); },
  star: (k, t) => { [72, 76, 79].forEach((n, i) => horn(k, t + i * .12, n, .16, .13)); [72, 76, 79, 84].forEach(n => horn(k, t + .38, n, .9, .075)); [84, 88, 91, 96].forEach((n, i) => bell(k, t + .45 + i * .09, n, .07, .7)); noise(k, t + .38, { dur: .9, peak: .025, freq: 5000, type: 'highpass', attack: .02 }); },
  good: (k, t) => { bell(k, t, 76, .17, .3); bell(k, t + .13, 83, .15, .5); },
  bad: (k, t) => { [[0, 63], [.17, 57]].forEach(([d, n]) => { tone(k, t + d, hz(n), { dur: .3, peak: .2, type: 'triangle', attack: .012 }); tone(k, t + d, hz(n - 12), { dur: .28, peak: .1 }); }); knock(k, t, 170, .15); },
};

// ---------- เพลงพื้นหลัง: บอสซ่าเพลงห้าง 16 ห้อง นับเป็นเขบ็ต ห้องละ 8 ----------
const EIGHTH = 60 / 104 / 2;
const CH = { C: [48, [64, 67, 71, 74]], Am: [45, [67, 72, 76]], Dm: [50, [65, 69, 72, 76]], G: [43, [65, 71, 76]], Em: [52, [67, 71, 74]], A: [45, [67, 73, 76]], F: [41, [69, 72, 76]], Fm: [41, [68, 72, 74]] };
const BARS = 'C Am Dm G Em A Dm G C Am F Fm Em A Dm G'.split(' ');
// ทำนอง [จังหวะ, โน้ต, ยาวกี่เขบ็ต] ห้องว่างคือช่องหายใจ
const TUNE = [
  [[0, 76, 3], [3, 79, 3]], [[2, 76, 2], [4, 72, 3]], [[0, 74, 2], [3, 77, 2], [5, 76, 3]], [[0, 74, 5]],
  [[1, 71, 2], [3, 74, 2], [5, 79, 3]], [[0, 76, 4], [6, 73, 2]], [[0, 74, 3], [3, 72, 2], [5, 69, 2]], [[0, 71, 4]],
  [], [[2, 72, 1], [3, 76, 1], [4, 81, 3]], [[0, 79, 3], [3, 77, 1], [4, 76, 4]], [[0, 74, 3], [3, 72, 5]],
  [[0, 71, 2], [2, 74, 2], [5, 76, 2]], [[0, 79, 3], [3, 76, 3]], [[1, 77, 2], [3, 74, 2], [5, 72, 2]], [[0, 74, 4]],
];
function playStep(k, step, t) {
  const bar = Math.floor(step / 8) % BARS.length, i = step % 8, [root, chord] = CH[BARS[bar]], out = k.bgm;
  const bass = { 0: [root, 2.8, .34], 3: [root + 7, .9, .2], 4: [root + 7, 2.8, .28], 7: [root, .9, .18] }[i];
  if (bass) tone(k, t, hz(bass[0]), { dur: EIGHTH * bass[1], peak: bass[2], type: 'triangle', attack: .012, out });
  if ((bar % 2 ? [2, 5] : [0, 3, 6]).includes(i)) {
    chord.forEach((n, j) => tone(k, t + j * .012, hz(n), { dur: EIGHTH * 1.7, peak: .075, type: 'triangle', attack: .01, out }));
    noise(k, t, { dur: .02, peak: .05, freq: 1700, q: 6, out });
  }
  noise(k, t, { dur: .05, peak: i % 2 ? .045 : .022, freq: 6000, type: 'highpass', attack: .012, out });
  for (const [at, n, len] of TUNE[bar]) if (at === i) bell(k, t, n, .15, EIGHTH * len + .2, out);
}
export const LOOP_STEPS = BARS.length * 8;

// ---------- ตัวเล่น ----------
export function createAudio({ win = globalThis, storage, AudioContext: Ctx } = {}) {
  let store = storage;
  try { store ??= win.localStorage; } catch { /* เบราว์เซอร์ปิดที่เก็บข้อมูล ใช้ค่าเปิดไว้ */ }
  const Context = Ctx || win.AudioContext || win.webkitAudioContext, doc = win.document;
  const prefs = loadPrefs(store);
  let k = null, dead = !Context, timer = 0, step = 0, next = 0, pending = null, major = -1e9;
  const last = {};
  const quiet = f => { try { return f(); } catch { return undefined; } };
  const resume = () => quiet(() => k.c.resume()?.catch?.(() => {}));

  function build() {
    if (k || dead) return k;
    try {
      const c = new Context(), comp = c.createDynamicsCompressor(), soft = c.createBiquadFilter();
      const gain = v => { const g = c.createGain(); g.gain.value = v; return g; };
      const master = gain(LEVELS.master), sfx = gain(prefs.sfx ? LEVELS.sfx : 0), bgm = gain(0), duck = gain(1);
      soft.type = 'lowpass'; soft.frequency.value = 7500; // ตัดยอดแหลม
      comp.threshold.value = -16; comp.ratio.value = 4;
      sfx.connect(master); bgm.connect(duck); duck.connect(master); master.connect(soft); soft.connect(comp); comp.connect(c.destination);
      const buf = c.createBuffer(1, c.sampleRate, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const blank = c.createBufferSource(); blank.buffer = c.createBuffer(1, 1, c.sampleRate); blank.connect(c.destination); blank.start(0); // ปลุกเสียงบน iOS
      k = { c, sfx, bgm, duck, noise: buf };
    } catch { dead = true; k = null; }
    return k;
  }
  function pump(until) {
    if (next < k.c.currentTime) next = k.c.currentTime + .05; // ตัวจับเวลาถูกหน่วง ข้ามไปไม่เล่นทบ
    while (next < until) { playStep(k, step, next); step = (step + 1) % LOOP_STEPS; next += EIGHTH; }
  }
  function startBgm() {
    if (!k || timer || !prefs.bgm || doc?.hidden) return;
    quiet(() => {
      const g = k.bgm.gain, t = k.c.currentTime;
      g.cancelScheduledValues(t); g.setValueAtTime(.0001, t); g.exponentialRampToValueAtTime(LEVELS.bgm, t + 1.2);
      next = t + .08;
      timer = setInterval(() => quiet(() => pump(k.c.currentTime + .3)), 60);
      pump(t + .3);
    });
  }
  function stopBgm() {
    clearInterval(timer); timer = 0;
    if (k) quiet(() => { const g = k.bgm.gain, t = k.c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + .15); });
  }
  function unlock() {
    if (doc?.hidden || (!prefs.sfx && !prefs.bgm) || !build()) return;
    if (k.c.state !== 'running') resume(); // iOS พักเสียงได้เอง (สายเข้า สลับแอป) แตะครั้งถัดไปปลุกใหม่
    startBgm();
  }
  function play(name) {
    if (!k || !prefs.sfx || doc?.hidden) return;
    quiet(() => {
      const t = k.c.currentTime;
      if (t - (last[name] ?? -1) < .06) return;
      last[name] = t;
      SFX[name](k, t + .005);
      if (DUCK[name] && timer) { const g = k.duck.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(.35, t + .08); g.setValueAtTime(.35, t + DUCK[name]); g.linearRampToValueAtTime(1, t + DUCK[name] + .6); }
    });
  }
  // เสียงกดปุ่ม/ป๊อปอัปรอจบคำสั่งก่อน ถ้าคำสั่งเดียวกันมีเสียงเหตุการณ์ จะเล่นแค่เสียงเหตุการณ์
  function sfx(name) {
    if (!Object.hasOwn(SFX, name)) return;
    if (!UI_SOUNDS.has(name)) { pending = null; major = Date.now(); return play(name); }
    if (Date.now() - major < 120) return;
    const first = !pending;
    pending = name;
    if (first) queueMicrotask(() => { const n = pending; pending = null; if (n) play(n); });
  }
  function set(kind, on) {
    if (kind !== 'sfx' && kind !== 'bgm') return;
    prefs[kind] = !!on; savePrefs(store, prefs);
    if (k && kind === 'sfx') quiet(() => { k.sfx.gain.value = on ? LEVELS.sfx : 0; });
    if (kind === 'bgm' && !on) stopBgm();
    if (on) unlock();
  }
  function visibility() {
    if (!k) return;
    if (doc.hidden) { stopBgm(); quiet(() => k.c.suspend()?.catch?.(() => {})); }
    else if (prefs.sfx || prefs.bgm) { resume(); startBgm(); }
  }
  function attach() {
    // ใช้จังหวะที่มือถือนับว่าเป็นการแตะจริง (ยกนิ้ว/คลิก/กดปุ่ม) และดักก่อนปุ่มทำงาน
    for (const n of ['pointerup', 'touchend', 'click', 'keydown']) quiet(() => doc.addEventListener(n, unlock, { capture: true, passive: true }));
    quiet(() => doc.addEventListener('visibilitychange', visibility));
    quiet(() => win.addEventListener('pagehide', () => { stopBgm(); }));
    quiet(() => win.addEventListener('pageshow', visibility));
  }
  return {
    attach, unlock, sfx, set, visibility,
    get prefs() { return { ...prefs }; },
    get context() { return k?.c ?? null; },
    get playing() { return !!timer; },
    renderBgm(seconds) { if (k) { k.bgm.gain.value = LEVELS.bgm; next = .05; step = 0; pump(seconds); } }, // ใช้เรนเดอร์ตัวอย่างเพลงนอกเวลาจริง
  };
}
