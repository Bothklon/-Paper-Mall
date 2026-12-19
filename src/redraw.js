// วาดตึกตอนจบเทิร์นแบบเปลี่ยนเฉพาะจุดที่ต่าง ร้านทยอยเปลี่ยนเฟรมละไม่กี่ร้าน จอจึงไม่ค้างทีเดียวทั้งตึก
const PER_FRAME = 2;
const isSlot = n => n.classList.contains('slot'), hasSlots = n => [...n.children].some(isSlot);
const sameShop = (a, b) => isSlot(a) && isSlot(b) && ['uid', 'floor', 'slot'].every(k => a.dataset[k] === b.dataset[k]);

export function createRedraw(el, drawn = () => {}) {
  let left = [], timer = 0, styled = new Map(); // styled: ชิ้นที่เปลี่ยนแล้ว กับค่า style เดิมก่อนเติม --now
  const now = () => `${(performance.now() / 1000).toFixed(2)}s`; // วาดใหม่แล้วแอนิเมชันเดินต่อจากจังหวะเดิม
  const setStyle = (n, v) => (v === null ? n.removeAttribute('style') : n.setAttribute('style', v));
  const swap = ([old, next]) => {
    styled.delete(old); styled.set(next, next.getAttribute('style'));
    next.style.setProperty('--now', now()); old.replaceWith(next);
    return next;
  };
  const stop = () => { cancelAnimationFrame(timer); left = []; };
  function full(svg) {
    stop(); styled = new Map();
    el.style.setProperty('--now', now()); el.innerHTML = svg; drawn([el]);
  }
  // จับคู่ทีละชิ้น จำนวนชิ้นไม่เท่ากันคืน false ถ้าเป็นแค่ชั้นเดียว (เช่นร้านย้ายออก) เปลี่ยนทั้งชั้น
  function pairs(a, b, out) {
    const x = [...a.children], y = [...b.children];
    return x.length === y.length && x.every((n, i) => {
      if (n.isEqualNode(y[i])) return true;
      const inner = [];
      if (hasSlots(n) && hasSlots(y[i]) && n.getAttribute('transform') === y[i].getAttribute('transform') && pairs(n, y[i], inner)) out.push(...inner);
      else out.push([n, y[i]]);
      return true;
    });
  }
  function flow() {
    if (!left.length) return;
    drawn(left.splice(0, PER_FRAME).map(swap));
    timer = requestAnimationFrame(flow);
  }
  function patch(svg) {
    stop();
    for (const f of el.querySelectorAll('.float')) f.parentNode.remove();
    const next = el.cloneNode(false), list = [], keep = [...styled].map(([n, v]) => [n, v, n.getAttribute('style')]);
    next.innerHTML = svg;
    for (const [n, v] of keep) setStyle(n, v); // เทียบด้วย style เดิม แล้วคืนค่าก่อนจอวาด
    const ok = pairs(el, next, list);
    for (const [n, , v] of keep) setStyle(n, v);
    if (!ok) return full(svg);
    left = list.filter(p => sameShop(...p));
    drawn(list.filter(p => !sameShop(...p)).map(swap));
    timer = requestAnimationFrame(flow);
  }
  return { full, patch };
}
