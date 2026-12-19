// เลี้ยงกาแฟผู้พัฒนา และภาพสอนเปิดเกมใน Safari/Chrome (ยกระบบมาจากเกมหอนี้มีเรื่อง)
// ใช้ dialog แยกซ้อนบนแผ่นเดิม ปิดแล้วแผ่นข้างล่าง ชื่อห้าง และโค้ดที่พิมพ์ค้างยังอยู่ครบ ภาพโหลดตอนเปิดเท่านั้น
export const QR = 'assets/support/qr.png', GUIDE = 'assets/support/inapp-guide.jpg';
// เบราว์เซอร์ในแอป Facebook/LINE/IG/TikTok เซฟเสี่ยงหาย
const IN_APP = /FBAN|FBAV|FB_IAB|FBIOS|Instagram|Line\/|; wv\)|MicroMessenger|TikTok|musical_ly/i;
export const isInApp = ua => IN_APP.test(String(ua ?? ''));

export const coffeeBtn = () => '<button class="coffee" data-act="coffee"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 11h1a3 3 0 0 1 0 6h-2M8 3v3M12 3v3"/></svg>เลี้ยงกาแฟผู้พัฒนา</button>';

function popup(title, body, done) {
  document.querySelector('#extra')?.remove();
  const d = document.createElement('dialog');
  d.id = 'extra'; d.className = 'center'; d.setAttribute('aria-labelledby', 'extra-title');
  d.innerHTML = `<div class="head"><h2 id="extra-title">${title}</h2><button class="close" data-x aria-label="ปิด">×</button></div><div class="body">${body}</div><div class="foot"><button class="btn main" data-x>${done}</button></div>`;
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) d.close(); });
  d.addEventListener('close', () => d.remove());
  document.body.append(d); d.showModal();
}
export const coffeeSheet = () => popup('เลี้ยงกาแฟผู้พัฒนา', `<img class="qr" src="${QR}" alt="QR พร้อมเพย์ ค่ากาแฟผู้พัฒนา" width="220" height="220"><p>สแกนจ่ายด้วยแอปธนาคารไหนก็ได้ ใส่เท่าไหร่ก็ได้ เล่นฟรีทั้งเกม ไม่เลี้ยงก็เล่นต่อได้เหมือนเดิม</p><p class="muted">เล่นบนมือถือ: แคปจอนี้ไว้ แล้วเลือกภาพจากอัลบั้มในแอปธนาคาร</p>`, 'กลับไปที่เกม');
export const guideSheet = () => popup('เปิดใน Safari / Chrome', `<ol class="steps"><li>แตะปุ่มเมนู ⋯ หรือ ⋮ ที่มุมจอ</li><li>เลือกเปิดใน Safari, Chrome หรือเบราว์เซอร์</li></ol><p class="muted">มีห้างค้างอยู่ตรงนี้? ไปที่ ตั้งค่า › รหัสย้ายเครื่อง กดสร้างและคัดลอกก่อน แล้วเอาไปวางในเบราว์เซอร์ใหม่</p><img class="guide" src="${GUIDE}" alt="ภาพสอนเปิดเกมใน Safari หรือ Chrome ช่วยกันเซฟหาย" width="1080" height="1350">`, 'เข้าใจแล้ว เล่นต่อ');
