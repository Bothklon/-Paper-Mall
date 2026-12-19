// ฉากร้าน v0.2 (Gold Standard) กรอบ 148x102 = 1.45:1 ลำดับวาด: ผนัง > เจ้าของ+เคาน์เตอร์ > ลูกค้า+กรอบหน้าร้าน
// ทุกเลเวลอยู่ในฉากเดียว ซ่อน/แสดงด้วย data-lv ใน motion.css (.lv1 = เฉพาะเลเวล 1, .lv2 = 2 ขึ้นไป, .lv3 = 3)
import { person, OWNERS } from './art.js';

export const CELL = { w: 148, h: 102 };
const INK = '#231A14', GOLD = '#e8b84a', CREAM = '#FFFDF7';
const f = (d, c, x = '') => `<path d="${d}" fill="${c}" ${x}/>`;                         // แผ่นสี
const k = (d, c, w = 1.3) => `<path d="${d}" fill="${c}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`; // แผ่นสี + เส้นหมึก
const l = (d, c = INK, w = 1.3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const sh = (d, o = .18) => `<path d="${d}" fill="${INK}" opacity="${o}"/>`;                // เงาตัดคม
const at = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
const g = (c, body) => `<g class="${c}">${body}</g>`;
const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');

// ตัวละคร: จุด 0,0 ของกลุ่ม .who อยู่กึ่งกลางเท้า จึงโยกจากพื้นเสมอ
const who = (look, mood, x, y, s, seed, cls) => {
  const delay = -(.2 + seed * .77 % 2.3).toFixed(2), vary = ((seed * .37 % .6) - .3).toFixed(2);
  return `<g transform="translate(${x} ${y}) scale(${s})"><g class="who ${cls}" style="--delay:${delay}s;--vary:${vary}s;--u:${(1.3 / s).toFixed(2)}px"><g transform="translate(-50 -170)">${person(look, mood)}</g></g></g>`;
};
const room = (wall, low, floor, seam) => f('M2 3h144v85H2z', wall) + f('M2 68h144v20H2z', low) + f('M2 86h144v14H2z', floor) + l('M2 86h144', INK, 1)
  + l('M20 87L10 100M56 87l-5 13M92 87l3 13M128 87l9 13', seam, 1) + sh('M2 28L10 34V82L2 90zM146 28l-8 6v48l8 8z', .14) + sh('M2 28h144v6H2z', .16);
const plant = (x, y) => at(x, y, 1, f('M0-8Q-9-12-7-20 0-18 0-8 0-21 7-22 9-13 0-8z', '#5f9a6b') + l('M0-8v-9', '#2f6a4a', 1) + k('M-5-8H5L3.500 0h-7z', '#c9744a', 1));
const spot = x => f(`M${x - 4} 28h8l15 60h-38z`, '#ffe9a8', 'opacity=".34"') + f(`M${x - 2} 28h4l7 60h-18z`, '#fff6d4', 'opacity=".34"');
const glass = f('M98 34h7L81 84h-7zM109 34h3L88 84h-3z', '#fff', 'opacity=".2"');
const sign = (t, c, w) => {
  const x = 74 - w / 2;
  return sh(`M${x + 1} 5h${w}v26h-${w}z`, .3) + k(`M${x} 2h${w}v26h-${w}z`, c) + g('lv3', l(`M${x + 2} 4h${w - 4}v22h-${w - 4}z`, GOLD, 1.8)) + `<text x="74" y="${/[ุู]/.test(t) ? 21 : 23}" text-anchor="middle" class="shopsign">${t}</text>`;
};
const awning = (a, b, dot) => {
  const seg = i => `M${2 + i * 12} 3h12v22q0 5-6 5t-6-5z`;
  return sh('M2 30h144v5H2z', .22) + times(12, i => k(seg(i), i % 2 ? b : a, 1)) + f('M2 3h144v4H2z', '#fff', 'opacity=".28"')
    + g('lv2', times(12, i => `<circle cx="${8 + i * 12}" cy="24" r="1.900" fill="${i % 2 ? a : dot}"/>`)) + g('lv3', l('M2 3h144', GOLD, 3));
};
const posts = c => k('M1 3h4v97H1zM143 3h4v97h-4z', c, 1) + g('lv3', l('M3 32v66M145 32v66', GOLD, 1.4));
const smoke = (x, y, n = 3, c = '#fff6e6') => times(n, i => `<g transform="translate(${x + i * 8} ${y})"><path class="waft" style="--delay:${-i * .9}s" d="M0 0q-5-5 0-10t0-10q5 5 1.500 10T3 0z" fill="${c}" stroke="${INK}" stroke-opacity=".35" stroke-width=".7"/></g>`);

const SCENES = {
  cafe: {
    sign: 'คาเฟ่', signW: 70, color: '#8f4a2b',
    back: () => room('#dfc7a6', '#b59473', '#e9d8ba', '#c9b08a') + l('M14 69v16M32 69v16M50 69v16M68 69v16M86 69v16M104 69v16M122 69v16', '#9c7b5b', 1)
      + sh('M80 38h60v30H80z') + k('M78 35h60v30H78z', '#a87345') + f('M81 38h54v24H81z', '#2f3b38')
      + f('M86 43h10v6q0 4-4 4h-2q-4 0-4-4z', CREAM) + l('M96 45q4 0 0 5', CREAM, 1.3) + l('M103 43h17M103 48h13M103 53h16M86 58h34', '#cfd8cb', 1.500) + l('M126 43h5M126 48h5M126 53h5M126 58h5', '#ffc845', 1.700)
      + g('lv2', sh('M98 82h42v3H98z') + k('M98 79h42v3H98z', '#8a5a3c', 1) + [100, 110, 120, 130].map((x, i) => k(`M${x} 70l1-2h6l1 2v9h-8z`, i % 2 ? '#c98a4f' : '#7b4b30', 1) + f(`M${x + 2} 73h4v3h-4z`, '#f6ead2')).join(''))
      + g('lv3', k('M8 38h10v13H8z', GOLD, 1) + f('M10 40h6v9h-6z', '#f6ead2') + f('M11 43h4v4h-4z', '#8f4a2b') + spot(58)),
    mid: () => sh('M6 92h70v4H6z', .25) + k('M6 66h62q9 0 9 9v18H6z', '#4f8079') + sh('M6 66h71v6H6z', .25) + l('M16 75v16M27 75v16M38 75v16M49 75v16M60 75v16', '#376058', 1.500) + f('M6 90h71v3H6z', '#2e524c') + k('M4 62h71q4 0 4 3t-4 3H4z', '#d9a26a')
      // เครื่องชงกาแฟ
      + k('M42 41h31v6H42z', '#f4ecd8', 1.2) + k('M43 47h29v15H43z', '#d9513d') + f('M45 49h25v3H45z', '#f08a6b') + sh('M66 47h6v15h-6z', .2) + k('M47 53h21v9H47z', '#3c4446', 1) + l('M51 53v3M64 53v3', '#dfe5e2', 3) + k('M48.500 57.500h5V62h-5zM61.500 57.500h5V62h-5z', CREAM, .9) + `<circle cx="57.500" cy="50.500" r="2" fill="${CREAM}" stroke="${INK}" stroke-width=".8"/>`
      + k('M45 37h5v4h-5zM52 37h5v4h-5zM59 37h5v4h-5z', CREAM, .9)
      + g('lv2', plant(9, 63) + k('M35 53h6v9h-6z', '#7b4b30', 1) + k('M34.500 50h7v3h-7z', '#e8d3ab', 1)) + g('lv3', '<g transform="translate(11 0)">' + k('M17 75h42v13H17z', '#f9e7b6', 1.2) + l('M17 81.500h42', '#8a5a3c', 1.500) + f('M20 81q4-6 8 0zM31 81q4-6 8 0zM43 81v-4h9v4z', '#c9803f') + f('M21 87v-3h9v3zM34 87q4-5 8 0zM46 87v-3h9v3z', '#a85a3a') + f('M50 75h4l-6 13h-4z', '#fff', 'opacity=".45"') + '</g>'),
    fx: () => smoke(50, 36, 2),
    front: () => posts('#8a5a3c') + awning('#d9653f', '#fff1d6', '#ffc845') + g('lv2', k('M7 100l2.500-16h12L24 100z', '#8a5a3c', 1) + f('M11.500 86h8l1.500 11H10z', '#2f3b38') + l('M13 89.500h5M12.500 93h6', '#ffc845', 1.2))
      + g('lv3', badge(20, neon('M-5-4h8v4q0 4-4 4t-4-4zM3-2q4 0 0 3.500', '#ff9d5c'))),
  },
  bbq: {
    sign: 'หมูกระทะ', signW: 92, color: '#8c2f25',
    back: () => room('#dbb799', '#a2604d', '#c9b49a', '#a38d74') + l('M2 74h144M2 80h144', '#8a4d3d', 1) + l('M14 68v6M38 68v6M86 68v6M110 68v6M134 68v6M26 74v6M74 74v6M98 74v6M122 74v6', '#8a4d3d', 1)
      + sh('M102 38h34v21h-34z') + k('M100 36h34v20h-34z', '#f3c64f') + l('M102.500 38.500h29v15h-29z', '#b5382b', 1.1) + `<text x="117" y="50" text-anchor="middle" font-size="8.400" font-weight="800" fill="#a32d22">บุฟเฟต์</text>`
      // ปล่องดูดควัน
      + sh('M44 52h48v4H44z') + k('M60 3h17v30H60z', '#8d989a') + sh('M71 3h6v30h-6z') + l('M60 31h17', INK, 1) + k('M60 33h17l14 14v5H46v-5z', '#b8c1c0') + sh('M71 33h6l14 14v5H77z') + f('M50 46l11-11h4L55 46z', '#e6ecea') + l('M46 47h45', INK, 1)
      + g('lv2', '<g transform="translate(100 22)">' + sh('M2 47h34v3H2z') + k('M2 44h34v3H2z', '#7d4a2d', 1) + f('M9 40h11v4H9z', '#e57968') + f('M9 41.200h11v1.200H9z', '#ffd9cc') + f('M23 44q0-6 5-5 6 0 5 5z', '#6fa35a') + '</g>')
      + g('lv3', spot(64)),
    mid: () => sh('M5 93h72v4H5z', .25) + k('M7 68h67l-4 25H11z', '#7a4a33') + sh('M7 68h67l-1 6H8z', .28) + l('M9 80h63M10 86h61', '#55301f', 1.200) + k('M4 64h73v5H4z', '#c98a4f')
      // เตาถ่านกับกระทะโดมฝังกลางโต๊ะ
      + k('M46 66h31l-4 20H50z', '#c9693f') + sh('M69 66h8l-4 20h-7z', .2) + k('M55 74h13v7H55z', '#3a211a', 1) + f('M56 81q0-5 3-6 1 3 3 0 4 1 5 6z', '#ffb13d') + f('M59 81q1-4 3-3 3 0 2 3z', '#fff0a8')
      + k('M41 60h41l-5 7H46z', '#6f787a') + f('M44 61h35l-1 2H45z', '#f1d69a') + k('M47 61Q51 48 61.500 48T76 61z', '#aab3b3') + sh('M66 49q8 3 10 12h-6q0-8-4-12z', .22)
      + l('M53 57l5-3M59 52l6 0M65 57l6 1', '#b5382b', 4.600) + l('M53 57l5-3M59 52l6 0M65 57l6 1', '#f08b78', 3) + l('M54 56l3-1.500M60 51.500h4M66 56.500l4 .7', '#ffe0d4', .9)
      + g('lv2', k('M35 57h4v7h-4z', '#b5382b', .9) + k('M36 54h2v3h-2z', CREAM, .7)) + g('lv3', k('M6 60h15l-2 4H8z', CREAM, .9) + l('M9 59h9', '#e57968', 3) + k('M11 73h28v14H11z', '#f3c64f', 1) + f('M16 84q0-8 9-8t9 8z', '#f3a08c') + f('M17 79l2-4 4 2zM33 79l-2-4-4 2z', '#d9705f') + k('M21.500 80h7v3.500h-7z', '#ffd2c4', .8) + `<circle cx="20" cy="79.800" r=".8"/><circle cx="30" cy="79.800" r=".8"/>`),
    fx: () => at(51, 50, 1.25, smoke(0, 0, 3)),
    front: () => posts('#6d3325') + awning('#b5382b', '#f3c64f', '#fff1d6')
      + g('lv2', [93, 139].map(x => l(`M${x} 29v5`) + k(`M${x - 3} 34h6q3 5 0 10h-6q-3-5 0-10z`, '#d9402f', 1) + l(`M${x} 34v10`, '#f7a24d', 1.500) + l(`M${x} 44v4`, GOLD, 1.500)).join('')) + g('lv3', badge(14.5, neon('M-6-1q0-4 6-4 6 0 6 4 0 6-6 6-6 0-6-6zM-5-3l-1-3 3 1M5-3l1-3-3 1M-2 1h4', '#ff8fa0'))),
  },
  clothes: {
    sign: 'เสื้อผ้า', signW: 76, color: '#7d3159', hates: true,
    back: () => room('#e3ccd2', '#cdaebb', '#ecdfd2', '#cdb9ac') + l('M20 34v34M38 34v34M56 34v34M74 34v34M92 34v34M110 34v34M128 34v34', '#d8bcc5', 2)
      // ราวแขวน
      + l('M82 88V39h58v49', INK, 4) + l('M82 88V39h58v49', '#d9b05a', 2)
      + [['#6f9fb5', 88], ['#e8c15a', 99], ['#c2587f', 110], ['#f4ecd8', 121], ['#5f8f7a', 132]].map(([c, x], i) => l(`M${x} 39v3`, INK, 1) + (i % 2 ? k(`M${x - 2} 42h4l5 4-2 5-2-1v14h-6V50l-2 1-2-5z`, c, 1) : k(`M${x - 2} 42h4l1 8 4 19h-14l4-19z`, c, 1)) + sh(`M${x + 1} 43h1l1 7 2 14h-4z`, .15)).join('')
      + g('lv2', sh('M36 47h18v3H36zM36 60h18v3H36z') + k('M36 44h18v3H36zM36 57h18v3H36z', '#a9776a', 1) + f('M38 41h14v3H38zM39 54h13v3H39z', '#6f9fb5') + f('M39 38h12v3H39zM38 51h13v3H38z', '#f2b7c4') + f('M39 48.500h11V51H39z', '#e8c15a'))
      + g('lv3', k('M7 40q0-6 5-6t5 6v25H7z', GOLD, 1) + f('M9 41q0-5 3-5t3 5v22H9z', '#d9eef0') + f('M10 55l4-9v4l-4 9z', '#fff') + spot(65)),
    mid: () => k('M54 91h22v5H54z', '#f6ead2', 1.1) + sh('M54 94h22v2H54z')
      // หุ่นโชว์ (แขนกุดไม่มีหน้า จึงไม่สับสนกับลูกค้า)
      + l('M65 91V78', INK, 3.400) + l('M65 91V78', GOLD, 1.600) + `<ellipse cx="65" cy="40" rx="4.600" ry="5.600" fill="#f3dfc4" stroke="${INK}" stroke-width="1.200"/>` + k('M63 45h4v4h-4z', '#e2c8a6', 1)
      + k('M59 49q6-2 12 0l3 6-4 3-1 4q6 8 6 18-10 4-20 0 0-10 6-18l-1-4-4-3z', '#b5487a') + sh('M67 48l4 1 3 6-4 3-1 4q6 8 6 18l-5 1.500Q71 66 67 60z', .2) + l('M60.500 62h9', GOLD, 2.200) + f('M63 48.500l2 4 2-4z', '#f3dfc4')
      + sh('M6 94h44v3H6z', .25) + k('M5 70h38q8 0 8 8 0 10-6 16H9Q5 84 5 70z', '#f6ead2') + sh('M5 70h38q8 0 8 6H5.500z', .22) + l('M16 78q0 9 2 15M27 78v15M38 78q0 9-2 15', '#cfa9b4', 1.500) + l('M8 92h37', GOLD, 2.400) + k('M3 65h45q5 0 5 3t-5 3H3z', '#c9829f')
      + k('M37 58h10v7H37z', '#e58aa0', 1) + l('M39.500 58q2.500-5 5 0', INK, 1.100) + g('lv2', plant(9, 66)) + g('lv3', f('M54 97l22 0 8 3H48z', '#a83a5f') + l('M53 91h24', GOLD, 1.600)),
    fx: () => '',
    front: () => k('M1 3h5v97H1zM142 3h5v97h-5z', '#7d3159', 1) + k('M2 2h144v12H2z', '#7d3159') + f('M2 3h144v3H2z', '#fff', 'opacity=".22"') + g('lv3', l('M3.500 16v82M144.500 16v82M2 14h144', GOLD, 1.800))
      + [28, 120].map(x => l(`M${x} 14v10`) + g('lv1', k(`M${x - 6} 31q0-7 6-7t6 7z`, '#f4ecd8', 1.100)) + g('lv2 lamp', k(`M${x - 8} 32q0-8 8-8t8 8z`, '#b5487a', 1.100) + l(`M${x - 5} 29l3-4M${x} 31v-6M${x + 5} 29l-3-4`, '#ffd9a0', 1.100) + f(`M${x - 4} 32h8l-1 2h-6z`, '#fff3c4'))).join('')
      + g('lv3', badge(14, neon('M-6 4l6-5 6 5zM0-1v-2q3 0 2-3', '#ff8fc0'))),
  },
};
// นีออนไม่ใช้ blur: เส้นหมึกหนารองพื้น + เส้นสี + ไส้ขาว
function neon(d, c) { return l(d, '#3a2233', 4.400) + g('neon', l(d, c, 2.600) + l(d, '#fff8e8', .8)); }

const badge = (x, d) => `<g class="neonlogo" transform="translate(${x} 14)"><circle r="10.500" fill="#3a2233" stroke="${GOLD}" stroke-width="1.600"/>${d}</g>`;
export const hasScene = id => id in SCENES;
/* opt: level 1-3 · mood main|happy|angry|sleepy · guests = รายการชุดลูกค้า 0-3 · uid ใช้เหลื่อมจังหวะ · smell = กำลังโดนกลิ่นกวน */
export function shopScene(id, { level = 1, mood = 'main', guests = [], uid = 1, smell = false } = {}) {
  const c = SCENES[id], state = { happy: 'bounce', angry: 'annoyed', sleepy: 'quiet' }[mood] || 'idle';
  return `<g class="shop ${state}" data-shop="${id}" data-lv="${level}">
<g class="layer-back">${c.back()}</g>
<g class="layer-mid">${who(OWNERS[id], mood, 24, 91, .36, uid, 'owner')}${c.mid()}</g>
<g class="layer-front">${c.fx()}${glass}${guests.slice(0, 3).map((p, i) => who(p, mood === 'happy' ? 'happy' : 'main', 86 + i * 23, 99 + i % 2, .335, uid * 3 + i + 1, 'guest')).join('')}${smell ? g('stink', at(8, 82, 1.5, smoke(0, 0, 3, '#c2ad4e')) + at(58, 58, 1.5, smoke(0, 0, 2, '#c2ad4e'))) : ''}${c.front()}${sign(c.sign, c.color, c.signW)}${mood === 'sleepy' ? '<text class="zz" x="40" y="46" font-size="13" font-weight="800" fill="#3c5f86" stroke="#fffdf7" stroke-width="3" paint-order="stroke">z z</text>' : ''}</g></g>`;
}

// ---------- ชิ้นส่วนบรรยากาศ ----------
export const cloud = (x, y, i = 0) => `<g transform="translate(${x} ${y})"><path class="cloud" style="--delay:${-i * 13}s;--dur:${40 + i * 7 % 21}s" d="M0 0q4-20 24-16 12-22 34-8 22-2 20 24z" fill="#fffdf7"/></g>`;
export const busArt = y => `<g transform="translate(0 ${y})"><g class="bus"><path d="M0 0h74q6 0 6 6v20H0z" fill="#d9513d" stroke="${INK}" stroke-width="1.500"/><path d="M5 5h12v9H5zM21 5h12v9H21zM37 5h12v9H37zM57 5h19v12H57z" fill="#d9eef0" stroke="${INK}"/><path d="M0 19h80v3H0z" fill="#ffc845"/><circle cx="17" cy="27" r="6" fill="${INK}"/><circle cx="62" cy="27" r="6" fill="${INK}"/><circle cx="17" cy="27" r="2.200" fill="#cfd6d4"/><circle cx="62" cy="27" r="2.200" fill="#cfd6d4"/></g></g>`;
export const comboStar = (x, y) => `<g transform="translate(${x} ${y})"><g class="combostar"><path d="M0-9l2.700 5.600 6.200.800-4.500 4.300 1.100 6.200L0 5l-5.500 2.900 1.100-6.200-4.500-4.300 6.200-.8z" fill="#ffc845" stroke="#7a450c" stroke-width="1.500" stroke-linejoin="round"/></g></g>`;
// บันไดเลื่อนกรอบ 44x70: state ok | broken | none, ขั้นเลื่อนพอดี 1 ช่วง (8,-10) แล้ววนจึงไร้รอยต่อ; uid ต้องไม่ซ้ำในหน้า
export function escalator(state, uid) {
  const steps = times(9, i => `<path d="M${-8 + i * 8} ${76 - i * 10}h8v-10" fill="none" stroke="#e9f0ee" stroke-width="2.200"/>`);
  return `<g class="escalator ${state}"><clipPath id="esc-${uid}"><path d="M2 69V56L34 16h10v14L12 69z"/></clipPath>${k('M2 69V56L34 16h10v14L12 69z', state === 'ok' ? '#37545a' : '#8f8378')}<g clip-path="url(#esc-${uid})"><g class="steps">${steps}</g></g>${l('M2 52L33 11h11', INK, 4.600)}${l('M2 52L33 11h11', state === 'ok' ? '#e4573d' : '#b5a999', 2.600)}${state === 'broken' ? `<g transform="translate(22 44)"><g class="brokensign">${k('M-19-12h38v24h-38z', '#ffc845')}<text y="6" text-anchor="middle" font-size="18" font-weight="800" fill="${INK}">พัง</text></g></g>` : ''}</g>`;
}
// ฟีดแบ็กยอดขาย: ถุงสลับหัวใจ วางที่กลางร้าน
export const saleFloat = (x, y, text, heart) => `<g transform="translate(${x} ${y})"><g class="salefloat"><g transform="translate(0 -18)">${heart ? k('M0 8Q-12 0-8-6-4-10 0-5 4-10 8-6 12 0 0 8z', '#e4573d') : k('M-8-5H8L10 9h-20z', '#e8843f') + l('M-4-5q4-9 8 0')}</g><text y="10" text-anchor="middle" class="saletext">${text}</text></g></g>`;
