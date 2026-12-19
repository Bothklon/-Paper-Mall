// แปลงชื่อโค้ดเป็นค่าที่ใส่ในช่อง hash ของ data/codes.json: node tools/code-hash.mjs "ชื่อโค้ด" ["ชื่อโค้ด 2" ...]
import { E } from './load.mjs';
for (const t of process.argv.slice(2)) console.log(E.codeHash(t), t.trim().toUpperCase());
