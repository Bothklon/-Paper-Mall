// © 2026 Bothklon · All Rights Reserved · ฉบับทางการ https://bothklon.github.io/-Paper-Mall/
// เครดิตผู้สร้าง และแถบเตือนเมื่อเกมถูกนำไปเปิดบนเว็บอื่น (เช็กครั้งเดียวตอนเปิด ไม่บล็อกการเล่น)
export const OFFICIAL_URL = 'https://bothklon.github.io/-Paper-Mall/';
const SHORT = 'bothklon.github.io/-Paper-Mall';
const ALLOWED = ['bothklon.github.io', 'localhost', '127.0.0.1', '']; // '' = เปิดจาก file://
export const isOfficialHost = host => ALLOWED.includes(String(host ?? '').toLowerCase());
export const CREDIT = `<p class="credit">© Bothklon · เล่นฉบับทางการที่ <span>${SHORT}</span></p>`;

// คืนแถบเตือน หรือ null ถ้าเป็นเว็บทางการ ความสูงแถบอยู่ใน --notice ให้หน้าเกมเลื่อนลงมาหลบ
export function unofficialNotice(host = location.hostname) {
  if (isOfficialHost(host)) return null;
  const el = document.createElement('div');
  el.id = 'notice'; el.setAttribute('role', 'alert');
  el.innerHTML = `<span>หน้านี้ไม่ใช่เว็บทางการของเกม สามารถเล่นเวอร์ชันจริงและอัปเดตล่าสุดได้ที่ ${SHORT}</span><a href="${OFFICIAL_URL}" target="_top">ไปเว็บหลัก</a>`;
  const fit = () => document.documentElement.style.setProperty('--notice', `${el.offsetHeight}px`);
  document.body.append(el); fit(); addEventListener('resize', fit);
  return el;
}
