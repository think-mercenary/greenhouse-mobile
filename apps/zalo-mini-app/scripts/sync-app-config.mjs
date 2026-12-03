// Sau `vite build`: chép www/app-config.json (đã có danh sách CSS/JS với tên tệp băm) về app-config.json ở gốc dự án.
// `zmp deploy` kiểm tra danh sách này; nếu để trống sẽ báo "No asset defined… listSyncJS, listAsyncJS, listCSS".
import { copyFileSync, existsSync, readFileSync } from 'node:fs';
if (!existsSync('www/app-config.json')) { console.error('Thiếu www/app-config.json – build chưa thành công'); process.exit(1); }
const c = JSON.parse(readFileSync('www/app-config.json', 'utf8'));
if (!c.listSyncJS?.length || !c.listCSS?.length) { console.error('www/app-config.json chưa có danh sách tệp JS/CSS'); process.exit(1); }
copyFileSync('www/app-config.json', 'app-config.json');
console.log(`Đã cập nhật app-config.json: ${c.listCSS.length} CSS, ${c.listSyncJS.length} JS, ${c.listAsyncJS.length} JS bất đồng bộ`);
