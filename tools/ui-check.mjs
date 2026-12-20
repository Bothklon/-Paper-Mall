// เปิดเกมจริงใน Edge/Chrome แบบไม่มีหน้าจอ เล่นด้วยการกดจริง ตรวจเลย์เอาต์ และถ่ายภาพ: npm run test:ui [โฟลเดอร์ภาพ]
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve } from './serve.mjs';
import { E } from './load.mjs';
import { play } from './sim.mjs';

const out = process.argv[2]; if (out) mkdirSync(out, { recursive: true });
const exe = [process.env.BROWSER_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && existsSync(p));
if (!exe) { console.error('ไม่พบเบราว์เซอร์ ตั้ง BROWSER_PATH ก่อน'); process.exit(2); }
const web = await serve(), prof = mkdtempSync(join(tmpdir(), 'mall-')), sleep = ms => new Promise(r => setTimeout(r, ms)), errors = [], fails = [];
const proc = spawn(exe, ['--headless=new', '--edge-skip-compat-layer-relaunch', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', '--host-resolver-rules=MAP copy-mall.test 127.0.0.1', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const code = (text, scope, reward, t) => ({ hash: E.codeHash(text), scope, reward, text: t }); // โค้ดทดสอบ แทน data/codes.json ในเบราว์เซอร์
const CODES = { pageUrl: 'https://example.com/page', list: [code('TEST-CASH', 'perRun', { cash: 5000 }, 'เงินสนับสนุนห้าง +5,000 บาท'), code('TEST-TICKET', 'perRun', { inviteTicket: 1 }, 'ตั๋วส่งเทียบเชิญฟรี 1 ใบ'), code('TEST-SIGN', 'permanent', { perk: 'fanSign' }, 'ป้ายไฟหน้าห้างฉบับแฟนเพจ')] };
const check = (ok, what) => { if (!ok) fails.push(what); };
let ws, snap;
try {
  const port = await new Promise((ok, no) => { let t = ''; proc.stderr.on('data', d => { const m = (t += d).match(/ws:\/\/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]); }); proc.on('exit', () => no(new Error('เบราว์เซอร์ปิดเอง'))); });
  let page; for (let i = 0; i < 100 && !page; i++) { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); if (!page) await sleep(50); }
  ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0; const wait = new Map(), fresh1 = () => E.newGame({ seed: 3, name: 'ห้างทดลอง' });
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text); wait.get(m.id)?.(m); wait.delete(m.id); };
  const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async x => { const m = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (m.error || m.result.exceptionDetails) throw new Error(m.error?.message || m.result.exceptionDetails.exception?.description); return m.result.result.value; };
  const until = async x => { for (let i = 0; i < 160; i++) { if (await ev(x).catch(() => false)) return; await sleep(25); } throw new Error(`รอไม่เจอ: ${x}`); };
  const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: width < 600 });
  const motion = v => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: v }] });
  const open = async (save, meta = save ? { lastSeenVersion: '0.9.0' } : null) => {
    await ev('window.__old=1').catch(() => {});
    if (save !== undefined) await ev(`localStorage.clear();${save ? `localStorage.setItem('paper-mall.save.v1',${JSON.stringify(JSON.stringify(save))});` : ''}${meta ? `localStorage.setItem('paper-mall.meta.v1',${JSON.stringify(JSON.stringify(meta))});` : ''}`);
    await send('Page.navigate', { url: web.url }); await until('!window.__old&&document.documentElement.dataset.ready==="1"');
  };
  const click = async q => { // กดด้วยพิกัดจริง เพื่อจับปุ่มที่โดนบัง
    await ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))'); // รอแผ่นเลื่อนเข้าที่ก่อนวัดพิกัด
    const p = await ev(`(()=>{const e=document.querySelector(${JSON.stringify(q)});if(!e)return null;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,h=document.elementFromPoint(x,y);return{x,y,hit:!!h&&(e.contains(h)||h.contains(e)&&h.closest('[data-act]')===e.closest('[data-act]')),by:h?.outerHTML.slice(0,90)}})()`);
    if (!p) throw new Error(`ไม่พบ ${q}`); if (!p.hit) throw new Error(`ปุ่มโดนบัง ${q}: ${p.by}`);
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 });
  };
  // นาฬิกาเกมในเบราว์เซอร์ทดสอบเร่งได้: __tick(วินาที) เลื่อนเวลาแล้วเรียกจังหวะจริงของเกม ไม่ต้องรอ 7 วินาทีทุกเทิร์น
  const speed = () => ev('+document.querySelector(".clock").dataset.speed'), gauge = () => ev('new DOMMatrix(document.querySelector(".gauge i").style.transform).a');
  const setSpeed = n => ev(`(()=>{const b=document.querySelector(".clock");for(let i=0;i<3&&b.dataset.speed!=="${n}";i++)b.click()})()`);
  const turnNow = () => ev('JSON.parse(localStorage.getItem("paper-mall.save.v1")).turn');
  const endTurn = async () => { await until('!document.querySelector("dialog[open]")'); await sleep(130); if (!await speed()) await click('[data-act=speed]'); const t = await turnNow(); await ev(`(()=>{const g=()=>JSON.parse(localStorage.getItem("paper-mall.save.v1"));for(let i=0;i<60&&g().turn===${t}&&!g().ended;i++)__tick(.2)})()`); await setSpeed(0); check(await turnNow() === t + 1 || await ev('!!JSON.parse(localStorage.getItem("paper-mall.save.v1")).ended'), 'เกจเต็มแล้วไม่จบเทิร์น'); };
  const shot = async n => { if (!out) return; await sleep(230); const m = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(out, `${n}.png`), Buffer.from(m.result.data, 'base64')); };
  snap = shot;
  const audit = async n => {
    const bad = await ev(`(()=>{const o=[],seen=e=>{const r=e.getBoundingClientRect();return r.width&&r.height};
      if(document.documentElement.scrollWidth>innerWidth)o.push('ล้นแนวนอน');
      const root=[...document.querySelectorAll('dialog[open]')].at(-1)||document;
      for(const b of root.querySelectorAll('button'))if(seen(b)){const r=b.getBoundingClientRect();if(r.height<43.5||r.width<43.5)o.push('ปุ่มเล็ก '+b.textContent+Math.round(r.width)+'x'+Math.round(r.height));if(r.left<-1||r.right>innerWidth+1)o.push('ปุ่มหลุดจอ '+b.textContent);if(b.scrollWidth>b.clientWidth+1)o.push('ข้อความล้นปุ่ม '+b.textContent)}
      const w=document.createTreeWalker(root===document?document.body:root,4);while(w.nextNode()){const e=w.currentNode.parentElement;if(!w.currentNode.data.trim()||e.closest('svg,script,noscript,#toast,dialog:not([open])'))continue;if(parseFloat(getComputedStyle(e).fontSize)<14)o.push('ตัวหนังสือเล็ก '+w.currentNode.data)}
      const m=document.querySelector('#world').getCTM();if(Math.abs(m.a-m.d)>1e-4)o.push('สเกลไม่เท่ากัน');return o})()`);
    bad.forEach(b => check(false, `${n}: ${b}`));
  };
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable'); await send('Page.addScriptToEvaluateOnNewDocument', { source: `{let add=0;const now=performance.now.bind(performance),si=window.setInterval;performance.now=()=>now()+add;window.setInterval=(f,ms,...a)=>{if(ms===100)window.__tick=s=>{add+=s*1000;f()};return si(f,ms,...a)}}crypto.getRandomValues=a=>a.fill(5);{const f=window.fetch;window.fetch=(u,...a)=>String(u).endsWith('/codes.json')?Promise.resolve(Response.json(${JSON.stringify(CODES)})):f(u,...a)}` }); // สุ่มคงที่ ผลตรวจจะได้ซ้ำเดิม
  await motion('reduce');
  await size(390, 844); await send('Page.navigate', { url: web.url }); await until('document.documentElement.dataset.ready==="1"');

  // เล่นจริงตั้งแต่หน้าแรก
  await open(null); await shot('01-title'); await audit('หน้าแรก'); await click('[data-act=start]'); await shot('02-turn1'); await audit('เทิร์น 1'); check(await speed() === 0, 'เกมใหม่ไม่ได้เริ่มที่พัก'); await ev('for(let i=0;i<60;i++)__tick(.2)'); check(await turnNow() === 1 && await gauge() === 0, 'พักอยู่แต่เวลาเดิน');
  await click('[data-act=tray]'); await shot('03-tray'); await audit('รับร้าน'); await click('[data-act=pickShop]:enabled'); await shot('04-placing');
  await click('.slot.can'); check(await ev('document.querySelectorAll("[data-uid]").length') === 2, 'วางร้านไม่สำเร็จ'); check(await speed() === 1, 'วางร้านแรกแล้วเวลาไม่เดิน'); await setSpeed(0);
  await click('.slot:not([data-uid])'); await click('[data-act=putHere]:enabled'); check(await ev('document.querySelectorAll("[data-uid]").length') === 3, 'วางจากล็อกว่างไม่สำเร็จ');
  await click('.esc'); await click('[data-act=buyOne]'); check(!await ev('!!document.querySelector(".esc.off")'), 'ซ่อมบันไดไม่สำเร็จ');
  await click('.slot[data-uid]'); await shot('05-shop'); await audit('แผ่นร้าน'); await click('[data-act=close]');
  for (const [a, n] of [['build', 'ต่อเติม'], ['plaza', 'กิจกรรม'], ['goal', 'เป้าหมาย'], ['album', 'ทำเนียบ'], ['settings', 'ตั้งค่า']]) { await click(`[data-act=${a}]`); await audit(n); if (a !== 'goal') await shot(`06-${a}`); await click('[data-act=close]'); }
  await endTurn(); await until('document.querySelector("[data-act=drama],dialog[open] .acts [data-act=close]")');
  if (await ev('!!document.querySelector("dialog[open] .acts [data-act=close]")')) { await click('dialog .acts [data-act=close]'); await until('document.querySelector("[data-act=drama]")'); }
  await shot('07-drama'); await audit('ดราม่า'); await click('[data-act=drama]:enabled'); if (await ev('document.querySelector("dialog").open')) await click('dialog .acts [data-act=close]');
  await endTurn(); await until('document.querySelector(".receipt .sum")'); await shot('08-receipt'); await audit('ใบสรุป'); await click('dialog .acts [data-act=close]');
  const before = await ev('localStorage.getItem("paper-mall.save.v1")'); check(JSON.parse(before).turn === 3, 'เทิร์นไม่เดินเป็น 3');
  await open(); await click('[data-act=continue]'); check(await ev('localStorage.getItem("paper-mall.save.v1")') === before, 'เซฟเปลี่ยนหลังรีเฟรช');
  // รหัสเซฟ: รหัสเสียต้องไม่ทับของเดิม รหัสจริงโหลดกลับได้
  await click('[data-act=settings]'); await ev('document.querySelector("#code").value="PM1.bad"'); await click('[data-act=import]'); check(await ev('localStorage.getItem("paper-mall.save.v1")') === before, 'รหัสเสียไปแก้เซฟ');
  await ev(`document.querySelector("#code").value=${JSON.stringify(E.exportSave(JSON.parse(before)))}`); await click('[data-act=import]'); await click('[data-act=importYes]'); check(JSON.parse(await ev('localStorage.getItem("paper-mall.save.v1")')).cash === JSON.parse(before).cash, 'โหลดรหัสแล้วเงินไม่ตรง');
  // ซูม ปัด และจำค่า
  const ctm = () => ev('(()=>{const m=document.querySelector("#world").getCTM();return[m.a,m.d,m.e,m.f]})()');
  const z0 = await ctm(); await click('[data-act=zoomIn]'); const z1 = await ctm(); check(z1[0] > z0[0] * 1.2 && Math.abs(z1[0] - z1[1]) < 1e-5, 'ซูมเข้าไม่คงสัดส่วน');
  const st = await ev('(()=>{const r=document.querySelector("#stage").getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()');
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: st[0], y: st[1], button: 'left', clickCount: 1 }); for (let i = 1; i < 6; i++) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: st[0] + i * 8, y: st[1], button: 'left', buttons: 1 }); await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: st[0] + 40, y: st[1], button: 'left', clickCount: 1 });
  check((await ctm())[2] > z1[2] + 10, 'ปัดไม่เลื่อน'); check(!await ev('document.querySelector("dialog").open'), 'ปัดแล้วไปเปิดร้าน');
  const touch = (type, d) => send('Input.dispatchTouchEvent', { type, touchPoints: d ? [{ x: st[0] - d, y: st[1], id: 0 }, { x: st[0] + d, y: st[1], id: 1 }] : [] });
  const z2 = await ctm(); await touch('touchStart', 80); await touch('touchMove', 70); await touch('touchMove', 60); await touch('touchEnd', 0); check((await ctm())[0] < z2[0], 'สองนิ้วหุบไม่ซูมออก');
  await click('[data-act=zoomIn]'); const z3 = await ctm(); await open(); await click('[data-act=continue]'); check(Math.abs((await ctm())[0] - z3[0]) < .01, 'ไม่จำค่าซูม');

  // ตึกใหญ่ช่วงท้ายเกม และจอหลายขนาด
  const big = play('smart', 2, 64).s; big.drama = null; big.ended = null;
  const mid = E.newGame({ seed: 4, name: 'ห้างทดลอง' }); Object.assign(mid, { turn: 14, star: 2, rating: 62, cash: 42000, fever: 100, shops: [['books', 'F1', 0], ['cafe', 'F1', 1], ['bakery', 'F1', 2], ['bbq', 'F2', 0], ['clothes', 'F2', 1], ['arcade', 'F2', 2]].map(([i, floor, slot], n) => ({ uid: n + 1, id: i, floor, slot, level: 1 + n % 3, bad: 0, age: 1, earned: 0, last: 0 })) });
  for (const [w, h] of [[360, 640], [390, 660], [390, 844], [1280, 800]]) for (const [n, sv] of [['mid', mid], ['big', big]]) {
    await size(w, h); await open(sv); await click('[data-act=continue]'); await audit(`${n} ${w}x${h}`); await shot(`10-${n}-${w}x${h}`);
    check(await ev('(()=>{const r=document.querySelector("#stage").getBoundingClientRect();return r.height/innerHeight>=.64})()'), `พื้นที่ตึกไม่ถึง 65% ${w}x${h}`);
    const look = await ev(`(()=>{const q=n=>[...document.querySelectorAll('.slot')].find(e=>n===2?e.querySelector('.ring').getAttribute('width')>200:e.querySelector('.ring').getAttribute('width')<200),r=n=>{const e=q(n);if(!e)return null;const b=e.querySelector('.ring').getBBox();return(b.width+6)/(b.height+8)};
      const k=document.querySelector('#world').getCTM().a,sign=Math.min(...[...document.querySelectorAll('.sign,.shopsign')].map(e=>parseFloat(getComputedStyle(e).fontSize)*k));return{one:r(1),two:r(2),sign,run:document.getAnimations().length}})()`);
    check(look.one >= 1.4 && look.one <= 1.5, `สัดส่วนล็อก ${look.one}`); if (look.two) check(look.two > 2.8 && look.two < 3, `สัดส่วนร้าน 2 ล็อก ${look.two}`);
    check(look.sign >= 12, `ป้ายร้านเล็ก ${look.sign.toFixed(1)}px ${n} ${w}`); check(look.run === 0, `ยังขยับตอนลดการเคลื่อนไหว ${look.run}`);
  }
  await size(360, 640); await open(mid); await click('[data-act=continue]'); await click('[data-act=fever]'); check(await ev('!!document.querySelector(".hot")'), 'Fever ไม่ติด'); await shot('11-fever');
  for (const a of ['tray', 'build', 'plaza', 'album']) { await click(`[data-act=${a}]`); await audit(`${a} 360`); await click('[data-act=close]'); }
  // การเคลื่อนไหว: ใช้แค่ transform/opacity ครบทุกอารมณ์ จังหวะไม่พร้อมกัน และแตะร้านแล้วเด้งก่อนเปิดแผ่น
  await motion('no-preference'); await size(390, 844); const moods = structuredClone(mid); moods.star = 1; for (const f in moods.escalators) moods.escalators[f] = 'ok'; moods.shops = [['books', 'F1', 0], ['cafe', 'F1', 1], ['bakery', 'F1', 2], ['bbq', 'F2', 0], ['clothes', 'F2', 1]].map(([i, floor, slot], n) => ({ uid: n + 1, id: i, floor, slot, level: 1 + n % 3, bad: 0, age: 1, earned: 0, last: 0 }));
  await open(moods); await click('[data-act=continue]');
  const mo = await ev(`(()=>{const a=document.getAnimations(),p=new Set();a.forEach(x=>x.effect.getKeyframes().forEach(k=>Object.keys(k).forEach(n=>p.add(n))));['offset','computedOffset','easing','composite'].forEach(n=>p.delete(n));const act=a.filter(x=>x.effect.target.matches('.act,.who'));return{props:[...p],names:[...new Set(a.map(x=>x.animationName))],act:act.length,beats:new Set(act.map(x=>getComputedStyle(x.effect.target).animationDuration+x.effect.getComputedTiming().delay)).size}})()`);
  check(mo.props.every(p => ['transform', 'opacity'].includes(p)), `แอนิเมชันใช้ ${mo.props}`); check(mo.act > 4 && mo.beats === mo.act, 'ตัวละครขยับพร้อมกัน');
  for (const n of ['bounce', 'shiver', 'pm-steps', 'pm-drift', 'pm-pass', 'pm-glint']) check(mo.names.some(x => x === n || x.startsWith(`${n}-`)), `ไม่พบแอนิเมชัน ${n} (มี ${mo.names})`);
  await shot('14-motion'); await click('.slot[data-uid]'); check(await ev('!!document.querySelector(".tap")&&!document.querySelector("dialog").open'), 'แตะร้านแล้วไม่เด้ง'); await until('document.querySelector("dialog").open'); await click('[data-act=close]');
  await endTurn(); await until('document.querySelector(".float")'); await sleep(300); await shot('15-sales'); check(await ev('document.querySelectorAll(".float").length<=5'), 'ยอดขายลอยเกิน 5 ร้าน'); await until('document.querySelector("dialog").open||document.querySelector("#toast.on")');
  // ร้านต้นแบบ 3 ร้าน ครบ 3 เลเวล บนจอ 360 และ 390
  const gold = structuredClone(moods); gold.shops = ['cafe', 'bbq', 'clothes'].flatMap((i, a) => ['F1', 'F2', 'F3'].map((floor, l) => ({ uid: a * 3 + l + 1, id: i, floor, slot: a, level: l + 1, bad: 0, age: 1, earned: 0, last: 0 }))); gold.floors.F3 = 1; gold.star = 3; gold.rating = 90;
  await motion('reduce'); for (const w of [360, 390]) { await size(w, 780); await open(gold); await click('[data-act=continue]'); check(await ev('document.querySelectorAll(".shop").length') === 9, 'ฉากร้านต้นแบบไม่ครบ'); await audit(`ต้นแบบ ${w}`); await shot(`16-gold-${w}`); }
  // ร้านใหญ่ v0.3 ติดคอมโบบนชั้นที่ต่อปีกแล้ว
  const anchor = structuredClone(gold); anchor.star = 4; anchor.floors = { F1: { wing: true, fix: {} }, F2: { wing: true, fix: {} } };
  anchor.shops = [['bowling', 'F2', 0], ['shabu', 'F2', 2], ['arcade', 'F2', 4], ['gym', 'F1', 0], ['spa', 'F1', 2], ['cafe', 'F1', 3]].map(([i, floor, slot], n) => ({ uid: n + 1, id: i, floor, slot, level: n % 3 + 1, bad: 0, age: 1, earned: 0, last: 0 }));
  for (const w of [360, 390]) { await size(w, 780); await open(anchor); await click('[data-act=continue]'); check(await ev('document.querySelectorAll(".slot[data-uid] .glint").length') === 6, 'ร้านใหญ่ไม่ติดคอมโบครบ 6 ร้าน'); await audit(`ร้านใหญ่ ${w}`); await shot(`18-anchor-${w}`); }
  // จุดสูงสุดของท่าเด้ง หัวเจ้าของร้านใหญ่ต้องไม่เกินขอบล่างกันสาด (ฟิตเนสเป็นคานบาง y 18)
  await motion('no-preference'); const tops = await ev(`[...document.querySelectorAll('.shop.bounce')].filter(e=>['gym','shabu','bowling'].includes(e.dataset.shop)).map(e=>{const o=e.querySelector('.owner'),a=o.getAnimations()[0],c=a.effect.getComputedTiming();a.pause();a.currentTime=c.delay+c.duration*20.5;const m=e.getScreenCTM();return[e.dataset.shop,+((o.getBoundingClientRect().top-m.f)/m.d).toFixed(1)]})`);
  console.log('หัวเจ้าของร้านตอนเด้งสูงสุด', tops.join(' ')); check(tops.length === 3, 'วัดท่าเด้งไม่ครบ'); tops.forEach(([n, y]) => check(y >= (n === 'gym' ? 18 : 30), `หัวแตะป้าย ${n} ${y}`)); await shot('18-anchor-bounce'); await motion('reduce');
  await click('.slot[data-uid]'); await audit('แผ่นร้านใหญ่'); await shot('18-anchor-sheet'); await click('[data-act=close]');
  // โลโก้เลเวล 3 ดาวคอมโบ ป้ายเตือน และโคมไฟต้องไม่ทับกัน ทั้งตอนมีและไม่มีป้ายเตือน
  const full = structuredClone(gold); full.shops = [['books', 'cafe', 'bakery'], ['bbq', 'boba', 'dessert'], ['clothes', 'shoes', 'nails']].flatMap((row, l) => row.map((i, slot) => ({ uid: l * 3 + slot + 1, id: i, floor: 'F' + (l + 1), slot, level: 3, bad: 0, age: 1, earned: 0, last: 0 })));
  for (const bad of [0, 3]) {
    full.shops.forEach(x => { x.bad = bad; }); await size(390, 780); await open(full); await click('[data-act=continue]'); await shot(`17-marks-${bad}`);
    const m = await ev(`(()=>{const hit=(a,b)=>{const p=a.getBoundingClientRect(),q=b.getBoundingClientRect();return p.width&&q.width&&Math.min(p.right,q.right)-Math.max(p.left,q.left)>.5&&Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top)>.5};let pairs=0,stars=0;const o=[];for(const c of document.querySelectorAll('.slot')){const e=[...c.querySelectorAll('.neonlogo,.mark,.lamp')];stars+=c.querySelectorAll('.glint').length*c.querySelectorAll('.neonlogo').length;e.forEach((a,i)=>e.slice(i+1).forEach(b=>{pairs++;if(hit(a,b))o.push(c.getAttribute('aria-label')+' '+a.getAttribute('class')+'/'+b.getAttribute('class'))}))}return{o,stars,pairs}})()`);
    check(m.stars >= 3, `ร้านจริงติดคอมโบแค่ ${m.stars}`); m.o.forEach(t => check(false, `เครื่องหมายทับกัน ${t}`));
  }
  await motion('no-preference'); for (const event of [null, 'foodfair', 'bookfair']) {
    await open({ ...full, event }); await click('[data-act=continue]');
    const b = await ev(`(()=>{const r=q=>document.querySelector(q).getBoundingClientRect(),a=document.querySelector('.fx-bus').getAnimations()[0];a.pause();a.currentTime=a.effect.getComputedTiming().delay+3600;return r('.fx-bus').top-r('.plaza').bottom})()`); check(b >= 0, `รถเมล์ทับป้ายลาน ${b}`); await shot(`18-bus-${event || 'plain'}`);
  }
  // รถและคนเดินทุกจังหวะต้องไม่รับการแตะแทนร้านและบันไดเลื่อนชั้น F1
  for (const [w, h] of [[360, 640], [390, 844]]) {
    await size(w, h); await open({ ...full, event: 'bookfair', owned: [...full.owned, 'bus'] }); await click('[data-act=continue]');
    const r = await ev(`(()=>{const fx='.fx-bus,.fx-ped,.fx-crowd',els=[...document.querySelectorAll(fx)],an=els.map(e=>e.getAnimations()[0]).filter(Boolean),T=Math.max(...an.map(a=>a.effect.getComputedTiming().duration)),spots=[...document.querySelectorAll('#world [data-act]')].map(e=>e.getBoundingClientRect());let over=0,hit=0;an.forEach(a=>a.pause());for(let i=0;i<120;i++){an.forEach(a=>{a.currentTime=a.effect.getComputedTiming().delay+T*(1+i/120)});for(const e of els){const b=e.getBoundingClientRect();for(const s of spots){const l=Math.max(b.left,s.left,0),r=Math.min(b.right,s.right,innerWidth),t=Math.max(b.top,s.top),m=Math.min(b.bottom,s.bottom);if(r-l<2||m-t<2)continue;over++;for(const fxp of [.25,.5,.75])for(const fyp of [.25,.5,.75])if(document.elementFromPoint(l+(r-l)*fxp,t+(m-t)*fyp)?.closest(fx))hit++}}}return{over,hit,kinds:new Set(els.map(e=>e.getAttribute('class'))).size}})()`);
    console.log('รถ/คนทับจุดแตะ', JSON.stringify(r)); check(r.kinds === 3 && r.over > 0, `ตรวจรถและคนบังการแตะไม่ครบ ${w}`); check(r.hit === 0, `รถหรือคนบังการแตะ ${r.hit} จุด ${w}`);
  }
  // ระดับเสียงจริงหลังผ่านตัวปรับเสียง: ยอดของเพลงทั้งลูปต้องต่ำกว่าเสียงแตะชัดเจน
  const vol = await ev(`(async()=>{const {createAudio,LOOP_STEPS}=await import('./src/audio.js'),o={};for(const n of ['bgm','tap','open','close']){const C=new OfflineAudioContext(1,44100*(n==='bgm'?38:1),44100),a=createAudio({AudioContext:function(){return C},storage:{getItem:()=>'{"bgm":false}',setItem(){}}});a.unlock();if(n==='bgm')a.renderBgm(37);else{a.sfx(n);await null}const d=(await C.startRendering()).getChannelData(0);o[n]=+d.reduce((m,v)=>Math.max(m,Math.abs(v)),0).toFixed(3)}return o})()`);
  console.log('ยอดเสียง', JSON.stringify(vol)); check(vol.bgm > .01 && vol.bgm < Math.min(vol.tap, vol.open, vol.close) * .75, `เพลงไม่เบากว่าเสียงแตะ ${JSON.stringify(vol)}`);
  // สิ้นปีและฉากจบ
  const last = structuredClone(big); last.turn = 72; last.endless = false; await open(last); await click('[data-act=continue]'); await endTurn();
  for (let i = 0; i < 5 && !await ev('!!document.querySelector("[data-act=newPlus]")'); i++) { await until('document.querySelector("dialog[open] .acts button")'); if (await ev('!!document.querySelector(".me")')) { await shot('12-year'); await audit('สิ้นปี'); } if (await ev('!!document.querySelector("dialog .acts [data-act=close]")')) await click('dialog .acts [data-act=close]'); await sleep(60); }
  await shot('13-ending'); await audit('ฉากจบ'); check(await ev('!!document.querySelector("dialog [data-act=coffee]")'), 'ฉากจบไม่มีปุ่มกาแฟ'); await click('[data-act=endless]'); check(JSON.parse(await ev('localStorage.getItem("paper-mall.save.v1")')).endless, 'Endless ไม่เริ่ม');
  check(await ev('document.querySelector("#hud .date").textContent.includes("73/72")') === false, 'แถบบนขึ้น 73/72');
  // รหัสเซฟแปลกปลอม: ข้อความตอนจบต้องเป็นตัวหนังสือล้วน สคริปต์ห้ามทำงาน
  const xss = '<img src=x onerror="window.__pwned=1">', evil = { ...structuredClone(mid), turn: 73, name: xss, ended: { win: true, title: xss, reason: xss, score: 1, canEndless: true } };
  await open(mid); await click('[data-act=continue]'); await click('[data-act=settings]'); await ev(`document.querySelector("#code").value=${JSON.stringify(E.exportSave(evil))}`); await click('[data-act=import]'); await click('[data-act=importYes]'); await until('document.querySelector("[data-act=newPlus]")'); await sleep(200);
  check(await ev('!window.__pwned&&!document.querySelector("dialog img,#hud img,#world img")&&document.querySelector("dialog .big b").textContent.includes("<img")'), 'สคริปต์จากรหัสเซฟหลุดเข้าเกม'); check(await ev('document.querySelector("#hud .date").textContent.includes("72/72")'), 'จบเกมแล้วเลขเทิร์นไม่ใช่ 72/72'); await shot('19-xss');
  // ป้ายใบ้คอมโบ ค่าดูแลตึก และกิจกรรมตรงฤดู บนจอเล็ก
  const tips = structuredClone(mid); Object.assign(tips, { turn: 17, star: 3, careStar: 3, tray: ['bakery', 'nails', 'dessert'] }); tips.shops = tips.shops.filter(x => x.id !== 'bakery'); await size(360, 640); await open(tips); await click('[data-act=continue]');
  await click('[data-act=tray]'); check(await ev('document.querySelectorAll(".combotip").length') >= 2, 'ไม่มีป้ายใบ้คอมโบ'); await audit('ป้ายใบ้ 360'); await shot('20-tips'); await click('[data-act=close]');
  await click('[data-act=plaza]'); check(await ev('document.querySelector("dialog").textContent.includes("ตรงฤดู!")'), 'ไม่บอกกิจกรรมตรงฤดู'); await audit('กิจกรรม 360'); await shot('21-events'); await click('[data-act=close]');
  await click('[data-act=goal]'); await audit('เป้าหมาย 360'); await shot('22-goal'); await click('[data-act=close]');
  await open({ ...tips, turn: 18 }); await click('[data-act=continue]'); await endTurn(); await until('document.querySelector(".receipt .sum")'); check(await ev('document.querySelector(".receipt").textContent.includes("ค่าดูแลตึก")'), 'ใบสรุปไม่มีค่าดูแลตึก');
  check(await ev('(()=>{const n=[...document.querySelectorAll(".receipt b,.receipt .sum span:last-child")].map(e=>+e.textContent.replace(/[+,]/g,"")),sum=n.pop();return Math.abs(n.reduce((a,b)=>a+b,0)-sum)<=3})()'), 'ใบสรุปบวกแล้วไม่ตรงกับยอดรวม'); await audit('ใบสรุป 360'); await shot('23-upkeep');
  // จบเทิร์นแล้วเปลี่ยนเฉพาะจุด ภาพต้องเหมือนวาดใหม่ทั้งตึก
  for (const [n, sv] of [['กลาง', mid], ['ใหญ่', big]]) {
    await open({ ...structuredClone(sv), drama: null, ended: null }); await click('[data-act=continue]'); await ev('document.querySelector("#world").firstElementChild.__keep=1');
    for (let k = 0; k < 3; k++) {
      await ev('document.querySelector("#toast").textContent=""'); await endTurn(); await until('document.querySelector("dialog[open]")||document.querySelector("#toast").textContent'); // รอผลของเทิร์นจริง ไม่เดาเวลา
      if (!k) await ev('window.__kept=document.querySelector("#world").firstElementChild.__keep');
      const compare = () => ev(`(async()=>{const {world}=await import('/src/art.js'),{createEngine}=await import('/src/engine.js'),d={};for(const k of ['shops','combos','regulars','upgrades','events','brand','codes'])d[k]=await(await fetch('/data/'+k+'.json')).json();
        const s=JSON.parse(localStorage.getItem('paper-mall.save.v1')),el=document.querySelector('#world'),a=el.cloneNode(true),b=el.cloneNode(false);b.innerHTML=world(createEngine(d),s,[]).svg;a.querySelectorAll('.float').forEach(f=>f.parentNode.remove());
        const bare=x=>x.innerHTML.replace(/\\s*--now:[^;"]*;?/g,'').replace(/ style="([^"]*)"/g,(_, v)=>{const c=v.replace(/\\s+/g,'').replace(/;$/,'');return c?' style="'+c+'"':''});const x=bare(a),y=bare(b);let i=0;while(i<x.length&&x[i]===y[i])i++;return x===y?'':x.slice(i-80,i+80)+' <> '+y.slice(i-80,i+80)})()`);
      let diff = await compare(); for (let i = 0; i < 40 && diff; i++) { await sleep(50); diff = await compare(); } // ร้านทยอยเปลี่ยนทีละเฟรม
      check(!diff, `ภาพหลังจบเทิร์นไม่ตรง ${n}: ${diff}`);
      for (let i = 0, calm = 0; i < 40 && calm < 3; i++) { if (!await ev('!!document.querySelector("dialog[open]")')) { calm++; await sleep(100); continue; } calm = 0; await click(await ev('!!document.querySelector("[data-act=drama]")') ? '[data-act=drama]:enabled' : 'dialog .acts [data-act=close]'); await sleep(100); }
    }
    check(await ev('window.__kept===1'), `จบเทิร์นแล้วยังวาดใหม่ทั้งตึก ${n}`);
  }
  // ชุดอีเวนต์: ทุกเรื่องพอดีจอเล็ก เติมชื่อและราคาครบ เลือกแล้วโชว์มุก เงินไม่พอปุ่มจ่ายต้องกดไม่ได้
  for (const d of E.data.events.dramas) {
    const v = structuredClone(mid); Object.assign(v, { turn: d.pick === 'festival' ? 6 : 14, star: 5, cash: 11000, drama: d.id }); v.shops[2].id = 'fastfood'; v.shops[1].id = 'clothes'; await open(v); await click('[data-act=continue]'); await audit(`เรื่อง ${d.id}`);
    check(await ev('!/[{}]|undefined|NaN/.test(document.querySelector("dialog").textContent)'), `ข้อความหลุด ${d.id}`); if (['viral', 'neighborwar', 'festival', 'megamall'].includes(d.id)) await shot(`24-${d.id}`);
    const need = d.choices.filter(c => c.cost * 6 > 11000).length; check(await ev('document.querySelectorAll("[data-act=drama]:disabled").length') === need, `ปุ่มเงินไม่พอ ${d.id}`);
    await click('[data-act=drama]:enabled'); if (d.choices[0].result) { check(await ev(`${JSON.stringify(d.choices.map(c => c.result.split('{')[0]).filter(Boolean))}.some(t=>document.querySelector("dialog").textContent.includes(t))||${d.choices.some(c => c.result.startsWith('{'))}`), `ไม่โชว์มุก ${d.id}`); await audit(`ผล ${d.id}`); if (d.id === 'viral') await shot('25-result'); await click('dialog .acts [data-act=close]'); }
  }
  await open({ ...mid, turn: 15, star: 4, eventLog: { concert: 13 }, requests: ['healthy', 'officegang', 'weekend'].map(who => ({ who, shop: E.R[who].want, until: 18 })) }); await click('[data-act=continue]'); await click('[data-act=plaza]'); check(await ev('document.querySelector("[data-id=concert]").disabled&&!document.querySelector("[data-id=foodfair]").disabled'), 'กิจกรรมเดิมไม่พัก'); await audit('กิจกรรมพัก'); await shot('26-regulars');
  // ปลดล็อกแบรนด์ ทำเนียบร้านค้า นายหน้า และเทียบเชิญ บนจอเล็กและจอปกติ
  const metaKey = 'paper-mall.meta.v1';
  const saved = () => ev('localStorage.getItem("paper-mall.save.v1")').then(JSON.parse), body = q => ev(`document.querySelector(${JSON.stringify(q)})?.textContent||''`);
  const inside = n => ev('[...document.querySelectorAll("dialog .card")].flatMap(c=>{const r=c.getBoundingClientRect();return[...c.children].filter(e=>{const b=e.getBoundingClientRect();return b.left<r.left-1||b.right>r.right+1||b.bottom>r.bottom+1||e.scrollWidth>e.clientWidth+1&&e.tagName!=="svg"}).map(e=>c.textContent.slice(0,30)+" > "+e.className)})').then(o => o.forEach(t => check(false, `${n} ล้นการ์ด ${t}`)));
  const brand = structuredClone(mid); Object.assign(brand, { cash: 90000, tray: ['boba', 'shoes', 'copy'], newInTray: [], unlockedShops: [], newPlus: true, requests: [] });
  for (const [w, h] of [[360, 640], [390, 844]]) {
    const at = `${w}x${h}`; await size(w, h); await open(brand); await click('[data-act=continue]');
    await click('[data-act=album]'); await click('[data-tab=shops]'); await audit(`ทำเนียบร้าน ${at}`); await inside(at); await shot(`27-album-${at}`);
    check(await ev('document.querySelectorAll(".card.brand").length') === 29, 'ทำเนียบไม่ครบ 29 ร้าน'); check(+(await body('[data-tab=shops]')).match(/\d+/)[0] === await ev('document.querySelectorAll(".card.brand:not(.locked)").length'), 'เลขในแท็บไม่ตรงร้านที่ปลด'); check(await ev('document.querySelectorAll(".card.locked").length') > 5, 'ไม่มีการ์ดล็อก');
    check(await ev('!/[{}]|undefined|NaN/.test(document.querySelector("dialog").textContent)'), 'ข้อความหลุดในทำเนียบ'); check((await body('.card.locked')).includes('???'), 'ร้านล็อกไม่ขึ้น ???');
    check(await ev('document.querySelector(".card.locked .shade svg").matches("svg")&&getComputedStyle(document.querySelector(".card.locked .shade svg")).filter.includes("brightness(0)")'), 'ร้านล็อกไม่เป็นเงาดำ'); check((await body('.card.brand .tags .good')).includes('30%'), 'New Game+ ไม่บอกส่วนลด');
    await ev('document.querySelector(".card.locked").scrollIntoView({block:"start"})'); await shot(`28-locked-${at}`); await ev('[...document.querySelectorAll(".card.locked")].at(-1).scrollIntoView({block:"end"})'); await shot(`28-locked-end-${at}`);
    const cash = (await saved()).cash; await click('[data-act=invite][data-id=cafe]'); const sv = await saved(); check(sv.tray[0] === 'cafe' && sv.cash < cash && sv.inviteCooldown === 4, 'เทียบเชิญไม่เข้ารายชื่อ');
    check((await body('[data-act=invite][data-id=bakery]')).includes('เทิร์น') && await ev('document.querySelector("[data-act=invite][data-id=bakery]").disabled'), 'พักเทียบเชิญไม่ล็อกปุ่ม'); await audit(`พักเชิญ ${at}`); await inside(at); await shot(`29-invited-${at}`); await click('[data-act=close]');
    await click('[data-act=tray]'); check((await body('.tags .vip')).includes('เชิญมาพิเศษ'), 'ไม่มีป้ายเชิญมาพิเศษ'); await click('[data-act=scout]'); const sc = await saved(); check(sc.refreshCountThisMonth === 1 && sc.tray[0] === 'cafe', 'นายหน้าไม่ทำงาน');
    await audit(`นายหน้า ${at}`); await inside(at); await ev('document.querySelector("[data-act=scout]").scrollIntoView({block:"end"})'); await shot(`30-scout-${at}`);
    await open({ ...brand, cash: 100, tray: ['cafe', 'it', 'toys'], invitedShopId: 'cafe', unlockedShops: ['it', 'toys'], newInTray: ['it'] }); await click('[data-act=continue]'); await click('[data-act=tray]');
    check((await body('.tags .new')).includes('แบรนด์ใหม่') && await ev('!!document.querySelector(".tags .vip")'), 'ป้ายในรายชื่อไม่ครบ'); check(await ev('document.querySelector("[data-act=scout]").disabled') && (await body('[data-act=scout]')).includes('เงินไม่พอ'), 'เงินไม่พอยังจ้างนายหน้าได้'); await audit(`รายชื่อเงินไม่พอ ${at}`); await inside(at); await shot(`31-poor-${at}`);
  }
  // อัปเกรดร้านจนปลดล็อก: แถบแจ้งขึ้นด้านบน แล้วทำเนียบเปิดแท็บร้านค้ารอ
  const tutor = { ...structuredClone(brand), star: 2, rating: 62 }; tutor.shops.forEach(x => { x.level = 1; }); await size(360, 640); await open(tutor); await click('[data-act=continue]'); await click('.slot[data-uid="1"]'); await until('document.querySelector("[data-act=level]")'); await click('[data-act=level]');
  check((await body('#brand-toast.on')).includes(E.S.tutor.name), 'ไม่แจ้งปลดล็อก'); await until('(()=>{const r=document.querySelector("#brand-toast").getBoundingClientRect();return r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<innerHeight/2})()'); // แผ่นเลื่อนขึ้นเสร็จแล้วแถบต้องอยู่ด้านบน
  await shot('32-unlock');
  if (await ev('document.querySelector("dialog").open')) await click('[data-act=close]'); await click('[data-act=album]'); check(await ev('document.querySelector("[data-tab=shops]").getAttribute("aria-pressed")') === 'true', 'ปลดล็อกแล้วไม่เปิดแท็บร้านค้า'); await click('[data-act=close]');
  // ทำเนียบถาวรโดนแก้: ห้ามมีสคริปต์และนับเกิน / 1 ดาวไม่มีปุ่มเชิญ / เก็บครบ 27
  const setMeta = v => ev(`localStorage.setItem(${JSON.stringify(metaKey)},${JSON.stringify(JSON.stringify({ lastSeenVersion: '0.9.0', ...v }))})`);
  await open({ ...fresh1() }); await setMeta({ high: 1, combos: [xss], discoveredShops: [xss, '__proto__', 'cinema', 'cinema', null] }); await open(); await click('[data-act=continue]'); await click('[data-act=album]'); await click('[data-tab=shops]');
  check((await body('[data-tab=shops]')).includes('11/29'), `ทำเนียบถาวรนับผิด ${await body('[data-tab=shops]')}`); check(await ev('!window.__pwned&&!document.querySelector("dialog img")&&!document.querySelector("[data-act=invite]")'), 'ทำเนียบถาวรหลุดหรือ 1 ดาวเชิญได้'); await audit('ทำเนียบ 1 ดาว'); await shot('33-star1');
  await setMeta({ discoveredShops: E.data.shops.map(d => d.id) }); await open(); await click('[data-act=continue]'); await click('[data-act=album]'); await click('[data-tab=shops]'); check((await body('dialog')).includes('ครบ 29 ร้าน'), 'เก็บครบแล้วไม่บอก'); await audit('ทำเนียบครบ'); await inside('ครบ'); await shot('34-complete');
  // โค้ดรับของ: ถูก ผิด ซ้ำ กด Enter ตั๋วเชิญฟรี และป้ายถาวรที่อยู่ข้ามรอบ
  for (const [w, h] of [[360, 640], [390, 844]]) {
    const n = `${w}x${h}`, msg = () => ev('document.querySelector("#redeem-msg").textContent'), put = async t => { await ev(`document.querySelector("#redeem").value=${JSON.stringify(t)}`); await click('[data-act=redeem]'); return msg(); };
    const fits = what => ev('(()=>{const b=document.querySelector("dialog .body").getBoundingClientRect();return [...document.querySelectorAll("#redeem,[data-act=redeem],#redeem-msg,.pagelink")].every(e=>{const r=e.getBoundingClientRect();return r.left>=b.left&&r.right<=b.right&&e.scrollWidth<=e.clientWidth+1})})()').then(ok => check(ok, `ช่องโค้ดล้น ${what} ${n}`));
    await size(w, h); await open({ ...structuredClone(brand), inviteCooldown: 3, cash: 100 }); await setMeta({}); await open(); await click('[data-act=continue]'); await click('[data-act=settings]'); await audit(`โค้ด ${n}`); await fits('ว่าง'); await shot(`38-redeem-${n}`);
    check(await ev('(()=>{const a=document.querySelector(".pagelink");return a.target==="_blank"&&a.rel.includes("noopener")&&a.href==="https://example.com/page"&&a.getBoundingClientRect().height>=44})()'), `ลิงก์เพจ ${n}`);
    check((await put('NOPE')).includes('ไม่ถูกต้อง'), `โค้ดผิดไม่บอก ${n}`); await fits('ผิด'); await shot(`39-wrong-${n}`);
    check((await put('  test-cash ')).includes('+5,000') && (await saved()).cash === 5100, `โค้ดเงิน ${n}`); await fits('สำเร็จ'); await audit(`รับโค้ด ${n}`); await shot(`40-ok-${n}`);
    check((await put('TEST-CASH')).includes('ใช้โค้ดนี้ไปแล้ว') && (await saved()).cash === 5100, `โค้ดซ้ำ ${n}`); await fits('ซ้ำ'); await put('test-ticket');
    await ev('document.querySelector("#redeem").value="test-sign";document.querySelector("#redeem").focus()'); for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    check((await msg()).includes('ป้ายไฟ') && await ev('!!document.querySelector("#world .fansign")'), `กด Enter หรือป้ายไม่ขึ้น ${n}`); await click('[data-act=close]'); await shot(`41-sign-${n}`);
    await click('[data-act=album]'); await click('[data-tab=shops]'); check((await body('[data-act=invite]:enabled')).includes('ตั๋วฟรี'), `ปุ่มตั๋วฟรี ${n}`); await audit(`ตั๋วฟรี ${n}`); await click('[data-act=invite]:enabled'); { const x = await saved(); check(x.cash === 5100 && x.inviteTickets === 0 && x.inviteCooldown === 3 && !!x.invitedShopId, `ใช้ตั๋วผิด ${n}`); } await click('[data-act=close]');
    await click('[data-act=settings]'); await sleep(250); await click('[data-act=restartAsk]'); await click('[data-act=restart]'); check((await saved()).redeemedCodes.length === 0 && await ev('!!document.querySelector("#world .fansign")'), `รอบใหม่รีเซ็ตผิด ${n}`); await shot(`42-newrun-${n}`);
    await click('[data-act=settings]'); check((await put('TEST-SIGN')).includes('เครื่องนี้ใช้'), `โค้ดถาวรซ้ำได้ ${n}`); check((await put('TEST-CASH')).includes('รับสำเร็จ'), `รอบใหม่ใช้โค้ดต่อรอบไม่ได้ ${n}`); await open(); check(await ev('!!document.querySelector("#world .fansign")'), `รีเฟรชแล้วป้ายหาย ${n}`);
  }
  // เครดิตผู้สร้าง และแถบเตือนเมื่อเกมอยู่ผิดเว็บ (โดเมนจำลองชี้กลับเครื่องนี้)
  const creditOk = n => ev('(()=>{const c=document.querySelector("dialog .credit"),b=document.querySelector("dialog .body"),r=c.getBoundingClientRect(),q=b.getBoundingClientRect();c.scrollIntoView({block:"end"});return c.textContent.includes("© Bothklon")&&c.scrollWidth<=c.clientWidth&&r.left>=q.left&&r.right<=q.right})()').then(ok => check(ok, `เครดิตล้น ${n}`));
  const gap = n => ev('(()=>{const b=document.querySelector("#notice").getBoundingClientRect(),d=document.querySelector("dialog"),t=(d.open?d:document.querySelector("#app")).getBoundingClientRect(),a=document.querySelector("#notice a"),r=a.getBoundingClientRect();return b.top===0&&b.width===innerWidth&&t.top>=b.bottom-1&&t.bottom<=innerHeight+1&&a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))&&r.height>=44&&a.href==="https://bothklon.github.io/-Paper-Mall/"&&!document.querySelector("#notice button")})()').then(ok => check(ok, `แถบเตือนบังหรือกดไม่ได้ ${n}`));
  for (const [w, h] of [[360, 640], [390, 844]]) for (const bad of [false, true]) {
    const n = `${w}x${h}${bad ? ' เว็บอื่น' : ''}`, f = `${w}x${h}${bad ? '-copy' : ''}`; await size(w, h); for (let i = 0; i < 2; i++) { await ev('window.__old=1'); await send('Page.navigate', { url: bad ? web.url.replace('127.0.0.1', 'copy-mall.test') : web.url }); await until('!window.__old&&document.documentElement.dataset.ready==="1"'); if (!i) await ev('localStorage.clear()'); } // รอบแรกล้างเซฟของโดเมนนั้น
    check(await ev('!!document.querySelector("#notice")') === bad, `แถบเตือนขึ้นผิดเว็บ ${n}`); await shot(`35-title-${f}`); await audit(`หน้าแรก ${n}`); await creditOk(n); if (bad) { await sleep(250); await gap(`หน้าแรก ${n}`); }
    await click('[data-act=start]'); if (bad) { await gap(`ในเกม ${n}`); await shot(`36-play-${f}`); }
    await click('[data-act=settings]'); await audit(`ตั้งค่า ${n}`); await creditOk(`ตั้งค่า ${n}`); if (bad) { await sleep(250); await gap(`ตั้งค่า ${n}`); } await shot(`37-settings-${f}`); await click('[data-act=close]'); if (bad) await gap(`ปิดแผ่น ${n}`);
  }
  // เลี้ยงกาแฟผู้พัฒนา และภาพสอนเปิดใน Safari/Chrome: ปิดแล้วแผ่นเดิมต้องอยู่ครบ
  const plainUA = await ev('navigator.userAgent'), gone = '!document.querySelector("#extra")', loaded = q => until(`(()=>{const i=document.querySelector("#extra ${q}");return i&&i.complete&&i.naturalWidth>0})()`);
  const extraOk = n => ev('(()=>{const d=document.querySelector("#extra"),r=d.getBoundingClientRect(),f=d.querySelector(".foot .btn").getBoundingClientRect(),b=d.querySelector(".body");return r.top>=0&&r.bottom<=innerHeight+1&&f.bottom<=r.bottom&&b.scrollWidth<=b.clientWidth})()').then(ok => check(ok, `แผ่นซ้อนล้น ${n}`));
  for (const [w, h] of [[360, 640], [390, 844]]) {
    const n = `${w}x${h}`; await size(w, h); await open(null); await open(null); check(await ev(gone), `เบราว์เซอร์ปกติเด้งภาพสอน ${n}`);
    await ev('document.querySelector("#mall").value="ห้างทดสอบ"'); await click('[data-act=coffee]'); await loaded('.qr'); await audit(`กาแฟ ${n}`); await extraOk(`กาแฟ ${n}`); await shot(`43-coffee-${n}`);
    check(await ev('(()=>{const r=document.querySelector(".qr").getBoundingClientRect(),b=document.querySelector("#extra .body").getBoundingClientRect();return Math.abs(r.width-r.height)<1&&r.width>=200&&r.top>=b.top&&r.bottom<=b.bottom})()'), `QR เห็นไม่เต็ม ${n}`);
    await click('#extra .foot [data-x]'); await until(gone); check(await ev('document.querySelector("#sheet").open&&document.querySelector("#mall").value==="ห้างทดสอบ"'), `ปิดกาแฟแล้วหน้าแรกหาย ${n}`);
    await click('[data-act=start]'); await click('[data-act=settings]'); await sleep(250); await click('[data-act=guide]'); await loaded('.guide'); await audit(`ภาพสอน ${n}`); await extraOk(`ภาพสอน ${n}`); await click('#extra .close'); await until(gone);
    await click('[data-act=coffee]'); await loaded('.qr'); await click('#extra .close'); await until(gone); check(await ev('document.querySelector("#sheet").open'), `ปิดกาแฟแล้วตั้งค่าหาย ${n}`);
    await send('Emulation.setUserAgentOverride', { userAgent: `${plainUA} [FBAN/FBIOS;FBAV/480.0]` }); await open(); await loaded('.guide'); await audit(`เปิดในแอป ${n}`); await extraOk(`เปิดในแอป ${n}`); await shot(`44-guide-${n}`);
    await click('#extra .foot [data-x]'); await until(gone); await click('[data-act=continue]'); check(await ev('!document.querySelector("dialog[open]")'), `ปิดภาพสอนแล้วเล่นต่อไม่ได้ ${n}`); await send('Emulation.setUserAgentOverride', { userAgent: plainUA });
  }
  await ev('window.__old=1'); await send('Page.navigate', { url: web.url }); await until('!window.__old&&document.documentElement.dataset.ready==="1"');
  // เดินเวลาอัตโนมัติ: จังหวะจริง ระบบพัก เดินต่อ พักเอง และขนาดปุ่ม
  const cs = { ...structuredClone(mid), tray: ['boba', 'nails', 'dessert'], floors: { ...mid.floors, F2: { wing: true, fix: {} } } };
  for (const [w, h] of [[360, 640], [390, 844]]) {
    const n = `${w}x${h}`, go = () => ev('for(let i=0;i<5;i++)__tick(.2)'), same = (a, b) => Math.abs(a - b) < .002; await size(w, h); await open(cs); await click('[data-act=continue]');
    check(await speed() === 0, `โหลดเซฟแล้วไม่พัก ${n}`); await audit(`เวลาพัก ${n}`); await shot(`45-pause-${n}`);
    await click('[data-act=speed]'); check(await speed() === 1, `กดแล้วไม่เป็น 1x ${n}`); await go(); await go(); await go(); await audit(`เวลา 1x ${n}`); await shot(`46-1x-${n}`);
    const still = async (what, back) => { await ev('__tick(0)'); const a = await gauge(), t = await turnNow(); await ev('for(let i=0;i<90;i++)__tick(.2)'); check(same(await gauge(), a) && await turnNow() === t && await speed() === 1, `ไม่พักตอน${what} ${n}`); await back(); await ev('__tick(0)'); const b = await gauge(); check(b >= a - .001 && b < a + .12, `กลับจาก${what}แล้วเกจกระโดด ${a} > ${b} ${n}`); await go(); check(await gauge() > b + .1 || await turnNow() > t, `ปิด${what}แล้วไม่เดินต่อ ${n}`); await setSpeed(0); await ev('document.querySelector(".clock").click()'); };
    const shut = () => click('#sheet .close'), fresh = async () => { await open(cs); await click('[data-act=continue]'); await setSpeed(1); await go(); };
    for (const a of ['tray', 'build', 'plaza', 'goal', 'album', 'settings']) { await fresh(); await click(`[data-act=${a}]`); await sleep(220); await still(a, shut); }
    await fresh(); await click('.slot[data-uid]'); await until('document.querySelector("dialog").open'); await sleep(220); await still('ข้อมูลร้าน', shut);
    for (const a of ['coffee', 'guide']) { await fresh(); await click('[data-act=settings]'); await sleep(250); await click(`[data-act=${a}]`); await sleep(220); await still(a, async () => { await click('#extra .close'); await ev('__tick(.2)'); await shut(); }); }
    await fresh(); await click('[data-act=tray]'); await sleep(220); await click('[data-act=pickShop]:enabled'); await audit(`วางร้าน ${n}`); await shot(`47-placing-${n}`); await still('โหมดวางร้าน', () => click('[data-act=cancelPlace]'));
    await fresh(); await click('.slot[data-uid]'); await until('document.querySelector("dialog").open'); await sleep(220); await click('[data-act=moveShop]'); await still('โหมดย้ายร้าน', () => click('[data-act=cancelPlace]'));
    const hide = v => ev(`Object.defineProperty(document,"hidden",{configurable:true,get:()=>${v}});document.dispatchEvent(new Event("visibilitychange"))`); await fresh(); await hide(true); await still('พับจอ', () => hide(false));
    await fresh(); await setSpeed(0); const g0 = await gauge(); await click('[data-act=tray]'); await sleep(220); await shut(); await go(); check(await speed() === 0 && same(await gauge(), g0), `กดพักเองแล้วเวลาเดินหลังปิดแผ่น ${n}`);
    // สิ้นเดือน: ใบสรุปขึ้น เวลาหยุด ปิดแล้วเดินต่อ 2x
    await open({ ...cs, turn: 18, rngSeed: 1 }); await click('[data-act=continue]'); await setSpeed(2); await ev('for(let i=0;i<40&&JSON.parse(localStorage.getItem("paper-mall.save.v1")).turn===18;i++)__tick(.2)'); await until('document.querySelector(".receipt .sum")'); await ev('for(let i=0;i<60;i++)__tick(.2)'); check(await turnNow() === 19 && await speed() === 2, `ใบสรุปไม่หยุดเวลา ${n}`);
    for (let i = 0; i < 8; i++) { await sleep(250); if (!await ev('!!document.querySelector("dialog[open]")')) break; await ev('for(let i=0;i<60;i++)__tick(.2)'); check(await turnNow() === 19, `ป๊อปอัปปลายเทิร์นไม่หยุดเวลา ${n}`); await click(await ev('!!document.querySelector("[data-act=drama]")') ? '[data-act=drama]:enabled' : 'dialog .acts [data-act=close]'); }
    await go(); check(await gauge() > .2 && await speed() === 2, `ปิดใบสรุปแล้วไม่เดินต่อ ${n}`); await audit(`เวลา 2x ${n}`); await shot(`48-2x-${n}`);
  }
  // จับเวลาจริงโดยไม่เร่ง และแตะปุ่มระหว่างยอดขายลอยต้องไม่หาย
  for (const [v, sec] of [[2, 3.5], [1, 7]]) { await open({ ...cs, turn: 17 }); await click('[data-act=continue]'); await setSpeed(v); const took = await ev('new Promise(r=>{const a=Date.now(),i=setInterval(()=>{if(JSON.parse(localStorage.getItem("paper-mall.save.v1")).turn===18){clearInterval(i);r((Date.now()-a)/1000)}else if(Date.now()-a>15000)r(99)},20)})'); console.log(`${v}x ใช้จริง`, took, 'วินาที'); check(Math.abs(took - sec) < .6, `จังหวะ ${v}x ${took}`); }
  check(await ev('localStorage.getItem("paper-mall.speed")') !== '2', 'ความเร็วที่จำไว้ไม่ตามที่ใช้'); await motion('no-preference'); await open({ ...cs, turn: 17 }); await click('[data-act=continue]'); await endTurn(); await click('[data-act=build]'); check(!await ev('document.querySelector("dialog").open'), 'แผ่นเปิดแทรกตอนเทิร์นยังไม่จบ'); await until('document.querySelector("dialog").open'); await motion('reduce');
  // หน้าต่าง "มีอะไรใหม่" เด้งครั้งเดียวเฉพาะผู้เล่นที่มีเซฟเก่า และบันทึกลง meta.v1
  await open(cs, {}); await click('[data-act=continue]'); await until('document.querySelector("dialog[open]")');
  check((await ev('document.querySelector("#sheet-title")?.textContent || ""')).includes('0.9.0'), 'ไม่ขึ้นหน้าต่างมีอะไรใหม่ v0.9.0');
  await audit('มีอะไรใหม่ v0.9.0');
  check((await ev('JSON.parse(localStorage.getItem("paper-mall.meta.v1") || "{}").lastSeenVersion')) === '0.9.0', 'ไม่บันทึก lastSeenVersion');
  await click('dialog .acts [data-act=close]');
  await open(); await click('[data-act=continue]'); await sleep(150);
  check(!await ev('!!document.querySelector("dialog[open]")'), 'หน้าต่างมีอะไรใหม่เด้งซ้ำ');
  // เซฟพังต้องยังเปิดเกมได้
  await ev('localStorage.setItem("paper-mall.save.v1","{พัง");window.__old=1'); await send('Page.navigate', { url: web.url }); await until('!window.__old&&document.querySelector("[data-act=start]")'); check(await ev('!!localStorage.getItem("paper-mall.save.v1.broken")'), 'ไม่สำรองเซฟที่พัง');
} catch (e) { fails.push(e.message); await snap?.('99-fail').catch(() => {}); } finally {
  const gone = new Promise(r => proc.once('exit', r)); ws?.close(); proc.kill(); web.close(); await Promise.race([gone, sleep(3000)]);
  try { rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { /* Windows ยังจับไฟล์อยู่ ปล่อยให้ระบบล้างเอง */ }
}
[...new Set(fails)].forEach(f => console.log('ไม่ผ่าน:', f)); errors.forEach(e => console.log('error:', e));
console.log(fails.length || errors.length ? 'UI ไม่ผ่าน' : 'UI ผ่านทั้งหมด'); process.exitCode = fails.length || errors.length ? 1 : 0;
