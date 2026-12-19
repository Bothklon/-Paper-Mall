// นาฬิกาเดินเวลาอัตโนมัติ: เก็บแค่ความเร็ว สถานะพัก และเกจ ไม่แตะหน้าจอและไม่รู้กติกาเกม
export const SECONDS = { 1: 7, 2: 3.5 }; // วินาทีต่อ 1 เทิร์น (ครึ่งเดือน)
export const SPEED_KEY = 'paper-mall.speed';
const MAX_STEP = .25; // เครื่องค้างหรือเพิ่งกลับจากพับจอ เวลาต้องไม่กระโดด
const SETTLE = 1.2; // เดินความเร็วนี้นานพอ ถึงนับว่าเป็นความเร็วที่ชอบ (แค่กดผ่านไปหาปุ่มพักไม่นับ)

export function createClock({ get = () => null, set = () => {} } = {}) {
  let pref = get(SPEED_KEY) === '2' ? 2 : 1, first = pref, armed = false, ran = 0, chosen = false;
  const c = {
    speed: 0, progress: 0, autoPaused: false,
    get manualPaused() { return c.speed === 0; },
    get running() { return c.speed > 0 && !c.autoPaused; },
    get favorite() { return pref; },
    // เกมใหม่หรือโหลดเซฟ: พักไว้ก่อน เกจเริ่มที่ 0 / waitFirstShop = วางร้านแรกเสร็จแล้วเดินเอง
    reset(waitFirstShop = false) { c.speed = 0; c.progress = 0; ran = 0; armed = waitFirstShop; },
    // กดวน: พัก → ความเร็วที่ชอบ → อีกความเร็ว → พัก
    press() {
      armed = false; chosen = true; ran = 0;
      if (!c.speed) c.speed = first = pref;
      else c.speed = c.speed === first ? 3 - first : 0;
      return c.speed;
    },
    shopPlaced() {
      if (!armed) return false;
      armed = false; chosen = false; c.speed = first = 1;
      return true;
    },
    // blocked = ระบบพักชั่วคราว เกจค้างที่เดิม / hold = เกจเต็มแล้วให้รอก่อน / คืน true เมื่อถึงเวลาจบเทิร์น
    tick(seconds, blocked = false, hold = false) {
      c.autoPaused = !!blocked;
      if (!c.running) return false;
      const dt = Math.min(MAX_STEP, Math.max(0, seconds || 0));
      c.progress = Math.min(1, c.progress + dt / SECONDS[c.speed]);
      ran += dt;
      if (chosen && ran >= SETTLE && pref !== c.speed) { pref = c.speed; set(SPEED_KEY, String(pref)); }
      if (c.progress < 1 - 1e-9 || hold) return false;
      c.progress = 0;
      return true;
    },
  };
  return c;
}
