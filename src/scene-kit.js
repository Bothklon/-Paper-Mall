// ชุดวาดกลางของฉากร้าน: แผ่นสี เส้นหมึก เงาตัดคม และกรอบหน้าร้าน 4 หมวด (W = 148 หนึ่งล็อก, 298 สองล็อก)
export const INK = '#231A14', GOLD = '#e8b84a', CREAM = '#FFFDF7';
export const f = (d, c, x = '') => `<path d="${d}" fill="${c}" ${x}/>`;                         // แผ่นสี
export const k = (d, c, w = 1.3) => `<path d="${d}" fill="${c}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`; // แผ่นสี + เส้นหมึก
export const l = (d, c = INK, w = 1.3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const sh = (d, o = .18) => `<path d="${d}" fill="${INK}" opacity="${o}"/>`;                // เงาตัดคม
export const at = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
let curLv = 0; // 0 = วาดทุกเลเวล, 1-3 = วาดเฉพาะชิ้นของเลเวลนั้นเพื่อลด DOM ที่ซ่อนไว้
export const setLevel = lv => { curLv = lv; };
export const g = (c, body) => {
  if (curLv) {
    if (/(?:^|\s)lv1(?:\s|$)/.test(c) && curLv !== 1) return '';
    if (/(?:^|\s)lv2(?:\s|$)/.test(c) && curLv < 2) return '';
    if (/(?:^|\s)lv3(?:\s|$)/.test(c) && curLv < 3) return '';
  }
  return `<g class="${c}">${body}</g>`;
};
export const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
export const m = (list, fn) => list.map(fn).join('');
export const R = (x, y, w, h) => `M${x} ${y}h${w}v${h}h-${w}z`;                                    // สี่เหลี่ยม
export const C = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0-${2 * r} 0z`; // วงกลม
export const T = (x, y, s, c, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${s}" font-weight="800" fill="${c}">${t}</text>`;
export const shelf = (x, y, w, c) => sh(R(x, y + 3, w, 3)) + k(R(x, y, w, 3), c, 1);

export const room = (wall, low, floor, seam, W = 148) => f(R(2, 3, W - 4, 85), wall) + f(R(2, 68, W - 4, 20), low) + f(R(2, 86, W - 4, 14), floor) + l(`M2 86h${W - 4}`, INK, 1)
  + l(W > 148 ? times(8, i => `M${20 + i * 37} 87l${+(i * 2.4 - 9).toFixed(1)} 13`) : 'M20 87L10 100M56 87l-5 13M92 87l3 13M128 87l9 13', seam, 1)
  + sh(`M2 28L10 34V82L2 90zM${W - 2} 28l-8 6v48l8 8z`, .14) + sh(R(2, 28, W - 4, 6), .16);
export const plant = (x, y) => at(x, y, 1, f('M0-8Q-9-12-7-20 0-18 0-8 0-21 7-22 9-13 0-8z', '#5f9a6b') + l('M0-8v-9', '#2f6a4a', 1) + k('M-5-8H5L3.500 0h-7z', '#c9744a', 1));
export const spot = x => f(`M${x - 4} 28h8l15 60h-38z`, '#ffe9a8', 'opacity=".34"') + f(`M${x - 2} 28h4l7 60h-18z`, '#fff6d4', 'opacity=".34"');
export const glass = (W = 148) => f('M98 34h7L81 84h-7zM109 34h3L88 84h-3z' + (W > 148 ? 'M232 34h9l-25 50h-9zM246 34h3l-25 50h-3z' : ''), '#fff', 'opacity=".2"');
// fit = บีบชื่อยาวให้พอดีป้าย
export const sign = (t, c, w, W = 148, fit = 0) => {
  const x = (W - w) / 2;
  return sh(R(x + 1, 5, w, 26), .3) + k(R(x, 2, w, 26), c) + g('lv3', l(R(x + 2, 4, w - 4, 22), GOLD, 1.8)) + `<text x="${W / 2}" y="${/[ุู]/.test(t) ? 21 : 23}" text-anchor="middle" class="shopsign"${fit ? ` textLength="${fit}" lengthAdjust="spacingAndGlyphs"` : ''}>${t}</text>`;
};
// อาหาร: กันสาดลายทาง
export const awning = (a, b, dot, W = 148) => {
  const n = Math.round((W - 4) / 12), u = (W - 4) / n, n1 = v => +v.toFixed(1), pick = (odd, fn) => times(n, i => i % 2 === odd ? fn(i) : '');
  const seg = i => `M${n1(2 + i * u)} 3h${n1(u)}v22q0 5-${n1(u / 2)} 5t-${n1(u / 2)}-5z`, dots = odd => pick(odd, i => C(n1(2 + (i + .5) * u), 24, 1.9));
  return sh(R(2, 30, W - 4, 5), .22) + k(pick(0, seg), a, 1) + k(pick(1, seg), b, 1) + f(R(2, 3, W - 4, 4), '#fff', 'opacity=".28"') + g('lv2', f(dots(0), dot) + f(dots(1), a)) + g('lv3', l(`M2 3h${W - 4}`, GOLD, 3));
};
export const posts = (c, W = 148) => k(R(1, 3, 4, 97) + R(W - 5, 3, 4, 97), c, 1) + g('lv3', l(`M3 32v66M${W - 3} 32v66`, GOLD, 1.4));
// แฟชั่น: กรอบกระจกใสกับโคมห้อย
export const lampFrame = (c, shade, xs = [28, 120], W = 148) => k(R(1, 3, 5, 97) + R(W - 6, 3, 5, 97), c, 1) + k(R(2, 2, W - 4, 12), c) + f(R(2, 3, W - 4, 3), '#fff', 'opacity=".22"') + g('lv3', l(`M3.500 16v82M${W - 3.5} 16v82M2 14h${W - 4}`, GOLD, 1.8))
  + l(m(xs, x => `M${x} 14v10`)) + g('lv1', k(m(xs, x => `M${x - 6} 31q0-7 6-7t6 7z`), '#f4ecd8', 1.1)) + g('lv2 lamp', k(m(xs, x => `M${x - 8} 32q0-8 8-8t8 8z`), shade, 1.1) + l(m(xs, x => `M${x - 5} 29l3-4M${x} 31v-6M${x + 5} 29l-3-4`), '#ffd9a0', 1.1) + f(m(xs, x => `M${x - 4} 32h8l-1 2h-6z`), '#fff3c4'));
// บันเทิง: กล่องไฟสี่เหลี่ยม
export const lightbox = (c, n, W = 148) => {
  const bulbs = (o, e) => times(Math.floor((W - 12) / 10), i => i % 2 === o ? C(14 + i * 10, 6.5, e) + C(14 + i * 10, 26.5, e) : '');
  return k(R(1, 3, 5, 97) + R(W - 6, 3, 5, 97), c, 1) + sh(R(2, 31, W - 4, 4), .25) + k(R(2, 2, W - 4, 29), c) + f(R(2, 3, W - 4, 2), '#fff', 'opacity=".2"') + g('lv1', f(bulbs(0, 1.6) + bulbs(1, 1.6), '#8f88a8'))
    + g('lv2', f(bulbs(0, 2), '#ffd75e') + f(bulbs(1, 2), n)) + g('lv3', l(`M3.500 34v64M${W - 3.5} 34v64M2 31h${W - 4}`, n, 2));
};
// ความรู้: กรอบไม้กับคานเรียบ
export const woodFrame = (c, dark, W = 148) => k(R(1, 3, 6, 97) + R(W - 7, 3, 6, 97), c, 1) + sh(R(2, 17, W - 4, 4), .2) + k(R(2, 3, W - 4, 14), c) + l(`M8 7h22M16 12h24M${W - 42} 8h30M${W - 34} 13h18M4 40v26M${W - 4} 52v30`, dark, 1) + k(`M7 17h9l-9 9zM${W - 7} 17h-9l9 9z`, dark, 1)
  + g('lv2', l(`M${W - 15} 17q3 8 0 13M${W - 9} 17q-2 5 1 9`, '#3f7a52', 1.3) + f(m([[W - 18, 23], [W - 16, 29], [W - 11, 25], [W - 20, 19], [W - 10, 19]], ([x, y]) => `M${x} ${y}q4-4 6 1-3 4-6-1z`), '#5f9a6b')) + g('lv3', l(`M2 17h${W - 4}M4 24v74M${W - 4} 24v74`, GOLD, 1.4));

export const smoke = (x, y, n = 3, c = '#fff6e6') => times(n, i => `<g transform="translate(${x + i * 8} ${y})"><path class="waft" style="--delay:${-i * .9}s" d="M0 0q-5-5 0-10t0-10q5 5 1.500 10T3 0z" fill="${c}" stroke="${INK}" stroke-opacity=".35" stroke-width=".7"/></g>`);
// นีออนไม่ใช้ blur: เส้นหมึกหนารองพื้น + เส้นสี + ไส้ขาว
export const neon = (d, c) => l(d, '#3a2233', 4.4) + g('neon', l(d, c, 2.6) + l(d, '#fff8e8', .8));
export const badge = (x, d) => `<g class="neonlogo" transform="translate(${x} 14)"><circle r="10.500" fill="#3a2233" stroke="${GOLD}" stroke-width="1.600"/>${d}</g>`;
