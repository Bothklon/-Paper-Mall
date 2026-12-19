// คุมจังหวะภาพเคลื่อนไหว: เครื่องไหวเล่นลื่นตามเดิม เครื่องไม่ไหวขยับทีละจังหวะแบบสต็อปโมชัน เครื่องจะได้ว่างไปรับการกด
export const SLOW = 24; // มิลลิวินาทีต่อเฟรม ช้ากว่านี้ (ต่ำกว่าราว 42 เฟรม) ถือว่าไม่ไหว
const WINDOW = 30, NEED = 2, FASTEST = 83, SLOWEST = 200;
export const gapFor = cost => Math.min(SLOWEST, Math.max(FASTEST, cost * 2.5)); // วาด 1 ส่วน ว่าง 1.5 ส่วน
export function createJudge() { // ใช้ค่ากลางของ 30 เฟรม ต้องช้าติดกัน 2 ช่วง สะดุดครั้งเดียวไม่นับ
  let list = [], bad = 0;
  return {
    reset() { list = []; bad = 0; },
    add(ms) {
      list.push(ms);
      if (list.length < WINDOW) return false;
      const mid = list.sort((a, b) => a - b)[WINDOW >> 1]; list = [];
      bad = mid > SLOW ? bad + 1 : 0;
      return bad >= NEED;
    },
  };
}
export function createPace(root, busy = () => false) {
  const judge = createJudge();
  let list = [], slow = false, last = 0, step = 0, cost = 0, stepped = false;
  // รับภาพที่เพิ่งวาดใหม่เข้ามาคุม และปล่อยภาพที่ถูกถอดออกไปแล้ว
  const adopt = (nodes = [root]) => {
    if (!slow) return;
    list = list.filter(a => a.effect?.target?.isConnected);
    const had = new Set(list);
    for (const n of nodes) for (const a of n.getAnimations({ subtree: true })) if (!had.has(a) && a.effect?.getTiming().iterations === Infinity) { a.pause(); list.push(a); }
  };
  const frame = now => {
    requestAnimationFrame(frame);
    const dt = now - last; last = now;
    if (document.hidden || busy() || dt > 1000) { judge.reset(); step = now; stepped = false; return; }
    if (!slow) { if (judge.add(dt)) { slow = true; root.dataset.pace = 'slow'; step = now; adopt(); } return; }
    if (stepped) { cost = cost ? cost * .7 + dt * .3 : dt; stepped = false; }
    const gone = now - step;
    if (gone < gapFor(cost)) return;
    for (const a of list) a.currentTime += gone;
    step = now; stepped = true;
  };
  if (root.getAnimations) requestAnimationFrame(frame);
  return { adopt, get slow() { return slow; } };
}
