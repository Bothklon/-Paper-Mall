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
// เลือกกิจกรรมที่คุ้มที่สุดตอนนี้: GP ที่ได้เพิ่ม + ค่าเรตติ้งและ Fever - ค่าจอง
function bestEvent(s) {
  const gp = id => { const g = { ...s, event: id }, t = E.traffic(g), fx = E.eventFx(g); return g.shops.reduce((n, x) => n + E.gpOf(g, x, t), 0) * (1 + (s.fever < 100 ? (fx.fever || 0) / 100 : 0)) + (fx.rating || 0) * Math.max(0, 90 - s.rating) * 40 - (id ? E.eventCost(s, id) : 0); };
  const best = E.data.events.atrium.filter(e => !E.eventBlock(s, e.id)).map(e => [e.id, gp(e.id)]).sort((a, b) => b[1] - a[1])[0];
  return best && best[1] > gp(null) ? best[0] : null;
}
// รับร้านจากรายชื่อ วางจุดที่ดีที่สุด แล้วเปลี่ยนร้านที่ไม่เข้าพวกออก
function settle(s) {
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
}
// ร้านที่ปลดล็อกแล้วและพาไปใกล้คอมโบใหม่ที่สุด ไว้ส่งเทียบเชิญ (ตัวที่ขาดต้องปลดล็อกครบแล้วด้วย)
function bestInvite(s) {
  const on = E.activeCombos(s).map(a => a.combo);
  return s.unlockedShops.filter(id => !E.inviteBlock(s, id) && !s.shops.some(x => x.id === id))
    .flatMap(id => E.comboHints(s, id).filter(h => h.left < 2 && !on.includes(h.combo) && h.combo.shops.every(i => s.unlockedShops.includes(i))).map(h => ({ id, n: h.left * 2 + h.swap })))
    .sort((a, b) => a.n - b.n)[0]?.id;
}
function smart(s, event = 'best', reserve = 5000) {
  settle(s);
  // ยังไม่มีคอมโบเลย: จ้างนายหน้าหาตัวที่ขาด เดือนละไม่เกิน 2 ครั้ง / เงินเหลือ: เชิญร้านที่ต่อคอมโบใหม่
  while (!E.activeCombos(s).length && s.refreshCountThisMonth < 2 && s.cash > E.scoutCost(s) * 2 + reserve && E.scout(s).ok) settle(s);
  const guest = bestInvite(s);
  if (guest && s.cash > E.inviteCost(s, guest) + reserve && E.invite(s, guest).ok) { tally.invites++; settle(s); }
  for (const x of s.shops) for (const p of E.troubles(s, x)) if (p.kind !== 'price' && p.from && s.cash > 3500) E.installFix(s, x.uid, p.kind);
  for (const key of WANT) {
    const it = E.catalog(s).find(x => x.key === key);
    if (!it || it.done || it.lock) continue;
    if (s.cash < it.cost + reserve) break;
    E.buy(s, key);
  }
  // อัปร้านที่เป็นเงื่อนไขปลดล็อกแบรนด์ก่อน แล้วค่อยอัปที่เหลือ
  for (const x of s.shops) if (E.data.shops.some(d => d.unlock?.shopIds?.includes(x.id) && x.level < d.unlock.level && s.star >= d.unlock.minStar && !s.unlockedShops.includes(d.id)) && s.cash > E.levelCost(x) + reserve) E.levelUp(s, x.uid);
  for (const x of s.shops) if (x.level < 3 && s.cash > E.levelCost(x) + reserve + 10000) E.levelUp(s, x.uid);
  if (!calendar(s.turn).late && s.cash > 9000) { const id = event === 'best' ? bestEvent(s) : event; if (id) E.bookEvent(s, id); }
  if (s.fever >= 100) E.useFever(s);
}
// เล่นตามมีตามเกิด: รับทุกร้าน ซื้อของเมื่อเงินเหลือ / blind วางที่ว่างแรกเสมอ / casual ทำตามป้ายใบ้คอมโบในหน้ารับร้าน ถ้าเต็มจะเปลี่ยนร้านเฉพาะตอนครบชุดพอดี
// learner เหมือน casual แต่ผ่านปีแรกแล้วยังไม่มีคอมโบเลย จะยอมเปลี่ยนร้านตามป้ายแม้ยังไม่ครบชุด
function casual(s, hints = true, learn = false) {
  for (const id of [...s.tray]) {
    const tips = hints ? E.comboHints(s, id) : [], done = tips.find(h => h.swap && (h.left === 0 || (learn && s.turn > 24 && !E.activeCombos(s).length))), old = done && E.byUid(s, done.out.find(u => E.S[E.byUid(s, u).id].size === E.S[id].size));
    if (old && !tips.some(h => !h.swap) && s.rating > 25) { E.evict(s, old.uid); E.place(s, id, old.floor, old.slot); continue; }
    const tip = tips.find(h => !h.swap), all = spots(s, id), p = (tip && all.find(([f]) => f === tip.floor)) || all[0];
    if (p) E.place(s, id, ...p);
  }
  const it = E.catalog(s).find(x => !x.done && !x.lock && s.cash > x.cost + 6000);
  if (it) E.buy(s, it.key);
  if (s.fever >= 100) E.useFever(s);
}
export const BOTS = { idle: () => {}, blind: s => casual(s, false), casual: s => casual(s), learner: s => casual(s, true, true), smart: s => smart(s), careful: s => smart(s, 'best', 5000 + E.upkeepOf(s, undefined, Math.max(2, s.star))) };
// smart ใช้เงินเกือบหมดตลอด ส่วน careful กันเงินไว้เท่าค่าดูแลตึก 1 เดือนก่อนซื้อของ
// บอตเก่งที่จองกิจกรรมเดิมตลอดเกม ไว้เทียบว่าเลือกงานมีผลจริงไหม
export const EVENT_BOTS = Object.fromEntries([null, ...E.data.events.atrium.map(e => e.id)].map(id => [id || 'ไม่จอง', s => smart(s, id)]));
export const tally = { dramas: {}, calm: 0, invites: 0 }; // นับเรื่องวุ่นที่เกิด ไว้ดูว่ากระจายดีไหม
export function play(bot, seed, max = 72) {
  const s = E.newGame({ seed }), starAt = {}, years = [];
  while (!s.ended && s.turn <= max) {
    (typeof bot === 'function' ? bot : BOTS[bot])(s);
    if (s.ended) break;
    const r = E.endTurn(s);
    if (!r.ok) throw new Error(r.why);
    if (r.starUp) starAt[r.starUp] = r.turn;
    if (r.year) years.push(r.year);
    if (s.drama) { // สายเก่งจ่ายทางที่ดีที่สุดที่ยังเหลือเงินหมุน สายชิลเลือกทางกลาง ถ้าเงินไม่พอเลือกทางฟรี
      const list = E.dramaView(s).choices, easy = ['idle', 'blind', 'casual', 'learner'].includes(bot), at = easy ? 1 : s.cash > 3000 ? list.findIndex(c => c.cost <= s.cash - 3000) : 1;
      tally.dramas[s.drama] = (tally.dramas[s.drama] || 0) + 1;
      const r = E.chooseDrama(s, list[at].poor ? list.findLastIndex(c => !c.cost) : at);
      if (!r.ok) throw new Error(r.why);
    } else if (!calendar(r.turn).late && !s.ended) tally.calm++;
    for (const k of ['cash', 'rating', 'fever']) if (!Number.isFinite(s[k])) throw new Error(`${k} เพี้ยนที่เทิร์น ${r.turn}`);
  }
  return { s, starAt, years };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = Number(process.argv[2]) || 200, avg = a => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0), mid = a => [...a].sort((x, y) => x - y)[a.length >> 1];
  const list = process.argv[3] === 'events' ? EVENT_BOTS : BOTS; // node tools/sim.mjs 200 events = เทียบการจองกิจกรรม
  for (const bot of Object.keys(list)) {
    const runs = Array.from({ length: n }, (_, i) => play(list === BOTS ? bot : list[bot], i * 7919 + 1)), stars = [0, 0, 0, 0, 0, 0];
    runs.forEach(r => stars[r.s.star]++);
    console.log(`\n[${bot}] ${n} รอบ | ชนะ ${Math.round(runs.filter(r => r.s.ended?.win).length / n * 100)}% | ดาว 1-5: ${stars.slice(1).join('/')} | เงินจบ ${avg(runs.map(r => r.s.cash)).toLocaleString('en-US')} | กลาง ${mid(runs.map(r => r.s.cash)).toLocaleString('en-US')} | เรตติ้ง ${avg(runs.map(r => r.s.rating))} | เทิร์นจบ ${avg(runs.map(r => r.s.turn - 1))}`);
    for (let k = 2; k <= 5; k++) { const a = runs.map(r => r.starAt[k]).filter(Boolean); if (a.length) console.log(`  ถึง ${k} ดาว: ${a.length} รอบ เฉลี่ยเทิร์น ${avg(a)}`); }
    for (let y = 0; y < 3; y++) { const a = runs.map(r => r.years[y]).filter(Boolean); if (a.length) console.log(`  ปี ${y + 1}: คะแนน ${avg(a.map(x => x.score)).toLocaleString('en-US')} อันดับเฉลี่ย ${(a.reduce((x, r) => x + r.place, 0) / a.length).toFixed(1)} ที่ 1 ${Math.round(a.filter(x => x.place === 1).length / a.length * 100)}% กำไร ${avg(a.map(x => x.net)).toLocaleString('en-US')}`); }
  }
}
