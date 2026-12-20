// © 2026 Bothklon · All Rights Reserved · ห้ามคัดลอกหรือนำงานภาพไปใช้โดยไม่ได้รับอนุญาต (ดู LICENSE)
// ต้นฉบับ: https://bothklon.github.io/-Paper-Mall/
// ภาพ SVG ทั้งหมดวาดด้วยโค้ด ตัวละครใช้สัดส่วนและเส้นหมึกฐาน V4 (กรอบ 100x170)
// ภาพร้านจริงอยู่ที่ shop-scenes.js ร้านที่ยังไม่มีฉากจะใช้ภาพชั่วคราวจาก draft()
import { hasScene, shopScene } from './shop-scenes.js';
import { traffic, parade } from './vehicles.js';
const INK = '#231A14', CREAM = '#FFFDF7';
const MARK = '<!-- © Bothklon / Paper-Mall -->'; // ลายน้ำ ไม่มีผลต่อภาพ
const SKIN = [['#f0cbaa', '#deb998'], ['#e0ad83', '#c9946b'], ['#c98f66', '#ad7550']];
const line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const brow = d => line(d, INK, 2.2) + line(d, '#5A463A', .9);

const HEAD = 'M28 34Q28 12 50 12t22 22l2 12q-3 24-24 25T26 46z';
const BODY = 'M33 81Q50 74 67 81L71 133H29z';
const ARM_L = 'M33 81C24 85 19 98 18 115l13 3q3-20 8-28z', ARM_R = 'M67 81C76 85 81 98 82 115l-13 3q-3-20-8-28z';
// แขนขวายกขึ้นข้างหัว มืออยู่ที่ (86,66) ใช้กับ up:1 ให้ของที่ถือเห็นในภาพครึ่งตัว
const ARM_UP = 'M64 80Q74 82 79 88L80 69L92 69L93 99Q88 108 78 104L66 98z';
const FRONT = {
  short: 'M27 42L25.8 28L31 15.5L40 8L53 6.2L64 9.5L71.5 18L74 30L73 42L69 30Q60 20 46 24L31 31Z',
  side: 'M26 46Q22 8 50 6Q78 8 74 46L70 31Q62 26 58 17Q48 29 31 30Z',
  fringe: 'M26 44Q22 7 50 6Q78 7 74 44L71 32L60 33L57 27L52 33L42 33L38 27L30 34Z',
  spiky: 'M26 42L20 26L30 22L29 10L41 13L47 2L55 11L66 5L67 16L79 20L73 42L69 29L58 25L50 30L40 25L31 31Z',
  thin: 'M27 44L26 30L32 20L34 29ZM73 44L74 30L68 20L66 29ZM36 13Q50 4 64 13L58 14Q50 10 42 14Z',
};
const BACK = {
  long: 'M24 38Q14 86 27 100L73 100Q86 86 76 38L72 24Q50 0 28 24z',
  bob: 'M24 34Q16 66 28 74L72 74Q84 66 76 34L72 22Q50 0 28 22z',
  bun: 'M36 8Q36-9 50-9T64 8Q58 14 50 13T36 8z',
  pony: 'M38 10Q16 0 11 20Q7 42 17 60Q27 50 26 36Q28 26 42 22z',
  tails: 'M26 30Q6 34 12 72Q20 70 28 48zM74 30Q94 34 88 72Q80 70 72 48z',
};

// ของที่ถือ วาดรอบจุดมือขวา (76,122)
const PROP = {
  cup: '<path d="M68 98h18l-3 25H71z" fill="#f6d9b8"/><path d="M69 108h16l-2 15H71z" fill="#b9794d"/><path d="M78 86v14" stroke="#df5d50" stroke-width="3"/><path d="M66 96h22v4H66z" fill="#fffdf7"/>',
  mug: '<path d="M67 104h16v16H67zM83 107q8 0 0 10" fill="#fffdf7" stroke="#2f7772" stroke-width="2.4"/>',
  bread: '<path d="M64 112q2-14 14-14t14 14q0 6-6 6H70q-6 0-6-6z" fill="#d99a4e"/><path d="M72 102l3 7M79 101l2 8" stroke="#f7d9a0" stroke-width="2.4"/>',
  burger: '<path d="M62 118h32v4H62z" fill="#c2463c"/><path d="M67 108q0-9 11-9t11 9z" fill="#d99a4e"/><path d="M66 108h24v4H66z" fill="#5f9a53"/><path d="M67 112h22v5H67z" fill="#7d4a2d"/>',
  cone: '<path d="M71 106h14l-7 20z" fill="#d99a4e"/><circle cx="78" cy="101" r="9" fill="#f5a9b8"/><circle cx="78" cy="91" r="3" fill="#c2463c"/>',
  ladle: '<path d="M78 122L84 94" stroke="#8b8f90" stroke-width="3.4"/><path d="M76 88h18q-1 10-9 10t-9-10z" fill="#a9b0b0"/>',
  tape: '<path d="M70 118q10-16 18 0t-4 14" fill="none" stroke="#e8b84a" stroke-width="4.4"/>',
  box: '<path d="M62 102h30v20H62z" fill="#df7a4c"/><path d="M60 98h34v7H60z" fill="#b95a33"/>',
  file: '<path d="M77 96h5v26h-5z" fill="#df6f8d"/>',
  perfume: '<path d="M70 104h16v18H70z" fill="#d7a5cf"/><path d="M74 96h8v8h-8z" fill="#e8b84a"/>',
  leaf: '<path d="M78 122Q64 106 80 92Q94 108 78 122z" fill="#5f9a6b"/>',
  clip: '<path d="M66 98h22v26H66z" fill="#fffdf7" stroke="#7a8f94" stroke-width="2"/><path d="M71 106h12M71 112h12" stroke="#7a8f94" stroke-width="2"/>',
  tag20: '<path d="M60 92h34v22H60z" fill="#ffe08a" stroke="#c2463c" stroke-width="2.4"/><text x="77" y="109" font-size="17" font-weight="800" text-anchor="middle" fill="#c2463c">20.-</text>',
  bear: '<circle cx="71" cy="97" r="4" fill="#a8693c"/><circle cx="85" cy="97" r="4" fill="#a8693c"/><circle cx="78" cy="103" r="9" fill="#bd7b48"/><ellipse cx="78" cy="118" rx="10" ry="9" fill="#bd7b48"/><circle cx="75" cy="102" r="1.3"/><circle cx="81" cy="102" r="1.3"/>',
  coins: '<path d="M66 104h24l-3 20H69z" fill="#476b94"/><path d="M67 104q11-12 22 0z" fill="#f0c04c"/>',
  cards: '<path d="M66 98l12-4 5 22-12 4z" fill="#7a63b0"/><path d="M76 96h13v22H76z" fill="#fffdf7" stroke="#7a63b0" stroke-width="2"/>',
  popcorn: '<path d="M66 102h24l-4 23H70z" fill="#fffdf7"/><path d="M70 102h5l1 23h-4zM81 102h5l-2 23h-4z" fill="#c2463c"/><path d="M65 102q2-9 8-6 6-8 11-1 7-2 7 7z" fill="#ffe9a8"/>',
  book: '<path d="M64 100h26v20H64z" fill="#2f7772"/><path d="M67 103h20v14H67z" fill="#f3e6c8"/><path d="M77 100v20" stroke="#2f7772" stroke-width="2"/>',
  ruler: '<path d="M73 88h9v36h-9z" fill="#f0c04c"/><path d="M73 94h5M73 100h5M73 106h5M73 112h5" stroke="#231A14" stroke-width="1.4"/>',
  driver: '<path d="M76 108h7v16h-7z" fill="#df7a4c"/><path d="M79.500 92v16" stroke="#8b8f90" stroke-width="3"/>',
  pen: '<path d="M76 96h6v24h-6z" fill="#3b5f8c"/><path d="M76 92h6v6h-6z" fill="#231A14"/>',
  scan: '<path d="M68 98h20v10H78l3 14h-8l-2-14h-3z" fill="#50585c"/><path d="M64 100h4v6h-4z" fill="#df5d50"/>',
  bag: '<path d="M68 108h20v22H68z" fill="#df7a4c"/><path d="M73 108q5-13 10 0" fill="none" stroke="#8a4525" stroke-width="2.4"/>',
  phone: '<path d="M73 102h11v19H73z" fill="#2b3a44"/><path d="M75 105h7v12h-7z" fill="#9fd3d0"/>',
  meat: '<path d="M54 108h46l-5 9H59z" fill="#2b2527"/><path d="M58 108q3-10 10-6 4-7 11-1 8-5 15 7z" fill="#d8475a"/><path d="M64 106q4-4 8 0M76 105q4-4 8 0" fill="none" stroke="#ffe3dc" stroke-width="2.4"/>',
  ball: '<circle cx="80" cy="112" r="15" fill="#e4577a" stroke="#231A14" stroke-width="2"/><circle cx="76" cy="105" r="2"/><circle cx="83" cy="103.500" r="2"/><circle cx="81" cy="110" r="2"/>',
  // ของที่ชูด้วย up:1 วาดรอบมือ (86,66)
  bottle: '<path d="M78 48h14l1 4v26q0 4-4 4h-8q-4 0-4-4V52z" fill="#8fd0dc"/><path d="M77 62h16v16q0 4-4 4h-8q-4 0-4-4z" fill="#3f9db5"/><path d="M80 53v24" stroke="#FFFDF7" stroke-width="2.4"/><path d="M80 40h10v8H80z" fill="#df5d50"/><path d="M83 35h4v5h-4z" fill="#231A14"/>',
  cocoa: '<path d="M67 104h16v16H67zM83 107q7 0 0 10" fill="#c2332b" stroke="#231A14" stroke-width="1.8"/><path d="M67 104q4-7 8-4 4-4 8 4z" fill="#FFFDF7"/><path d="M79 102l4-10q2-3 4 0" fill="none" stroke="#c2332b" stroke-width="2.6" stroke-linecap="round"/>',
  giftbox: '<path d="M64 103h24v18H64z" fill="#c2332b" stroke="#231A14" stroke-width="1.6"/><path d="M62 99h28v5H62z" fill="#a82a22" stroke="#231A14" stroke-width="1.6"/><path d="M74 99v22M64 111h24" stroke="#ffc845" stroke-width="3.2"/><path d="M76 99q-7-6-2-8t2 8q7-6 2-8t-2 8z" fill="#ffc845"/>',
  bell: '<path d="M76 96v8" stroke="#8a5a3c" stroke-width="3.4" stroke-linecap="round"/><path d="M68 118q1-14 8-14t8 14z" fill="#e8b84a" stroke="#231A14" stroke-width="1.6"/><circle cx="76" cy="120" r="2.6" fill="#a8721a"/>',
};
const ACC = {
  apron: '<path d="M38 92h24l5 38H33z" fill="#FFFDF7" opacity=".92"/><path d="M40 92L37 80M60 92l3-12" stroke="#FFFDF7" stroke-width="3"/>',
  denim: '<path d="M38 94h24l6 38H32z" fill="#476b94"/><path d="M40 94L37 80M60 94l3-12" stroke="#476b94" stroke-width="4"/>',
  overall: '<path d="M38 94h24l6 38H32z" fill="#e2a83c"/><path d="M40 94L37 80M60 94l3-12" stroke="#e2a83c" stroke-width="4"/>',
  vest: '<path d="M33 81l11-3 3 55H29zM67 81l-11-3-3 55h18z" fill="#231A14" opacity=".55"/>',
  greenvest: '<path d="M33 81l11-3 3 55H29zM67 81l-11-3-3 55h18z" fill="#3f8a5b"/>',
  coat: '<path d="M33 81l12-3 2 55H28zM67 81l-12-3-2 55h19z" fill="#FFFDF7"/><path d="M45 78l5 14 5-14" fill="none" stroke="#b7c4c6" stroke-width="2"/>',
  tie: '<path d="M47 80h6l-1.500 5L55 106l-5 6-5-6 3.500-21z" fill="#b23c36"/>',
  plaid: '<path d="M40 79v54M50 77v56M60 79v54M31 96h38M30 112h40" stroke="#FFFDF7" stroke-width="1.8" opacity=".55"/>',
  cardigan: '<path d="M50 80v53" stroke="#FFFDF7" stroke-width="7"/>',
  towel: '<path d="M36 78q14 9 28 0l3 26h-7l-2-17q-8 3-16 0l-2 17h-7z" fill="#f4ecd8"/>',
  hood: '<path d="M35 81q15 13 30 0l-3-6H38z" fill="#231A14" opacity=".3"/><path d="M45 87v13M55 87v13" stroke="#f4ecd8" stroke-width="2"/>',
  headphones: '<path d="M33 82q17 14 34 0" fill="none" stroke="#2b3a44" stroke-width="4.500"/><circle cx="34" cy="85" r="6" fill="#df5d50"/><circle cx="66" cy="85" r="6" fill="#df5d50"/>',
  pearls: '<path d="M39 80q11 12 22 0" fill="none" stroke="#FFFDF7" stroke-width="3.400" stroke-dasharray=".1 4" stroke-linecap="round"/>',
  cap: '<path d="M26 30Q26 5 50 5t24 25z" fill="#c2463c"/><path d="M24 28h40q16 0 18 5H24z" fill="#9c342c"/>',
  chef: '<path d="M30 22Q18 8 34 3q4-10 17-6 14-5 17 6 15 5 2 19z" fill="#FFFDF7"/><path d="M30 18h40v8H30z" fill="#e7dcc6"/>',
  scarf: '<path d="M26 32Q24 6 50 6t24 26q-24-15-48 0z" fill="#df7a4c"/><circle cx="40" cy="16" r="2" fill="#fff"/><circle cx="56" cy="13" r="2" fill="#fff"/>',
  bow: '<path d="M50 9L33-1v18zM50 9L67-1v18z" fill="#df5d7d"/><circle cx="50" cy="9" r="4" fill="#b63c5d"/>',
  clipin: '<path d="M62 16l10 5-4 6-9-6z" fill="#f0c04c"/>',
  tank: '<path d="M38 79q12 18 24 0l4 1q-2 13 4 20l1 33H29l1-33q6-7 4-20z" fill="#2f9fbd"/><path d="M30 112h40v6H30z" fill="#fffdf7"/>',
  kenji: '<path d="M42 78l8 10 8-10" fill="none" stroke="#d9402f" stroke-width="3.4"/><path d="M50 88v45" stroke="#d9402f" stroke-width="1.6"/><path d="M43 98h.1M43 110h.1M57 98h.1M57 110h.1" stroke="#e8b84a" stroke-width="4.4" stroke-linecap="round"/>',
  polo: '<path d="M32 92h36v7H31zM31 106h38v7H30zM30 120h40v7H30z" fill="#fffdf7"/><path d="M39 77l11 12 11-12 3 5-9 10-5-4-5 4-9-10z" fill="#4a2f9c"/>',
  sport: '<path d="M39 79q11 17 22 0l5 1q-2 13 4 20l1 33H29l1-33q6-7 4-20z" fill="#df5d50"/><path d="M34 80q2 13-4 20l0 6q9-8 8-27zM66 80q-2 13 4 20l0 6q-9-8-8-27z" fill="#FFFDF7"/>',
  collar: '<path d="M40 77l10 11 10-11 4 5-9 13-5-6-5 6-9-13z" fill="#FFFDF7"/>',
  sweatband: '<path d="M25 27Q50 13 75 27L74.500 35Q50 21 25.500 35z" fill="#df5d50"/><path d="M25.200 30.500Q50 16.500 74.800 30.500" fill="none" stroke="#FFFDF7" stroke-width="2"/>',
  tiehead: '<path d="M72 28l13 12 1 14-7 4-4-9-5-18z" fill="#8f2d29"/><path d="M25 26Q50 12 75 26L74.500 34Q50 20 25.500 34z" fill="#b23c36"/><path d="M35 21l4 7M47 18l3 7M60 19l3 7" stroke="#f0c04c" stroke-width="2.4"/><circle cx="74" cy="30" r="5" fill="#b23c36"/>',
  blackhat: '<path d="M27 27Q24 2 50 2t23 25z" fill="#2b2527"/><path d="M26 22h48v8H26z" fill="#d9402f"/>',
  xmasscarf: '<path d="M35 77q15 9 30 0l2 9q-17 9-34 0z" fill="#c2332b"/><path d="M40 80v8M50 82v8M60 80v8" stroke="#22704c" stroke-width="3"/><path d="M56 84h9l3 22h-9z" fill="#c2332b"/><path d="M57 93h10M58 100h10" stroke="#ffc845" stroke-width="2.2"/>',
  santacoat: '<path d="M46 78h8v55h-8z" fill="#FFFDF7"/><path d="M30 108h40v7H30z" fill="#231A14"/><path d="M45 107h10v9H45z" fill="none" stroke="#ffc845" stroke-width="2.6"/><path d="M29 127h42v6H29z" fill="#FFFDF7"/>',
  santahat: '<path d="M26 26Q32 2 58 4q12 2 18 14l-6 4q-6-8-14-8l18 12z" fill="#c2332b"/><path d="M24 23h52v8H24z" fill="#FFFDF7"/><circle cx="75" cy="19" r="5.5" fill="#FFFDF7"/>',
  beard: '<path d="M29 53q3 24 21 27 18-3 21-27-5 6-12 6-5-3-9-3t-9 3q-7 0-12-6z" fill="#FFFDF7"/><path d="M36 69q14 7 28 0-6 9-14 11-8-2-14-11z" fill="#e6dfd3"/>',
};
const GLASSES = '<g fill="none" stroke="#231A14" stroke-width="1.8"><circle cx="40" cy="47" r="7.500"/><circle cx="60" cy="47" r="7.500"/><path d="M47.500 46h5"/></g>';

function face(mood, dark) {
  const eye = x => `<ellipse cx="${x}" cy="47" rx="4.200" ry="3.400" fill="${CREAM}"/><circle cx="${x + .4}" cy="47.300" r="2.700" fill="${INK}"/><circle cx="${x + 1.300}" cy="46.100" r=".95" fill="${CREAM}"/>`;
  const blush = `<ellipse cx="35.500" cy="57" rx="4.600" ry="2.800" fill="#C97A6D" opacity="${mood === 'happy' ? .65 : .42}"/><ellipse cx="64.500" cy="57" rx="4.600" ry="2.800" fill="#C97A6D" opacity="${mood === 'happy' ? .65 : .42}"/>`;
  const nose = `<path d="M50 51.500L52.200 56.600Q50 57.800 47.800 56.600Z" fill="${dark}" opacity=".7"/>`;
  if (mood === 'happy') return blush + nose + brow('M35.500 38q4.500-3.500 9.500-1') + brow('M55 37q5-2.500 9.500 1') + line('M36 49q4-5.500 8 0M56 49q4-5.500 8 0', INK, 2) + '<path d="M43 59.500q7 2 14 0q0 9.500-7 9.500t-7-9.500z" fill="#8B2626"/><path d="M45 61q5 1.200 10 0v1.600q-5 1.200-10 0z" fill="#FFFDF7"/>';
  if (mood === 'angry') return blush + nose + brow('M35 36.500l10.500 4.500') + brow('M54.500 41l10.500-4.500') + eye(40) + eye(60) + line('M35.800 43.600L44.400 46.200M64.200 43.600L55.600 46.200', INK, 1.6) + line('M44 64q6-5 12 0', '#8B2626', 2.2);
  if (mood === 'sleepy') return blush + nose + brow('M35.500 39q5-2 9.500-1') + brow('M55 38q4.500-1 9.500 1') + line('M36 47q4 3 8 0M56 47q4 3 8 0', INK, 2) + '<ellipse cx="50" cy="63.500" rx="4" ry="5" fill="#8B2626"/>';
  return blush + nose + brow('M36 39l9-1') + brow('M55 38l9 1') + eye(40) + eye(60) + line('M35.600 45.400q4.400-3.200 8.800-.2M55.600 45.200q4.400-3 8.800.2', INK, 1.3) + line('M45 61q5 4 10 0', '#8B2626', 2);
}

// p: {skin,hair,back,hc,top,legs,acc[],glasses,prop,skirt,up}
// กลุ่มหลายคน: {crew:[[ลุค, x, y, ขนาด], ...], front: SVG ของด้านหน้าสุด} เรียงจากหลังมาหน้า
export function person(p, mood = 'main') {
  if (p.crew) return p.crew.map(([q, x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})">${person(q, mood)}</g>`).join('') + (p.front || '');
  const [skin, dark] = SKIN[p.skin || 0], hc = p.hc || '#2a2230', back = BACK[p.back], acc = p.acc || [], armR = p.up ? ARM_UP : ARM_R;
  const over = acc.filter(a => ['cap', 'chef', 'blackhat', 'scarf', 'bow', 'clipin', 'sweatband', 'tiehead', 'santahat', 'beard'].includes(a)), wear = acc.filter(a => !over.includes(a));
  const legs = '<rect x="36" y="126" width="12" height="38"/><rect x="52" y="126" width="12" height="38"/><path d="M31 170q0-9 9-9h9v9zM51 170v-9h9q9 0 9 9z"/>';
  const skirt = p.skirt ? `<path d="M30 124h40l6 24H24z" fill="${p.legs}"/>` : '';
  return `<g stroke="${CREAM}" fill="${CREAM}" stroke-width="5" stroke-linejoin="round"><path d="${HEAD}"/><path d="${FRONT[p.hair || 'short']}"/>${back ? `<path d="${back}"/>` : ''}<path d="${BODY}"/><path d="${ARM_L}"/><path d="${armR}"/>${p.up ? '<circle cx="86" cy="66" r="7"/>' : ''}${legs}</g>
  ${back ? `<path d="${back}" fill="${hc}"/>` : ''}<g fill="${p.skirt ? skin : p.legs || '#3a3f55'}"><rect x="36" y="126" width="12" height="38"/><rect x="52" y="126" width="12" height="38"/></g><path d="M31 170q0-9 9-9h9v9zM51 170v-9h9q9 0 9 9z" fill="${INK}"/>${skirt}
  <path d="M43 66h14v8q1 4 6 6H37q5-2 6-6z" fill="${dark}"/><circle cx="25" cy="119" r="6" fill="${skin}"/><path d="${ARM_L}" fill="${p.top}"/><path d="${ARM_L}" fill="${INK}" opacity=".16"/><path d="${BODY}" fill="${p.top}"/><path d="M60 79l7 2 4 52H60z" fill="${INK}" opacity=".13"/>${wear.map(a => ACC[a]).join('')}
  <path d="${armR}" fill="${p.top}"/><path d="${armR}" fill="${INK}" opacity=".16"/>${PROP[p.prop] || ''}<circle ${p.up ? 'cx="86" cy="66" r="7"' : 'cx="76" cy="122" r="6"'} fill="${skin}"/>
  <path d="${HEAD}" fill="${skin}"/><path d="M62 14q10 6 10 20l2 12q-2 16-13 22 5-20 1-54z" fill="${dark}" opacity=".5"/><path d="${FRONT[p.hair || 'short']}" fill="${hc}"/>${over.map(a => ACC[a]).join('')}${face(mood, dark)}${p.glasses ? GLASSES : ''}`;
}
export const bust = (p, mood = 'main') => `<svg class="bust" viewBox="10 -12 80 92" aria-hidden="true">${MARK}${person(p, mood)}</svg>`;

export const OWNERS = {
  boba: { hair: 'fringe', back: 'tails', hc: '#5a3a2a', top: '#f3a9bb', legs: '#6c7fa8', acc: ['apron'], prop: 'cup' },
  cafe: { hair: 'side', hc: '#3a2a22', top: '#f1e7d2', acc: ['denim'], glasses: 1, prop: 'mug' },
  bakery: { hair: 'side', back: 'bob', hc: '#7c5a44', top: '#e6b07e', acc: ['apron', 'chef'], prop: 'bread' },
  fastfood: { hair: 'short', top: '#f0c04c', acc: ['cap'], prop: 'burger', skin: 1 },
  dessert: { hair: 'fringe', back: 'long', hc: '#6b4433', top: '#a9d8cc', legs: '#e58aa0', skirt: 1, acc: ['bow'], prop: 'cone' },
  foodcourt: { hair: 'side', back: 'bob', hc: '#2c2320', top: '#4f9083', acc: ['apron', 'scarf'], prop: 'ladle', skin: 1 },
  bbq: { hair: 'spiky', hc: '#241c1a', top: '#d94f41', acc: ['towel'], prop: 'ladle', skin: 2 },
  clothes: { hair: 'side', back: 'long', hc: '#4b2c3f', top: '#b5487a', legs: '#2d2b45', skirt: 1, acc: ['pearls'], prop: 'tape' },
  shoes: { hair: 'spiky', hc: '#3b332c', top: '#5d7fb0', acc: ['hood'], prop: 'box', skin: 1 },
  nails: { hair: 'fringe', back: 'long', hc: '#d0719f', top: '#f7e2ea', legs: '#a44c79', skirt: 1, acc: ['clipin'], prop: 'file' },
  perfume: { hair: 'side', back: 'bun', hc: '#33242c', top: '#3d3c55', legs: '#3d3c55', acc: ['pearls'], prop: 'perfume' },
  spa: { hair: 'side', back: 'bun', hc: '#463b36', top: '#c9a66b', legs: '#8a5a3c', skirt: 1, prop: 'leaf', skin: 1 },
  clinic: { hair: 'side', hc: '#2d2a2c', top: '#8ec5cc', acc: ['coat'], prop: 'clip' },
  twenty: { hair: 'thin', hc: '#9b9790', top: '#3f7f86', acc: ['plaid'], prop: 'tag20', skin: 1 },
  toys: { hair: 'spiky', hc: '#6a4028', top: '#e06a52', acc: ['overall'], prop: 'bear' },
  arcade: { hair: 'spiky', hc: '#2b3456', top: '#6d58a6', acc: ['headphones'], prop: 'coins' },
  figures: { hair: 'fringe', hc: '#2a2230', top: '#58a39a', glasses: 1, prop: 'cards' },
  cinema: { hair: 'short', hc: '#33261f', top: '#f4ecd8', acc: ['vest', 'tie'], prop: 'popcorn' },
  books: { hair: 'side', back: 'bob', hc: '#4a3428', top: '#7d9a6a', acc: ['cardigan'], prop: 'book' },
  stationery: { hair: 'side', back: 'bun', hc: '#a39c96', top: '#8d6aa5', glasses: 1, prop: 'ruler' },
  copy: { hair: 'short', hc: '#39332f', top: '#8fa3ad', prop: 'clip', skin: 1 },
  it: { hair: 'short', hc: '#2b2422', top: '#2f7fb0', prop: 'driver', skin: 1 },
  tutor: { hair: 'side', hc: '#2c2527', top: '#f4f0e4', acc: ['tie'], prop: 'pen' },
  market: { hair: 'short', hc: '#4a3b33', top: '#f4ecd8', acc: ['greenvest'], prop: 'scan', skin: 1 },
  gym: { hair: 'spiky', hc: '#2a2220', top: '#c98f66', legs: '#33415f', acc: ['tank', 'towel'], skin: 2 },
  shabu: { hair: 'short', hc: '#241c1a', top: '#2b2527', legs: '#3a3436', acc: ['kenji', 'blackhat'], prop: 'meat' },
  bowling: { hair: 'side', back: 'bob', hc: '#4a2c3f', top: '#7a63c8', legs: '#2d3a78', acc: ['polo'], prop: 'ball', skin: 1 },
  cocoa_stand: { hair: 'fringe', back: 'bob', hc: '#4a3026', top: '#22704c', legs: '#5b3a29', acc: ['apron', 'xmasscarf'], prop: 'cocoa' },
  gift_shop: { hair: 'side', back: 'pony', hc: '#6b3f2e', top: '#c2332b', legs: '#2f4a4c', skirt: 1, acc: ['apron', 'bow'], prop: 'giftbox', skin: 1 },
};
export const REGULARS = {
  mint: { hair: 'fringe', back: 'tails', top: '#fffaf0', legs: '#34466e', skirt: 1, prop: 'book' },
  ek: { hair: 'short', top: '#6f9bb8', acc: ['tie'], glasses: 1, prop: 'phone' },
  somsri: { hair: 'side', back: 'bun', hc: '#6b5548', top: '#d9825b', legs: '#7a4e6a', skirt: 1, prop: 'bag', skin: 1 },
  ball: { hair: 'spiky', top: '#fffaf0', legs: '#8a6a45', prop: 'cards', skin: 1 },
  gift: { hair: 'side', back: 'long', hc: '#70402f', top: '#e68fa4', legs: '#3d3c55', skirt: 1, prop: 'phone' },
  tu: { hair: 'thin', hc: '#b5b0a8', top: '#8aa66a', acc: ['towel'], prop: 'bag', skin: 2 },
  dara: { hair: 'side', back: 'bun', hc: '#402b3a', top: '#7a3f73', legs: '#7a3f73', skirt: 1, acc: ['pearls'], prop: 'perfume' },
  fah: { hair: 'fringe', back: 'bob', top: '#fffaf0', legs: '#34466e', skirt: 1, glasses: 1, prop: 'pen' },
  keng: { hair: 'side', hc: '#2c2527', top: '#c2463c', acc: ['vest'], prop: 'phone' },
  punpun: { hair: 'fringe', back: 'tails', hc: '#6b4433', top: '#f0c04c', legs: '#d9825b', skirt: 1, prop: 'bear' },
  healthy: { crew: [[{ hair: 'fringe', back: 'pony', hc: '#4a2c22', top: '#e0ad83', legs: '#33415f', acc: ['sport', 'sweatband'], prop: 'bottle', skin: 1, up: 1 }, 6, -8, .82]] },
  officegang: {
    crew: [
      [{ hair: 'side', back: 'bob', hc: '#6b3f2e', top: '#e4a08a', legs: '#e4a08a', skirt: 1, acc: ['collar'], glasses: 1 }, -4, -12, .6],
      [{ hair: 'spiky', hc: '#2b2422', top: '#7fa3bd', legs: '#7fa3bd', skirt: 1, acc: ['collar', 'tiehead'], skin: 1 }, 44, -12, .6],
      [{ hair: 'short', hc: '#33261f', top: '#fffaf0', legs: '#3a3f55', acc: ['tie'] }, 14, 8, .66],
    ],
    front: '<path d="M0 73h100v12H0z" fill="#b9794d"/><path d="M0 73h100v2H0z" fill="#d99a4e"/><path d="M24 64h52l-5 17H29z" fill="#FFFDF7" stroke="#FFFDF7" stroke-width="4"/><path d="M19 66h62v6H19z" fill="#231A14"/><path d="M25 71h50l-5 8H30z" fill="#3a3436"/><path d="M25 66q2-6 9-4 5-5 11-1 8-4 12 1 8-3 12 4z" fill="#f4dc9c"/><path d="M28 66q3-6 9-2l1 2z" fill="#5f9a53"/><path d="M58 66q4-7 10 0z" fill="#d8475a"/><path d="M86 34L69 57M90 38L72 59" stroke="#FFFDF7" stroke-width="5"/><path d="M86 34L69 57M90 38L72 59" stroke="#7d4a2d" stroke-width="2.4"/><path d="M62 54q5-6 12-1l2 7q-7 4-13 0z" fill="#d8475a"/><path d="M65 56q4-3 9 1" fill="none" stroke="#ffe3dc" stroke-width="2"/>',
  },
  weekend: {
    crew: [
      [{ hair: 'side', back: 'long', hc: '#70402f', top: '#8d6aa5', legs: '#8d6aa5', skirt: 1, acc: ['cardigan'] }, 40, -8, .6],
      [{ hair: 'short', hc: '#2c2320', top: '#3f8a8a', legs: '#3f8a8a', skirt: 1, acc: ['collar'], skin: 1 }, -1, -11, .64],
      [{ hair: 'fringe', back: 'tails', hc: '#4a2c22', top: '#f0c04c', legs: '#d9825b' }, 22, 28, .54],
    ],
    front: '<circle cx="74" cy="68" r="13.500" fill="#FFFDF7"/><circle cx="74" cy="68" r="11.500" fill="#3b5f8c"/><path d="M74 56.500a11.500 11.500 0 0 1 0 23q7-10 0-23z" fill="#231A14" opacity=".2"/><circle cx="70" cy="62" r="1.700"/><circle cx="75.500" cy="61" r="1.700"/><circle cx="73.500" cy="66" r="1.700"/>',
  },
  santa_uncle: { hair: 'thin', hc: '#e6dfd3', top: '#c2332b', legs: '#2b211a', acc: ['santacoat', 'santahat', 'beard'], prop: 'bell', skin: 1 },
};
const WALKERS = {
  student: [{ hair: 'short', top: '#fffaf0', legs: '#34466e', prop: 'phone' }, { hair: 'fringe', back: 'tails', top: '#fffaf0', legs: '#34466e', skirt: 1, prop: 'bag' }],
  worker: [{ hair: 'side', top: '#7fa3bd', acc: ['tie'], prop: 'mug', skin: 1 }, { hair: 'side', back: 'bob', hc: '#5a3a2a', top: '#e4a08a', legs: '#3d3c55', prop: 'bag' }],
  family: [{ hair: 'side', back: 'bun', hc: '#51382c', top: '#c98a5a', legs: '#5f7f6a', skirt: 1, prop: 'bag', skin: 1 }, { hair: 'spiky', hc: '#5f4030', top: '#7fb08a', prop: 'bear' }],
  vip: [{ hair: 'side', back: 'long', hc: '#8c5a35', top: '#9a4f86', legs: '#33304a', skirt: 1, acc: ['pearls'], prop: 'bag' }, { hair: 'short', top: '#3d3c55', acc: ['vest'], prop: 'phone' }],
};

// ไอคอนร้าน กรอบ 40x40
const ICON = {
  boba: '<path d="M11 13h18l-3 22H14z" fill="#f2cfa4"/><path d="M12 21h16l-2 14H14z" fill="#a9683f"/><circle cx="17" cy="31" r="2"/><circle cx="22" cy="32" r="2"/><circle cx="23" cy="27" r="2"/><path d="M9 10h22v4H9z" fill="#fff"/><path d="M21 3v10" stroke="#df5d50" stroke-width="3"/>',
  cafe: '<path d="M8 14h20v12q0 7-7 7h-6q-7 0-7-7z" fill="#fff"/><path d="M28 17q8 0 0 10" fill="none" stroke="#fff" stroke-width="3"/><path d="M10 16h16v4H10z" fill="#7b4b30"/><path d="M14 10q3-3 0-6M21 10q3-3 0-6" stroke="#8a7d70" stroke-width="2" fill="none"/>',
  bakery: '<path d="M5 25Q5 11 20 11t15 14q0 6-6 6H11q-6 0-6-6z" fill="#d99a4e"/><path d="M13 15l3 9M20 13l2 10M27 16l1 8" stroke="#f7d9a0" stroke-width="3"/>',
  fastfood: '<path d="M6 18Q6 7 20 7t14 11z" fill="#d99a4e"/><path d="M5 19h30v4H5z" fill="#5f9a53"/><path d="M6 23h28v5H6z" fill="#7d4a2d"/><path d="M6 28h28q0 6-5 6H11q-5 0-5-6z" fill="#e0ab63"/>',
  dessert: '<path d="M13 20h14l-7 18z" fill="#d99a4e"/><circle cx="15" cy="16" r="7" fill="#f5a9b8"/><circle cx="25" cy="16" r="7" fill="#fff3c9"/><circle cx="20" cy="9" r="7" fill="#9ed2bf"/>',
  foodcourt: '<path d="M4 20h32q-2 14-16 14T4 20z" fill="#c2463c"/><path d="M8 20q3-8 12-5 9-3 12 5z" fill="#f4dc9c"/><path d="M27 16L36 4M23 15L31 3" stroke="#7d4a2d" stroke-width="2.400"/>',
  bbq: '<path d="M5 22h30l-5 10H10z" fill="#6d5348"/><ellipse cx="20" cy="22" rx="16" ry="4" fill="#a9b0b0"/><path d="M11 20Q20 6 29 20z" fill="#8b8f90"/><path d="M14 14q4-4 8 0l-2 3zM22 15l5 2" stroke="#e57968" stroke-width="4"/>',
  clothes: '<path d="M13 8l7 4 7-4 9 7-5 6-4-2v15H13V19l-4 2-5-6z" fill="#b5487a"/>',
  shoes: '<path d="M4 15h11l6 8 13 3q3 2 2 6H4z" fill="#5d7fb0"/><path d="M4 30h33v4H4z" fill="#fff"/><path d="M17 20l4-2M20 23l4-2" stroke="#fff" stroke-width="2"/>',
  nails: '<path d="M14 18h13v18H14z" fill="#df6f8d"/><path d="M17 5h7v13h-7z" fill="#33304a"/><path d="M17 23h2v9h-2z" fill="#fff" opacity=".7"/>',
  perfume: '<path d="M10 16h20v19H10z" fill="#d7a5cf"/><path d="M16 8h8v8h-8z" fill="#e8b84a"/><path d="M14 22h12v7H14z" fill="#fff"/>',
  spa: '<path d="M20 34Q4 28 8 13q9 2 12 12Q23 15 32 13q4 15-12 21z" fill="#5f9a6b"/><path d="M20 34Q10 18 20 5q10 13 0 29z" fill="#8bbf85"/>',
  clinic: '<circle cx="20" cy="20" r="16" fill="#fff"/><path d="M16 9h8v7h7v8h-7v7h-8v-7H9v-8h7z" fill="#4a9fa6"/>',
  twenty: '<path d="M3 10h34v21H3z" fill="#ffe08a" stroke="#c2463c" stroke-width="2.400"/><text x="20" y="27" font-size="18" font-weight="800" text-anchor="middle" fill="#c2463c">20</text>',
  toys: '<circle cx="11" cy="10" r="5" fill="#a8693c"/><circle cx="29" cy="10" r="5" fill="#a8693c"/><circle cx="20" cy="20" r="14" fill="#bd7b48"/><ellipse cx="20" cy="25" rx="6" ry="5" fill="#f0d3ad"/><circle cx="15" cy="17" r="2"/><circle cx="25" cy="17" r="2"/><circle cx="20" cy="23" r="2"/>',
  arcade: '<path d="M9 4h22v32H9z" fill="#6d58a6"/><path d="M12 8h16v11H12z" fill="#bfeee0"/><path d="M15 12h4v4h-4zM22 11h3v3h-3z" fill="#df5d50"/><path d="M9 22h22v5H9z" fill="#4b3a7c"/><circle cx="16" cy="24" r="2" fill="#f0c04c"/><circle cx="24" cy="24" r="2" fill="#df5d50"/>',
  figures: '<path d="M8 34h24v4H8z" fill="#50585c"/><path d="M15 15h10l3 19H12z" fill="#58a39a"/><circle cx="20" cy="10" r="6" fill="#f0cbaa"/><path d="M13 9l3-7 4 3 5-3 2 7z" fill="#df5d50"/><path d="M27 17l7-9" stroke="#f0c04c" stroke-width="3"/>',
  cinema: '<path d="M5 15h30v19H5z" fill="#33304a"/><path d="M5 14L33 5l2 6L7 19z" fill="#fff"/><path d="M11 12l5 3M19 10l5 3M27 7l5 3" stroke="#33304a" stroke-width="3"/><path d="M16 20l10 5-10 5z" fill="#f0c04c"/>',
  books: '<path d="M5 8h8v27H5z" fill="#2f7772"/><path d="M14 5h7v30h-7z" fill="#df7a4c"/><path d="M22 10h6v25h-6z" fill="#e8b84a"/><path d="M29 9l6-1 2 26-6 1z" fill="#7a63b0"/>',
  stationery: '<path d="M8 33L11 24 28 7l6 6-17 17z" fill="#f0c04c"/><path d="M28 7l4-3 5 5-3 4z" fill="#df6f8d"/><path d="M8 33l2-6 4 4z" fill="#231A14"/>',
  copy: '<path d="M5 17h30v14H5z" fill="#8fa3ad"/><path d="M11 5h18v12H11zM11 25h18v12H11z" fill="#fff"/><path d="M14 30h12M14 33h8" stroke="#8fa3ad" stroke-width="1.600"/><circle cx="30" cy="21" r="1.800" fill="#5fd08a"/>',
  it: '<path d="M11 3h18v34H11z" fill="#2b3a44"/><path d="M13 7h14v24H13z" fill="#7fc6d8"/><path d="M16 12h3v3h-3zM21 12h3v3h-3zM16 18h3v3h-3z" fill="#fff"/><circle cx="20" cy="34" r="1.500" fill="#fff"/>',
  tutor: '<path d="M3 7h34v22H3z" fill="#3f6f5b" stroke="#a8693c" stroke-width="2.400"/><text x="20" y="23" font-size="13" font-weight="700" text-anchor="middle" fill="#fff">1+1</text><path d="M10 30l-3 8M30 30l3 8" stroke="#a8693c" stroke-width="2.400"/>',
  market: '<path d="M3 7h6l4 19h18l4-14H11" fill="none" stroke="#3f8a5b" stroke-width="3"/><path d="M13 13h20l-3 10H15z" fill="#f0c04c"/><circle cx="16" cy="32" r="3.500"/><circle cx="28" cy="32" r="3.500"/>',
  gym: '<path d="M11 17h18v6H11z" fill="#8fa3ad"/><path d="M6 10h6v20H6zM28 10h6v20h-6z" fill="#2f9fbd"/><path d="M2 14h4v12H2zM34 14h4v12h-4z" fill="#1f6380"/>',
  shabu: '<path d="M5 19h30l-4 15H9z" fill="#2c2a2d"/><path d="M4 19q16-8 32 0-16 7-32 0z" fill="#e4653d"/><path d="M20 15q13 0 16 4-5 4-16 4z" fill="#f7dfae"/><path d="M14 12q-4-4 0-8M24 12q-4-4 0-8" fill="none" stroke="#8a7d70" stroke-width="2"/>',
  bowling: '<path d="M27 37q-5-9 0-17-3-12 3-12t3 12q5 8 0 17z" fill="#fff" stroke="#231A14" stroke-width="1.4"/><path d="M26.500 18h7v3h-7z" fill="#e4473d"/><circle cx="14" cy="26" r="11" fill="#6d58a6"/><circle cx="11" cy="20" r="1.700"/><circle cx="16" cy="19" r="1.700"/><circle cx="15" cy="24" r="1.700"/>',
  cocoa_stand: '<path d="M8 15h20v13q0 7-7 7h-6q-7 0-7-7z" fill="#c2332b" stroke="#231A14" stroke-width="1.5"/><path d="M28 18q7 0 0 10" fill="none" stroke="#c2332b" stroke-width="3"/><path d="M9 15q4-7 9-4 5-5 9 4z" fill="#fffaf0"/><path d="M22 12l5-8q2-2 4 1" fill="none" stroke="#c2332b" stroke-width="2.5" stroke-linecap="round"/><circle cx="15" cy="13" r="2" fill="#f6ead2"/>',
  gift_shop: '<path d="M7 16h26v19H7z" fill="#22704c" stroke="#231A14" stroke-width="1.5"/><path d="M5 11h30v6H5z" fill="#185438" stroke="#231A14" stroke-width="1.5"/><path d="M18 11v24M7 24h26" stroke="#ffc845" stroke-width="3.6"/><path d="M20 11q-9-7-3-9t3 9q9-7 3-9t-3 9z" fill="#c2332b" stroke="#231A14" stroke-width="1.2"/>',
};
export const shopIcon = id => `<svg class="icon" viewBox="0 0 40 40" aria-hidden="true">${ICON[id]}</svg>`;
export const CAT = { food: ['#f7d9ae', '#d95f43'], fashion: ['#f3d3da', '#a84370'], fun: ['#d8d0ec', '#5f4d9a'], know: ['#cfe4d6', '#2f7762'] };
export const star = (on, size = 16) => `<svg width="${size}" height="${size}" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1l2.700 6 6.300.600-4.800 4.300 1.500 6.400L10 14.900 4.300 18.300l1.500-6.400L1 7.600 7.300 7z" fill="${on ? '#ffc845' : '#0002'}" stroke="${on ? '#9a5b12' : '#fff8'}" stroke-width="1.300" stroke-linejoin="round"/></svg>`;

// ---------- ตึกผ่าซีก ----------
export const DIM = { core: 60, slot: 150, floor: 104, right: 10, roof: 80, street: 88 };
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// จังหวะเฉพาะตัว: คำนวณจากเลขประจำตัว จึงต่างกันทุกคนแต่ไม่กระโดดเมื่อวาดฉากใหม่
const beat = n => { const r = k => { const v = Math.sin((n + 1) * k) * 43758.5453; return v - Math.floor(v); }; return `--d:-${(.2 + r(12.9898) * 2.3).toFixed(2)}s;--v:${(r(78.233) * .6 - .3).toFixed(2)}`; };
// วางตัวละครให้เท้าแตะพื้น y 97 กลุ่มนอกวางตำแหน่ง กลุ่มใน .act ขยับ
const FOOT = 97, BODY_K = .38;
const actor = (p, mood, x, n) => `<g transform="translate(${x},${(FOOT - 170 * BODY_K).toFixed(1)}) scale(${BODY_K})"><g class="act" style="${beat(n)}">${person(p, mood)}</g></g>`;
export function motionOf(E, s, x, n) {
  if (E.troubles(s, x).some(p => p.kind !== 'price')) return 'm-annoyed';
  if (s.feverOn || E.floorCombos(s, x.floor).some(c => c.shops.includes(x.id))) return 'm-hype';
  return n ? 'm-idle' : 'm-quiet';
}
const SCENE_MOOD = { 'm-hype': 'happy', 'm-annoyed': 'angry', 'm-quiet': 'sleepy' };
// ภาพชั่วคราว 3 เลเยอร์
function draft(id, w, two) {
  const [wall, sign] = CAT[id.cat], icon = (x, y, k) => `<g transform="translate(${x},${y}) scale(${k})" opacity=".85">${ICON[id.id]}</g>`, cx = two ? 170 : 78;
  const bulbs = Array.from({ length: Math.floor((w - 12) / 14) }, (_, i) => `<circle cx="${13 + i * 14}" cy="35" r="2.400"/>`).join('');
  return {
    back: `<path d="M0 4h${w}v100H0z" fill="${wall}"/><path d="M0 4h9v86l-9 8zM${w} 4h-9v86l9 8z" fill="#231A14" opacity=".1"/><path d="M0 90h${w}v14H0z" fill="#fffaf0"/><path d="M0 90h${w}" stroke="${sign}" stroke-opacity=".35" stroke-width="2"/>${icon(cx, 37, .9)}<g class="lv2"><path d="M${cx - 22} 76h84v4h-84z" fill="${sign}" opacity=".5"/>${icon(cx - 22, 42, .5)}${icon(cx + 40, 42, .5)}</g><g class="lv3"><path d="M${cx + 6} 32h24l26 58H${cx - 20}z" fill="#fff0b8" opacity=".5"/></g>`,
    counter: `<path d="M3 77h${two ? 84 : 44}v20H3z" fill="${sign}"/><path d="M3 77h${two ? 84 : 44}v5H3z" fill="#231A14" opacity=".25"/><path d="M1 72h${two ? 88 : 48}v6H1z" fill="#fff6e2"/>`,
    front: `<path d="M0 32h${w}v5H0z" fill="#231A14" opacity=".14"/><path d="M0 2h${w}v29l-4 4-4-4H8l-4 4-4-4z" fill="${sign}"/><g class="lv2" fill="#fff3c4">${bulbs}</g><path class="lv3" d="M1.500 4h${w - 3}v98h-${w - 3}z" fill="none" stroke="#ffc845" stroke-width="3"/>`,
  };
}
function shopCell(E, s, x, t, w) {
  const d = E.S[x.id], mood = E.mood(s, x, t), n = E.crowd(s, x, t), bad = E.troubles(s, x), two = d.size > 1, real = hasScene(x.id), motion = motionOf(E, s, x, n);
  const combo = E.floorCombos(s, x.floor).some(c => c.shops.includes(x.id));
  const looks = Array.from({ length: n }, (_, i) => {
    const g = d.groups[(x.uid + s.turn + i) % d.groups.length];
    return WALKERS[g][(x.uid * 3 + s.turn + i) % 2];
  });
  const star = '<g class="mark"><circle r="10" fill="#ffc845" stroke="#9a5b12" stroke-width="1.600"/><path class="glint" d="M0-6.500l1.900 4.300 4.600.400-3.500 3 1.100 4.600L0 3.400l-4.100 2.400 1.100-4.600-3.500-3 4.600-.4z" fill="#9a5b12"/></g>';
  const alert = '<g class="mark"><circle r="10" fill="#c2332b" stroke="#fff" stroke-width="1.600"/><path d="M0-5.500v6" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cy="4.600" r="1.800" fill="#fff"/></g>';
  const warn = bad.length || x.bad >= 3, size = (combo || warn) && d.short.replace(/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/g, '').length > 7 ? 18 : 21;
  let body;
  if (real) body = `<path d="M0 2h${w}v102H0z" fill="#231A14"/><g transform="translate(1,2)">${shopScene(x.id, { level: x.level, mood: SCENE_MOOD[motion] || 'main', guests: looks, uid: x.uid, smell: bad.some(p => p.kind === 'smell') })}</g>`;
  else {
    const art = draft(d, w, two), guests = looks.map((p, i) => actor(p, s.feverOn || combo ? 'happy' : 'main', (two ? 122 : 42) + i * (two ? 52 : 34), x.uid * 7 + i + 1)).join('');
    body = `${art.back}${actor(OWNERS[x.id], mood, 4, x.uid * 7)}${art.counter}${mood === 'sleepy' ? '<text x="46" y="56" font-size="18" font-weight="700" fill="#476b94">z z</text>' : ''}${guests}${art.front}<text x="${w / 2}" y="22.500" text-anchor="middle" class="sign" style="font-size:${size}px">${d.short}</text>`;
  }
  // ฉากจริงเลเวล 3 มีโลโก้นีออนมุมซ้าย ดาวคอมโบจึงย้ายไปมุมขวา ถ้ามีป้ายเตือนอยู่แล้วให้ลงมาต่อข้างใต้
  const right = w - 13, logo = real && x.level === 3, under = logo && warn, starAt = `${logo ? right : 13},${under ? E.hasFix(s, x, 'smell') ? 62 : 48 : 16}`;
  return `<g class="lv-${x.level} ${motion}">${body}
  ${E.hasFix(s, x, 'smell') ? `<path d="M${w - 20} 38h14v10h-14z" fill="#7a8f94"/><path d="M${w - 17} 41.500h8M${w - 17} 45h8" stroke="#fff" stroke-width="1.400"/>` : ''}${E.hasFix(s, x, 'sound') ? `<path d="M${w - 4} 34v62" stroke="#8a6bb0" stroke-width="5" stroke-dasharray="5 3"/>` : ''}
  ${combo ? `<g transform="translate(${starAt})">${star}</g>` : ''}${warn ? `<g transform="translate(${right},16)">${alert}</g>` : ''}</g>`;
}
const emptyCell = () => `<path d="M0 4h150v100H0z" fill="#c9d3cf"/><path d="M8 12h134v80H8z" fill="#aebbb7"/>${Array.from({ length: 6 }, (_, i) => `<path d="M8 ${22 + i * 12}h134" stroke="#93a29e" stroke-width="1.600"/>`).join('')}<path d="M0 92h150v12H0z" fill="#e9e4d6"/><g transform="rotate(-3 75 54)"><path d="M18 35h114v36H18z" fill="#fff6e2" stroke="#7d6a55" stroke-width="1.400"/><text x="75" y="60" text-anchor="middle" font-size="21" font-weight="700" fill="#5b4a3a">ว่างให้เช่า</text></g>`;

const tree = x => `<g transform="translate(${x},0)"><path d="M-2 -18h4v20h-4z" fill="#8a5a3c"/><circle cy="-26" r="13" fill="#5f9a6b"/><circle cx="-5" cy="-30" r="7" fill="#82b87f"/></g>`;
// ต้นคริสต์มาสกระดาษตัด 2D ล้วนขนาดใหญ่ (ไม่ใช้ filter/blur/drop-shadow) ฐานอยู่ที่ y=43 บนฟุตบาท ยอดดาวหยุดใต้ป้ายร้านชั้น F1 พอดี
const xmasTree = x => `<g class="xmas-tree" transform="translate(${x},43)" pointer-events="none"><ellipse cy="2" rx="39" ry="5" fill="#231A14" opacity=".2"/><path d="M-8-16h16v18H-8z" fill="#7d4a2d" stroke="#231A14" stroke-width="1.6"/><path d="M-38-14L0-53l38 39z" fill="#185438" stroke="#231A14" stroke-width="1.8" stroke-linejoin="round"/><path d="M-32-15L0-47l32 32z" fill="#22704c"/><path d="M-32-35L0-72l32 37z" fill="#185438" stroke="#231A14" stroke-width="1.8" stroke-linejoin="round"/><path d="M-26-36L0-66l26 30z" fill="#22704c"/><path d="M-25-56L0-89l25 33z" fill="#185438" stroke="#231A14" stroke-width="1.8" stroke-linejoin="round"/><path d="M-20-57L0-83l20 26z" fill="#22704c"/><path d="M-17-75L0-103l17 28z" fill="#22704c" stroke="#231A14" stroke-width="1.8" stroke-linejoin="round"/><path d="M-25-22q25 7.5 50 0M-20-43q20 6.5 40 0M-15-63q15 5.5 30 0M-9-82q9 3.5 18 0" fill="none" stroke="#ffc845" stroke-width="2.4" stroke-linecap="round"/><g fill="#c2332b" stroke="#231A14" stroke-width=".9"><circle cx="-17" cy="-25" r="3.5"/><circle cx="14" cy="-21" r="3.5"/><circle cx="-4" cy="-45" r="3.4"/><circle cx="16" cy="-42" r="3.2"/><circle cx="-11" cy="-65" r="3.1"/><circle cx="6" cy="-83" r="2.8"/></g><g fill="#fffaf0" stroke="#231A14" stroke-width=".8"><circle cx="1" cy="-28" r="2.9"/><circle cx="-15" cy="-44" r="2.8"/><circle cx="9" cy="-63" r="2.7"/><circle cx="-5" cy="-84" r="2.5"/></g><path d="M0-115l3.2 7 7.8.8-5.8 5.2 1.7 7.6-6.9-3.9-6.9 3.9 1.7-7.6-5.8-5.2 7.8-.8z" fill="#ffc845" stroke="#9a5b12" stroke-width="1.6" stroke-linejoin="round"/><path d="M-28-11h16v13h-16z" fill="#c2332b" stroke="#231A14" stroke-width="1.5"/><path d="M-20-11v13M-28-4.5h16" stroke="#ffc845" stroke-width="2.4"/><path d="M12-9h15v11H12z" fill="#ffc845" stroke="#231A14" stroke-width="1.5"/><path d="M19.5-9v11M12-3.5h15" stroke="#c2332b" stroke-width="2.2"/><path d="M-7-7h13v9H-7z" fill="#fffaf0" stroke="#231A14" stroke-width="1.4"/><path d="M-.5-7v9M-7-2.5h13" stroke="#22704c" stroke-width="2"/></g>`;
// ไฟราวคริสต์มาสแบบนิ่งตรงขอบกันสาดดาดฟ้า (รวมกลุ่มสีละ 1 path เพื่อลด DOM)
function roofLights(w) {
  const step = 18, n = Math.floor((w - 16) / step), pts = [[], [], [], []];
  let wire = `M8 ${DIM.roof + 2}`;
  for (let i = 0; i < n; i++) {
    const x1 = 8 + i * step, x2 = x1 + step, xm = x1 + step / 2, ym = DIM.roof + 6.5;
    wire += `Q${xm} ${ym + 2.5} ${x2} ${DIM.roof + 2}`;
    pts[i % 4].push(`M${xm - 2.3} ${ym}a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0-4.6 0z`);
  }
  const cols = ['#c2332b', '#22704c', '#ffc845', '#fffaf0'];
  return `<g class="xmas-lights" pointer-events="none"><path d="${wire}" fill="none" stroke="#231A14" stroke-width="1.3"/>${cols.map((c, i) => pts[i].length ? `<path d="${pts[i].join('')}" fill="${c}" stroke="#231A14" stroke-width=".7"/>` : '').join('')}</g>`;
}
// หิมะตกเบาเครื่อง: 2 <g> รวม 14 <circle> เลื่อนด้วย transform: translateY() ล้วน ซ่อนเมื่อ slow หรือ reduced-motion
function snowArt(W, H) {
  const span = W + 120, tall = Math.min(H, 420);
  const flakes = [
    [.04, .06, 2.6], [.18, .38, 3.2], [.33, .14, 2.4], [.49, .52, 3.4], [.64, .22, 2.5], [.80, .44, 3.0], [.95, .10, 2.7],
    [.11, .28, 3.1], [.26, .60, 2.3], [.41, .04, 2.9], [.57, .34, 2.4], [.72, .56, 3.2], [.87, .18, 2.5], [.98, .48, 2.8],
  ];
  const group = (cls, list) => `<g class="fx-snow-layer ${cls}" style="--fall:${Math.round(H)}px" fill="#fffaf0" opacity=".82">${list.map(([rx, ry, r]) => `<circle cx="${Math.round(-60 + rx * span)}" cy="${Math.round(ry * tall)}" r="${r}"/>`).join('')}</g>`;
  return `<g class="fx-snow" pointer-events="none">${group('a', flakes.slice(0, 7))}${group('b', flakes.slice(7))}</g>`;
}
function streetArt(s, E, w) {
  const art = { foodfair: ['#df7a4c', 'ตลาดนัดของกิน'], bookfair: ['#2f7762', 'สัปดาห์หนังสือ'], concert: ['#5f4d9a', 'มินิคอนเสิร์ต'], petfair: ['#b5487a', 'สัตว์เลี้ยงสายมู'], xmasmarket: ['#22704c', 'ตลาดคริสต์มาส'] }[s.event];
  const mid = w / 2 + 14;
  const stage = art ? `<g class="plaza"><path d="M${mid - 96} 1h192v33H${mid - 96}z" fill="${art[0]}"/><path d="M${mid - 96} 1h192v4H${mid - 96}z" fill="#ffc845"/><text x="${mid}" y="27" text-anchor="middle" class="sign">${art[1]}</text></g>`
    : `<g class="plaza"><path d="M${mid - 74} 4h148v30H${mid - 74}z" fill="#fff6e2" stroke="#b9a88c" stroke-width="1.500"/><text x="${mid}" y="26" text-anchor="middle" font-size="20" font-weight="700" fill="#5b4a3a">ลานกิจกรรม</text></g>`;
  const bus = `<g transform="translate(34,4)"><path d="M-1.500 0h3v40h-3z" fill="#50585c"/><path d="M-25 -2h50v25h-50z" fill="${E.has(s, 'bus') ? '#2f7fb0' : '#9aa5a8'}"/><text y="18" text-anchor="middle" font-size="20" font-weight="700" fill="#fff">BUS</text></g>`;
  // ไม่มีชั้นใต้ดิน: ถนนกินลงไปในพื้นดินอีกเลน มีชั้นใต้ดิน: ถนนจบพอดีหลังคาชั้น B1 (ค่า: ขอบถนน เส้นประ พื้นล้อ)
  const [end, dash, wheel] = E.builtFloors(s).some(f => f[0] === 'B') ? [DIM.street, 62, 87] : [128, 78, 115];
  const xtree = s.xmasMode ? xmasTree(Math.min(mid + 144, w - 42)) : '';
  return `<rect x="-3000" y="0" width="6000" height="44" fill="#d9cfba"/><rect x="-3000" y="42" width="6000" height="${end - 42}" fill="#6d747a"/><path d="M-3000 43h6000" stroke="#50585c" stroke-width="2"/><path d="M-3000 ${dash}h6000" stroke="#f4e6a8" stroke-width="3" stroke-dasharray="28 20"/><path d="M-3000 ${end - 1.5}h6000" stroke="#d9cfba" stroke-width="3"/>${bus}${s.feverOn || s.event ? parade(w, s.feverOn ? 6 : 5, person) : ''}${stage}${xtree}${traffic(w, wheel, E.has(s, 'bus'), E.has(s, 'songthaew'), person)}`;
}
// ขั้นบันไดเลื่อนทีละ 1 ช่วงพอดี วนแล้วจึงไม่เห็นรอยต่อ
function escArt(st) {
  if (!st) return '<path d="M8 100h9V90h8V80h8V70h8V60h10" fill="none" stroke="#8f8378" stroke-width="4"/>';
  const ok = st === 'ok', steps = Array.from({ length: 7 }, (_, i) => `<path d="M${14 + i * 5} ${99 - i * 7}h9v-5"/>`).join('');
  return `<path d="M7 98h13L43 63h9" fill="none" stroke="${ok ? '#37545a' : '#8f8378'}" stroke-width="10" stroke-linejoin="round"/><g clip-path="url(#ramp)"><g class="fx-steps" fill="none" stroke="${ok ? '#b9d4d2' : '#c9beb0'}" stroke-width="2">${steps}</g></g><path d="M8 85h9L40 50h12" fill="none" stroke="${ok ? '#e4573d' : '#b5a999'}" stroke-width="3.500" stroke-linejoin="round"/>${st === 'broken' ? '<g transform="rotate(-9 30 80)"><path d="M6 66h48v27H6z" fill="#ffc845" stroke="#231A14" stroke-width="1.500"/><text x="30" y="87" text-anchor="middle" font-size="20" font-weight="800">พัง</text></g>' : ''}`;
}
// ป้ายไฟฉบับแฟนเพจ (โค้ดถาวร): กรอบไฟวิ่งครอบขอบป้ายห้าง ไม่ทับชื่อ กับริบบิ้นหัวใจและดาวห้อยด้านล่าง
function fanSign(w) {
  const n = Math.round(w / 22), dots = [[1, 21, 1], [w - 1, 21, n + 1]];
  for (let i = 0; i <= n; i++) for (const y of [1, 41]) dots.push([1 + i * (w - 2) / n, y, i]);
  const bulbs = (r, k) => dots.filter(d => k === undefined || d[2] % 2 === k).map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y}" r="${r}"/>`).join('');
  const badge = (x, fill, icon) => `<g transform="translate(${x},12.500)"><circle r="13" fill="${fill}" stroke="#231A14" stroke-width="1.800"/><circle r="10.300" fill="none" stroke="#fff3d1" stroke-width="1.200"/>${icon}</g>`;
  return `<g class="fansign" pointer-events="none"><path fill-rule="evenodd" d="M2-2h${w - 4}l6 5v37l-6 6H2l-6-6V3zM6 6v30h${w - 12}V6z" fill="#1d3557" stroke="#231A14" stroke-width="1.800" stroke-linejoin="round"/><path d="M6 6h${w - 12}v30H6z" fill="none" stroke="#ffc845" stroke-width="1.800"/><g fill="#a8662a" stroke="#231A14" stroke-width="1">${bulbs(3.9)}</g><g class="fx-bulb" fill="#ffd94f">${bulbs(3.4, 0)}</g><g class="fx-bulb odd" fill="#fff3c4">${bulbs(3.4, 1)}</g>
  <g transform="translate(${w / 2 - 62},37)"><path d="M-2 6h-25l8 10-8 10H12zM126 6h25l-8 10 8 10H112z" fill="#a32c3c" stroke="#231A14" stroke-width="1.800" stroke-linejoin="round"/><path d="M0 2h124v25H0z" fill="#173f42" opacity=".35"/><path d="M0 0h124v25H0z" fill="#d9404f" stroke="#231A14" stroke-width="1.800"/><path d="M0 3h124M0 22h124" stroke="#ffc845" stroke-width="1.500"/><text x="62" y="19.500" text-anchor="middle" font-size="21" font-weight="800" fill="#fff">แฟนเพจ</text>${badge(0, '#1d3557', '<path d="M0 7.500C-12-1-6-8.500 0-3 6-8.500 12-1 0 7.500z" fill="#ff7d86"/><path d="M-4.500-2.500q1-1.800 2.500-1" fill="none" stroke="#fff" stroke-width="1.300" stroke-linecap="round"/>')}${badge(124, '#1d3557', '<path d="M0-8l2.400 5 5.400.7-4 3.800 1 5.400L0 4.300l-4.800 2.600 1-5.400-4-3.800 5.400-.7z" fill="#ffc845"/>')}</g></g>`;
}

export function world(E, s, perks = []) {
  const fl = E.builtFloors(s), t = E.traffic(s), slots = Math.max(...fl.map(f => E.slotCount(s, f)));
  const W = DIM.core + DIM.slot * slots + DIM.right, up = fl.filter(f => f[0] === 'F').reverse(), down = fl.filter(f => f[0] === 'B').reverse();
  const baseW = f => DIM.core + DIM.slot * E.slotCount(s, f) + 12, top = baseW(up[0]), streetY = DIM.roof + up.length * DIM.floor;
  const y = {}; up.forEach((f, i) => { y[f] = DIM.roof + i * DIM.floor; }); down.forEach((f, i) => { y[f] = streetY + DIM.street + i * DIM.floor; });
  // ตึก 3 ชั้นขึ้นไปที่ไม่มีใต้ดิน พื้นที่ดินเหลือน้อย ต้องนับถนนทั้งเส้นไว้ในฉาก ล้อรถจึงไม่ตกขอบจอ
  const H = streetY + (down.length ? DIM.street + down.length * DIM.floor + 4 : up.length > 2 ? 118 : DIM.street);
  let o = `${MARK}<defs><clipPath id="ramp"><path d="M14 103L45 59l9 0v8h-6L24 103z"/></clipPath></defs><g class="far">${[-560, -430, -330, -210, -90, 40, 170, 300, 420, 540, 690, 820].map((x, i) => `<rect x="${x}" y="${streetY - 330 - (i * 97) % 230}" width="${84 + i % 3 * 18}" height="620" fill="${i % 2 ? '#a9cfd0' : '#b9dad6'}"/>`).join('')}${[430, 560, 330, 690, 500].map((u, i) => `<g transform="translate(-240,${streetY - u})"><g class="fx-cloud" style="--go:${W + 480}px;--t:${[46, 58, 52, 41, 60][i]}s;--d:${[-9, -31, -38, -20, -52][i]}s;--rest:${Math.round((W + 480) * [.2, .53, .73, .49, .87][i])}px"><path d="M0 0q4-20 24-16 12-22 34-8 22-2 20 24z" fill="#fffdf7" opacity=".85"/></g></g>`).join('')}</g>`;
  if (E.has(s, 'condo')) o += `<g transform="translate(${W + 10},${streetY - 250})"><path d="M0 0h80v250H0z" fill="#e9b596"/>${Array.from({ length: 18 }, (_, i) => `<rect x="${10 + i % 3 * 22}" y="${14 + Math.floor(i / 3) * 34}" width="14" height="20" fill="#7fb4ba"/>`).join('')}</g>`;
  if (E.has(s, 'office')) o += `<g transform="translate(-96,${streetY - 290})"><path d="M0 0h88v290H0z" fill="#7fa3bd"/>${Array.from({ length: 8 }, (_, i) => `<path d="M8 ${16 + i * 32}h72v14H8z" fill="#d9eef0"/>`).join('')}</g>`;
  o += `<rect x="-3000" y="${streetY}" width="6000" height="4000" fill="#a98563"/>`;
  if (E.has(s, 'park')) o += [-24, -62, -100, W + 22, W + 60].map(x => `<g transform="translate(0,${streetY + 2})">${tree(x)}</g>`).join('');
  // ป้ายห้างและดาดฟ้า
  o += `<path d="M0 ${DIM.roof - 8}h${top}v10H0z" fill="#f4ecd8" stroke="#8a7a66" stroke-width="1.500"/>`;
  if (s.xmasMode) o += roofLights(top);
  const signW = Math.min(top - 16, 330), sx = s.roof ? 8 : (top - signW) / 2;
  if (s.roof) {
    o += `<path d="M0 ${DIM.roof - 22}h${top}" stroke="#5f8f8c" stroke-width="3"/>${Array.from({ length: Math.floor(top / 20) }, (_, i) => `<path d="M${6 + i * 20} ${DIM.roof - 22}v14" stroke="#5f8f8c" stroke-width="2"/>`).join('')}`;
    if (E.has(s, 'garden')) o += [signW + 22, signW + 48].map(x => `<g transform="translate(${x},${DIM.roof - 10})">${tree(0)}</g>`).join('');
    if (E.has(s, 'beer')) o += `<g transform="translate(${top - 64},${DIM.roof - 48})"><path d="M0 12L28 0l28 12z" fill="#e8a33c"/><path d="M26 10h4v30h-4z" fill="#8a5a3c"/><path d="M10 24h36v4H10z" fill="#8a5a3c"/></g>`;
    if (E.has(s, 'heli')) o += `<g transform="translate(${top / 2 + 26},${DIM.roof - 66})"><path d="M0 10q0-12 22-12 12 0 16 10l26-4v6l-26 8H12Q0 18 0 10z" fill="#c2463c"/><path d="M4 8q2-7 12-7v8z" fill="#d9eef0"/><path d="M-12-8h66" stroke="#50585c" stroke-width="3"/><path d="M8 22h28" stroke="#50585c" stroke-width="2.500"/></g>`;
  }
  o += `<g transform="translate(${sx},${s.roof ? 2 : 18})"><path d="M${signW * .2} 40v18M${signW * .8} 40v18" stroke="#50585c" stroke-width="4"/><rect x="3" y="5" width="${signW}" height="42" rx="5" fill="#173f42" opacity=".35"/><rect width="${signW}" height="42" rx="5" fill="#e4573d"/><rect x="5" y="5" width="${signW - 10}" height="32" rx="2" fill="#fff3d1"/><text x="${signW / 2}" y="28" text-anchor="middle" font-size="${Math.min(24, Math.round((signW - 24) / Math.max(8, s.name.length) * 1.75))}" font-weight="800" fill="#b23a25">${esc(s.name)}</text>${perks.includes('fanSign') ? fanSign(signW) : ''}</g>`;
  for (const f of [...up, ...down]) {
    const n = E.slotCount(s, f), fw = baseW(f), upF = E.above(s, f), st = s.escalators[f], act = E.floorCombos(s, f);
    o += `<g transform="translate(0,${y[f]})"><rect width="${fw}" height="${DIM.floor}" fill="${f[0] === 'B' ? '#63858a' : '#3f8f93'}"/><rect x="4" y="4" width="${DIM.core - 8}" height="${DIM.floor - 8}" fill="${f[0] === 'B' ? '#b7c9c6' : '#d8efeb'}"/><path d="M4 98L52 34M4 74L34 34" stroke="#fff" stroke-width="5" opacity=".5"/>
    <text x="30" y="23" text-anchor="middle" font-size="21" font-weight="800" fill="#173f42">${f}</text><g fill="#2f5f5e"><circle cx="12" cy="32" r="3.600"/><path d="M6 44q0-7 6-7t6 7z"/><text x="37" y="44" text-anchor="middle" font-size="20" font-weight="700">${t.byFloor[f]}</text></g>`;
    if (upF) o += `<g class="esc${st === 'ok' ? '' : ' off'}" data-act="esc" data-floor="${f}" role="button" tabindex="0" aria-label="บันไดเลื่อน ${f} ไป ${upF} ${st === 'ok' ? 'ใช้งานได้' : st === 'broken' ? 'พัง' : 'ยังไม่มี'}"><rect x="4" y="46" width="52" height="56" fill="#fff0"/>${escArt(st)}</g>`;
    else if (E.has(s, 'lift')) o += '<rect x="14" y="50" width="32" height="49" fill="#9fd3d8" stroke="#37545a" stroke-width="3"/><path d="M30 50v49" stroke="#37545a" stroke-width="2"/>';
    if (f === 'B1' && E.has(s, 'train')) o += `<g transform="translate(-118,52)"><rect width="112" height="46" rx="8" fill="#fffaf0"/><path d="M0 28h112v8H0z" fill="#2f7fb0"/><path d="M10 8h22v14H10zM40 8h22v14H40zM70 8h22v14H70z" fill="#7fb4ba"/></g>`;
    for (let i = 0; i < n;) {
      const x = E.shopAt(s, f, i), size = x ? E.S[x.id].size : 1, w = DIM.slot * size;
      o += `<g class="slot${s.feverOn && x ? ' hot' : ''}" data-act="slot" data-floor="${f}" data-slot="${i}" ${x ? `data-uid="${x.uid}"` : ''} role="button" tabindex="0" aria-label="${x ? esc(E.S[x.id].name) : 'ล็อกว่าง'} ชั้น ${f} ล็อก ${i + 1}" transform="translate(${DIM.core + i * DIM.slot},0)"><g class="juice" style="transform-origin:${w / 2}px ${DIM.floor / 2}px">${x ? shopCell(E, s, x, t, w) : emptyCell()}<path d="M${w} 4v100" stroke="#173f42" stroke-width="2"/><rect class="ring" x="3" y="5" width="${w - 6}" height="${DIM.floor - 8}"/></g></g>`;
      i += size;
    }
    if (act.length) o += `<path d="M${DIM.core} 2h${n * DIM.slot}" stroke="#ffc845" stroke-width="5"/>`;
    o += `<path d="M0 ${DIM.floor}h${fw}" stroke="#173f42" stroke-width="3"/></g>`;
  }
  o += `<g transform="translate(0,${streetY})">${streetArt(s, E, W)}</g>`;
  if (s.xmasMode) o += snowArt(W, H);
  return { svg: o, W, H, y };
}
