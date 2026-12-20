// รถบนถนนหน้าห้าง: ทุกคันหันขวา ล้อแตะพื้นที่ y = 0 ตัวรถอยู่ y ติดลบ (รถเมล์ 232x64, เก๋งและแท็กซี่ 122x46, สองแถว 136x55)
import { INK, GOLD, CREAM, f, k, l, sh, m, R, C, T } from './scene-kit.js';

const GLASS = '#bfe0e6', DEEP = '#34474f', TRIM = '#50585c';
// ซุ้มล้อดำ ยาง ขอบยางสว่าง กระทะล้อ 5 ก้าน
const wheel = (x, r) => f(`M${x - r - 4} -5v-${r - 2}a${r + 4} ${r + 2} 0 0 1 ${2 * r + 8} 0v${r - 2}z`, INK) + k(C(x, -r, r), '#39342f', 2) + l(`M${x - r + 2.5} ${-r - 1}a${r - 2.5} ${r - 2.5} 0 0 1 ${r - 1.5} -${r - 3.5}`, '#8b8378', 1.4)
  + k(C(x, -r, r * .58), '#dfe4e0', 1.4) + l(m([0, 1, 2, 3, 4], i => { const a = i * 1.2566 - 1.57; return `M${x} ${-r}L${(x + Math.cos(a) * r * .46).toFixed(1)} ${(-r + Math.sin(a) * r * .46).toFixed(1)}`; }), '#7e8a8a', 1.6) + f(C(x, -r, 1.7), INK);
// เงาตัดคมสองชั้น: ชั้นเข้มติดล้อ ชั้นจางเยื้องออก
const ground = (a, b) => sh(`M${a - 5} -5H${b - 3}l8 6H${a + 3}z`, .3) + sh(`M${a + 4} -6H${b - 6}v6H${a + 4}z`, .55);
const rider = (x, y, hair, shirt) => f(`M${x - 6} ${y + 11}q0-6 6-6t6 6z`, shirt) + f(C(x, y, 4.2), '#e0ad83') + f(`M${x - 4.6} ${y}q0-5.500 4.600-5.500t4.600 5.500q-4-3-9.200 0z`, hair) + f(C(x + .4, y + .9, .7) + C(x + 2.9, y + .9, .7), INK);
const glint = (x, y, h) => `M${x + 5} ${y}h4l-${h * .45} ${h}h-4zM${x + 12} ${y}h2l-${h * .45} ${h}h-2z`;

export const busCar = () => {
  const wins = [[13, 22], [38, 22], [63, 22], [122, 22], [147, 22]];
  return ground(4, 226)
    + k('M46-55l3-7h44l4 7z', '#cfd6d4', 1.8) + l('M55-59h30M55-57h30', '#7e8a8a', 1.1)                              // ตู้แอร์
    + k('M5-7V-48q0-8 8-8H199q7 0 10 6l14 25q3 5 3 10V-7z', '#f0913a', 2.2)                                         // ตัวถัง หน้าเฉียง
    + f('M7-48q0-6 6-6H199q5 0 8 4H7z', '#ffc27a') + f('M6-27H221l4 7H6z', CREAM) + f('M6-20H225l.5 4H6z', '#2f7762') + f('M6-12H225v4H6z', '#c96a22')
    + l('M6-27H221M6-16H225', INK, 1)
    + k('M10-49H177V-28H10z', DEEP, 1.4)
    + m(wins, ([x, w], i) => f(R(x, -47, w, 17), GLASS) + (i === 1 || i === 4 ? rider(x + 12, -39, i === 1 ? '#3a2a22' : '#6b4630', i === 1 ? '#c2463c' : '#5f4d9a') : '') + f(glint(x + 4, -47, 17), '#fff', 'opacity=".75"') + l(`M${x} -42h${w}`, '#6f8f98', 1))
    + m([[92, 25], [177, 19]], ([x, w]) => k(R(x, -49, w, 42), '#dd7c2a', 1.7) + k(R(x + 3, -46, w / 2 - 4, 31) + R(x + w / 2 + 1, -46, w / 2 - 4, 31), GLASS, 1.1) + f(m([x + 3, x + w / 2 + 1], a => `M${a + 3} -46h2.500l-3 14h-2.500z`), '#fff', 'opacity=".75"') + l(`M${x + w / 2} -49v42`, INK, 1.4) + l(`M${x + w / 2 - 2.5} -13v4M${x + w / 2 + 2.5} -13v4`, CREAM, 1.2) + f(R(x, -9, w, 2), GOLD)) // ประตูขึ้นและลง
    + k('M200-49h4q3 0 5 4l9 17H200z', GLASS, 1.6) + rider(207, -38, '#3a2a22', '#2f7fb0') + f('M201-48h2l-1 19h-1z', '#fff', 'opacity=".7"') // คนขับกับกระจกหน้า
    + wheel(45, 10) + wheel(160, 10)
    + k('M2-13h10v8H2q-2 0-2-2v-4q0-2 2-2z', TRIM, 1.5) + k('M214-13h14q3 0 3 3v3q0 2-2 2h-15z', TRIM, 1.5)              // กันชน
    + k(R(5, -25, 4, 8), '#d9382e', 1.1) + k(R(5, -17, 4, 4), '#ffc845', 1.1) + k('M219-23h4q3 3 3 8h-7z', '#fff3b8', 1.3)  // ไฟท้าย ไฟหน้า
    + l('M210-50q10-1 11 5', INK, 2) + k('M218-46h6v11h-6z', '#2b3438', 1.3) + l('M220-44v6', GLASS, 1.3)              // กระจกมองข้าง
    + k('M150-63H198v14H150z', '#231f2b', 1.7) + l('M152-61H196', '#5b5566', 1) + T(174, -51.5, 11, '#ffd75e', 'สาย 8');
};

const saloon = (a, b, dark, top) => ground(4, 119) + top
  + k('M4-8V-19q0-6 7-7l16-2 12-13q3-3 8-3H71q5 0 8 3l14 14 18 3q8 2 8 9v7z', a, 2.1)
  + f('M5-16H118v7H5z', b) + f('M42-39.500q2-2.300 6-2.300H71q3.500 0 6 2.300z', '#fff', 'opacity=".35"') + l('M5-16H118', INK, 1)
  + k('M33-28l9-9q2-2 5-2H56v11zM60-39H70q4 0 6 2l9 9H60z', GLASS, 1.4) + rider(70, -33, '#3a2a22', '#f4ecd8').replace(/^<path[^>]*>/, '')
  + f('M45-39h4l-6 11h-4zM76-37l2 2-3 7h-3z', '#fff', 'opacity=".75"')
  + l('M58-39V-9M33-28q-1 10 5 14M86-28q2 8-1 15', INK, 1.1) + l('M49-22h5M76-22h5', INK, 1.8)
  + wheel(27, 8.5) + wheel(94, 8.5) + k('M1-12h9v6H3q-2 0-2-2zM111-12h10v4q0 2-2 2h-8z', dark, 1.4)
  + k(R(4, -22, 5, 6), '#d9382e', 1.1) + k('M111-23q7 1 7 7h-7z', '#fff3b8', 1.3) + k('M82-32h6v5h-5z', a, 1.2);
export const taxiCar = () => saloon('#ffc845', '#3f8f5f', TRIM, k('M48-53H72v10H48z', '#fff6e2', 1.5) + T(60, -45.6, 7, '#c2463c', 'TAXI'));
export const sedanCar = () => saloon('#4f8fb8', '#3a729a', TRIM, '');

export const songthaewCar = () => ground(3, 132)
  + f('M9-46H80v30H9z', '#5a2c28') + rider(26, -33, '#3a2a22', '#f4ecd8') + rider(45, -33, '#6b4630', '#5f9a6b') + rider(64, -33, '#231f2b', '#e8b84a')
  + l('M12-46v24M36-46v24M58-46v24', INK, 3) + l('M12-46v24M36-46v24M58-46v24', '#cfd6d4', 1.3)                        // กระบะเปิดข้างกับเสา
  + k('M5-47q0-6 6-6H80q4 0 5 4l1 4H5z', '#c2463c', 2) + f('M8-50q1-2 4-2H79l2 2z', '#f08a72') + f('M6-47H85v2H6z', GOLD)
  + k('M4-25H82V-46q0-2 3-2h9q4 0 6 3l10 17 15 3q7 2 7 9v9H4z', '#c2463c', 2.1)
  + f('M5-19H131v4H5z', CREAM) + f('M5-12H131v4H5z', '#9c342d') + l('M5-19H131M5-15H131M82-25V-9M107-28q2 8-2 15', INK, 1.1)
  + k('M86-44h8q2 0 4 3l8 13H86z', GLASS, 1.4) + f('M89-44h4l-4 16h-3v-4zM98-41l2 3-3 10h-3z', '#fff', 'opacity=".75"') + l('M87-23h5', INK, 1.8)
  + wheel(30, 9) + wheel(106, 9) + k('M0-12h9v6H2q-2 0-2-2zM124-13h10v5q0 2-2 2h-8z', TRIM, 1.4) + l('M-3-7H4', '#cfd6d4', 2.4)
  + k(R(4, -25, 4, 6), '#d9382e', 1.1) + k('M125-24q6 1 6 7h-6z', '#fff3b8', 1.3) + k('M102-35h6v7h-5z', '#2b3438', 1.2);

// สเกลจริงเทียบคนหน้าร้านชั้น F1 (สูง 55): เก๋งกับแท็กซี่ .95 เท่า สองแถว 1.15 เท่า รถเมล์ 1.45 เท่า
const CARS = { bus: [1.27, busCar], taxi: [1.18, taxiCar], sedan: [1.18, sedanCar], song: [1.19, songthaewCar] };
const queue = (bus, song) => (bus ? (song ? 'bus song bus taxi bus song' : 'bus sedan bus taxi bus sedan') : song ? 'bus song taxi bus song taxi' : 'bus sedan taxi bus sedan taxi').split(' ');
// จังหวะถนน (วินาที): คันที่วิ่งผ่านใช้คิวละ 22 คันที่แวะป้ายได้เวลาเพิ่มเท่าที่จอด ถนนโล่งระหว่างคันจึงเท่าเดิม
// ช่วงที่ไม่มีรถจะซ่อนรถไว้ คีย์เฟรมสร้างตามความยาวรอบจริง เพราะแต่ละอัปเกรดรอบยาวไม่เท่ากัน
const RUN = 6.3, SLOT = 22, HOLD = 1.8, BRAKE = 90, STOP = 408; // STOP = ระยะจากจุดปล่อยรถถึงป้าย BUS
const px = n => `translateX(calc(var(--u) * ${n.toFixed(1)}))`;
const keyOf = (w, bus, song) => `${Math.round(w)}-${bus ? 1 : 0}${song ? 1 : 0}`;
function plan(w, bus, song) {
  const go = w + 500, v = go / RUN, slow = 2 * BRAKE / v, extra = HOLD + slow, stops = n => (n === 'bus' && bus) || n === 'song';
  let T = 0; const list = queue(bus, song).map(n => { const at = T; T += SLOT + (stops(n) ? extra : 0); return { n, at }; });
  return { go, v, slow, extra, stops, T, list, halts: list.filter(q => stops(q.n)), key: keyOf(w, bus, song) };
}
function keyframesFor(w, bus, song) {
  const { go, v, slow, extra, T, halts, key } = plan(w, bus, song);
  const p = t => `${(t / T * 100).toFixed(3)}%`, hide = (end) => `${p(end)} { transform: ${px(go)}; opacity: 1; } ${p(end + .02)}, 100% { transform: ${px(go)}; opacity: 0; }`;
  const a = (STOP - BRAKE) / v, b = a + slow, c = b + HOLD, d = c + slow;
  let css = `@keyframes pm-pass-${key} { 0% { transform: ${px(0)}; opacity: 1; } ${hide(RUN)} }`;
  if (halts.length) {
    css += `@keyframes pm-stop-${key} { 0% { transform: ${px(0)}; opacity: 1; } ${p(a)} { transform: ${px(STOP - BRAKE)}; animation-timing-function: cubic-bezier(.333, .667, .667, 1); } ${p(b)}, ${p(c)} { transform: ${px(STOP)}; } ${p(c)} { animation-timing-function: cubic-bezier(.333, 0, .667, .333); } ${p(d)} { transform: ${px(STOP + BRAKE)}; } ${hide(RUN + extra)} }`;
    // ผู้โดยสาร 2 ชุดสลับกันลงรถ เดินก้าวละ 13 ไปทางซ้ายแล้วเข้าประตูข้างลิฟต์
    css += [0, 1].map(set => `@keyframes pm-alight${set}-${key} { 0% { opacity: 0; } ${halts.filter((_, i) => i % 2 === set).map(({ at }) => {
      const t0 = at + b + .25, step = .34, n = 8, at2 = (i, x, yy, r, op = 1) => `${p(t0 + i * step)} { transform: translate(${x}px, ${yy}px) rotate(${r}deg); opacity: ${op}; }`;
      return `${p(t0 - .01)} { transform: none; opacity: 0; }` + Array.from({ length: n * 2 + 1 }, (_, i) => at2(i / 2, -i * 6.5, i % 2 ? -3 : 0, i % 2 ? 0 : i % 4 ? 3 : -3)).join(' ') + at2(n + 2, -118, -26, 0) + at2(n + 2.6, -118, -30, 0, 0);
    }).join(' ')} 100% { opacity: 0; } }`).join('');
  }
  return css;
}
// ฉีด <style> คีย์เฟรมรถครั้งเดียวตอน init (ครอบคลุมตึก 3 ล็อก=520 และ 6 ล็อก=970 ทุกชุดอัปเกรด) แทนการฉีดใหม่ทุกครั้งที่วาดชั้นถนน
const injected = new Set();
let styleEl = null;
function ensureStyle(w, bus, song) {
  if (typeof document === 'undefined') return;
  const key = keyOf(w, bus, song);
  if (injected.has(key)) return;
  if (!styleEl) {
    styleEl = document.getElementById('pm-vehicle-styles') || document.createElement('style');
    styleEl.id = 'pm-vehicle-styles';
    if (!styleEl.parentNode) document.head.append(styleEl);
  }
  injected.add(key);
  styleEl.textContent += keyframesFor(w, bus, song);
}
export function initVehicleStyles() {
  if (typeof document === 'undefined') return;
  const chunks = [];
  for (const w of [520, 970]) for (const bus of [false, true]) for (const song of [false, true]) {
    const key = keyOf(w, bus, song);
    if (injected.has(key)) continue;
    injected.add(key);
    chunks.push(keyframesFor(w, bus, song));
  }
  if (!chunks.length) return;
  if (!styleEl) {
    styleEl = document.getElementById('pm-vehicle-styles') || document.createElement('style');
    styleEl.id = 'pm-vehicle-styles';
    if (!styleEl.parentNode) document.head.append(styleEl);
  }
  styleEl.textContent += chunks.join('');
}
export function traffic(w, y, bus, song, person) {
  ensureStyle(w, bus, song);
  const { stops, T, list, halts, key } = plan(w, bus, song);
  let o = '';
  if (halts.length) {
    o += PASSENGERS.map((set, k) => set.map((look, i) => `<g transform="translate(${124 + i * 24},${[41, 37, 43][i]})"><g class="fx-ped" style="--T:${T.toFixed(2)}s;--at:${(i * .3).toFixed(1)}s;animation-name:pm-alight${k}-${key}">${folk(person, look)}</g></g>`).join('')).join('');
  }
  o += list.map(({ n, at }) => { const [s, car] = CARS[n]; return `<g transform="translate(-400,${y}) scale(${s})"><g class="fx-bus" data-car="${n}" style="--u:${(1 / s).toFixed(4)}px;--T:${T.toFixed(2)}s;--at:${at.toFixed(2)}s;animation-name:pm-${stops(n) ? 'stop' : 'pass'}-${key}">${car()}</g></g>`; }).join('');
  return o;
}

// ---------- คนบนฟุตบาท: ขนาดเท่าคนหน้าร้านชั้น F1 เท้าอยู่ที่ (0,0) ----------
const folk = (person, look, mood = 'happy') => `<g transform="scale(.335) translate(-50,-170)">${person(look, mood)}</g>`;
const PASSENGERS = [
  [{ hair: 'side', top: '#7fa3bd', acc: ['tie'], prop: 'phone', skin: 1 }, { hair: 'fringe', back: 'tails', top: '#fffaf0', legs: '#34466e', skirt: 1, prop: 'bag' }, { hair: 'thin', hc: '#b5b0a8', top: '#8aa66a', prop: 'bag', skin: 2 }],
  [{ hair: 'side', back: 'bun', hc: '#51382c', top: '#c98a5a', legs: '#5f7f6a', skirt: 1, prop: 'bag', skin: 1 }, { hair: 'spiky', hc: '#5f4030', top: '#7fb08a', prop: 'bear' }, { hair: 'side', back: 'bob', hc: '#5a3a2a', top: '#e4a08a', legs: '#3d3c55', prop: 'mug' }],
];
const SHOPPERS = [
  { hair: 'side', back: 'long', hc: '#8c5a35', top: '#9a4f86', legs: '#33304a', skirt: 1, acc: ['pearls'], prop: 'bag' },
  { hair: 'spiky', hc: '#2b2422', top: '#f0c04c', legs: '#34466e', skin: 1, up: 1 },
  { hair: 'fringe', back: 'bob', hc: '#6b4433', top: '#d95f43', legs: '#3d3c55', skirt: 1, prop: 'bag' },
  { hair: 'short', top: '#6f9bb8', legs: '#8a6a45', prop: 'phone', skin: 2 },
  { hair: 'fringe', back: 'pony', hc: '#4a2c22', top: '#a9d8cc', legs: '#e58aa0', skirt: 1, up: 1 },
  { hair: 'side', hc: '#3a2a22', top: '#5f9a6b', prop: 'popcorn', skin: 1 },
];
// กลุ่มคนแห่เข้าห้างช่วงนาทีทองหรือมีงานลาน: เดินจากขวาไปประตูฝั่งลิฟต์ อยู่หลังป้ายลาน ชื่องานจึงอ่านออกตลอด
export function parade(w, n, person) {
  const go = w + 10, T = go / 62;
  return SHOPPERS.slice(0, n).map((look, i) => `<g transform="translate(${w + 50},${[38, 43, 36, 42, 39, 43][i]})"><g class="fx-crowd" style="--go:${-go}px;--T:${T.toFixed(2)}s;--i:${i}"><g class="fx-hop" style="--i:${i}">${folk(person, look)}</g></g></g>`).join('');
}
