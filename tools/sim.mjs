// บอตจำลองสมดุล: node tools/sim.mjs [จำนวนรอบ]
import { pathToFileURL } from 'node:url';
import { E } from './load.mjs';
import { calendar } from '../src/engine.js';

const spots = (s, id) => E.builtFloors(s).flatMap(f => Array.from({ length: E.slotCount(s, f) }, (_, i) => [f, i])).filter(([f, i]) => E.fits(s, id, f, i));
// คะแนนทำเล: คอมโบครบ > เข้าใกล้คอมโบ > หลบร้านตีกัน
function placeScore(s, id, f, slot) {
  const p = E.preview(s, id, f, slot), on = new Set(s.shops.filter(x => x.floor === f).map(x => x.id));
  let n = p.combos.length * 60 - p.troubles * 50 + E.S[id].rent / 400 + E.traffic(s).byFloor[f] / 20;
  for (const c of E.data.combos) if (c.shops.includes(id)) n += c.shops.filter(i => on.has(i)).length * 12;
  return n + (s.requests.some(q => q.shop === id) ? 40 : 0);
}
const WANT = ['esc:F1', 'item:toilet', 'item:bus', 'item:park', 'floor:B1', 'item:songthaew', 'item:condo', 'item:train', 'floor:F3', 'esc:F2', 'floor:F4', 'item:aircon', 'item:lift', 'item:office', 'wing:F1', 'wing:F2', 'floor:RF', 'item:garden', 'item:beer', 'floor:F5', 'item:heli', 'wing:F3'];
function smart(s) {
  for (let go = true; go;) {
    const best = s.tray.flatMap(id => spots(s, id).map(([f, i]) => ({ id, f, i, n: placeScore(s, id, f, i) }))).sort((a, b) => b.n - a.n)[0];
    go = !!best && best.n > -10 && E.place(s, best.id, best.f, best.i).ok;
  }
  // ตึกเต็ม: ไล่ร้านที่ไม่เข้าพวกออก ถ้าร้านใหม่พาชั้นนั้นเข้าใกล้คอมโบกว่าเดิม
  for (const id of [...s.tray]) {
    const swaps = [];
    for (const f of E.builtFloors(s)) for (const c of E.data.combos.filter(c => c.shops.includes(id))) {
      const here = s.shops.filter(x => x.floor === f), miss = c.shops.filter(i => !here.some(x => x.id === i));
      const size = c.shops.reduce((n, i) => n + E.S[i].size, 0);
      if (!miss.includes(id) || size > E.slotCount(s, f) || E.activeCombos(s).some(a => a.combo === c)) continue;
      const locked = new Set([...c.shops, ...E.floorCombos(s, f).flatMap(k => k.shops)]);
      const rival = Math.max(0, ...E.data.combos.filter(k => k !== c).map(k => k.shops.filter(i => here.some(x => x.id === i)).length));
      const out = here.find(x => !locked.has(x.id) && E.S[x.id].size === E.S[id].size);
      if (out && 3 - miss.length + 1 > rival) swaps.push({ out, n: 3 - miss.length });
    }
    const best = swaps.sort((x, y) => y.n - x.n)[0];
    if (best && s.rating > 25) { const { floor, slot, uid } = best.out; E.evict(s, uid); E.place(s, id, floor, slot); }
  }
  for (const x of s.shops) for (const p of E.troubles(s, x)) if (p.kind !== 'price' && p.from && s.cash > 3500) E.installFix(s, x.uid, p.kind);
  for (const key of WANT) {
    const it = E.catalog(s).find(x => x.key === key);
    if (!it || it.done || it.lock) continue;
    if (s.cash < it.cost + 5000) break;
    E.buy(s, key);
  }
  for (const x of s.shops) if (x.level < 3 && s.cash > E.levelCost(x) + 15000) E.levelUp(s, x.uid);
  if (!calendar(s.turn).late && s.cash > 9000) E.bookEvent(s, 'bookfair');
  if (s.fever >= 100) E.useFever(s);
}
function casual(s) { // เล่นตามมีตามเกิด: รับทุกร้าน วางที่ว่างแรก ซื้อของเมื่อเงินเหลือ
  for (const id of [...s.tray]) { const p = spots(s, id)[0]; if (p) E.place(s, id, ...p); }
  const it = E.catalog(s).find(x => !x.done && !x.lock && s.cash > x.cost + 6000);
  if (it) E.buy(s, it.key);
  if (s.fever >= 100) E.useFever(s);
}
export const BOTS = { idle: () => {}, casual, smart };
export function play(bot, seed, max = 72) {
  const s = E.newGame({ seed }), starAt = {}, years = [];
  while (!s.ended && s.turn <= max) {
    BOTS[bot](s);
    if (s.ended) break;
    const r = E.endTurn(s);
    if (!r.ok) throw new Error(r.why);
    if (r.starUp) starAt[r.starUp] = r.turn;
    if (r.year) years.push(r.year);
    if (s.drama) E.chooseDrama(s, bot === 'smart' && s.cash > 3000 ? 0 : 1);
    for (const k of ['cash', 'rating', 'fever']) if (!Number.isFinite(s[k])) throw new Error(`${k} เพี้ยนที่เทิร์น ${r.turn}`);
  }
  return { s, starAt, years };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = Number(process.argv[2]) || 200, avg = a => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0);
  for (const bot of Object.keys(BOTS)) {
    const runs = Array.from({ length: n }, (_, i) => play(bot, i * 7919 + 1)), stars = [0, 0, 0, 0, 0, 0];
    runs.forEach(r => stars[r.s.star]++);
    console.log(`\n[${bot}] ${n} รอบ | ชนะ ${Math.round(runs.filter(r => r.s.ended?.win).length / n * 100)}% | ดาว 1-5: ${stars.slice(1).join('/')} | เงินจบ ${avg(runs.map(r => r.s.cash)).toLocaleString('en-US')} | เรตติ้ง ${avg(runs.map(r => r.s.rating))} | เทิร์นจบ ${avg(runs.map(r => r.s.turn - 1))}`);
    for (let k = 2; k <= 5; k++) { const a = runs.map(r => r.starAt[k]).filter(Boolean); if (a.length) console.log(`  ถึง ${k} ดาว: ${a.length} รอบ เฉลี่ยเทิร์น ${avg(a)}`); }
    for (let y = 0; y < 3; y++) { const a = runs.map(r => r.years[y]).filter(Boolean); if (a.length) console.log(`  ปี ${y + 1}: คะแนน ${avg(a.map(x => x.score)).toLocaleString('en-US')} อันดับเฉลี่ย ${(a.reduce((x, r) => x + r.place, 0) / a.length).toFixed(1)} กำไร ${avg(a.map(x => x.net)).toLocaleString('en-US')}`); }
  }
}
