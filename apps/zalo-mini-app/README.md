# GreenHouse ERP – Zalo Mini App

Phiên bản mobile của GreenHouseVN ERP chạy trong Zalo: **đại lý** đặt hàng, theo dõi đơn, công nợ, gửi bill; **nhân sự** (BGĐ, kế toán, kho, kinh doanh, nhà máy, phòng thí nghiệm) xử lý việc hằng ngày.
Dùng chung **Backend hiện tại** (`newcode/Backend`), không có database hay nghiệp vụ riêng.

Phạm vi: [review-docs/08_ZALO_MINI_APP_SCOPE](../review-docs/08_ZALO_MINI_APP_SCOPE.md) · Thiết kế: [review-docs/09_ZALO_MINI_APP_DESIGN](../review-docs/09_ZALO_MINI_APP_DESIGN.md) · Ảnh: [assets/screenshots](assets/screenshots)

React 18 · TypeScript · Vite 5 · zmp-ui 1.11 · zmp-sdk 2.54 · React Query 5 · Node ≥ 22

## Chạy trên máy (trình duyệt)
```bash
npm ci
cp .env.example .env            # VITE_API_URL=http://localhost:3000/api/v1
npm run dev                     # http://localhost:3001
```
Mở Chrome → F12 → bật chế độ thiết bị (iPhone 12/13/14). Backend phải đang chạy và có `http://localhost:3001` trong `CORS_ORIGINS` (mặc định đã có). Đăng nhập bằng tài khoản seed, ví dụ `dl003`, `ketoan.ha`, `ktkho.minh` (mật khẩu = `SEED_PASSWORD`, xem [LOCAL_SETUP_GUIDE](../LOCAL_SETUP_GUIDE.md)).

| Lệnh | Việc |
|---|---|
| `npm run dev` | Vite dev server (cổng 3001) |
| `npm run typecheck` | Kiểm tra kiểu |
| `npm run build` | Build vào `www/` |
| `npm start` (`zmp start`) | Giả lập Zalo (cần `zmp login`) |
| `npm run deploy` (`zmp deploy`) | Tải bản build lên Zalo |

## Chạy trên Zalo (điện thoại)
Hướng dẫn đầy đủ (chuẩn bị, build, thử, phát hành, lỗi thường gặp): **[DEPLOY.md](DEPLOY.md)**. Tóm tắt:
1. **Backend có tên miền HTTPS công khai**, ví dụ `https://erp.greenhousevn.vn`. Thêm `https://h5.zdn.vn` vào `CORS_ORIGINS` của Backend (Mini App chạy trên miền này).
2. Tạo Zalo App tại developers.zalo.me → bật → tạo **Mini App** tại mini.zalo.me/developers, lấy **Mini App ID**.
3. `.env`: `VITE_API_URL=https://<tên-miền>/api/v1`; tùy chọn `VITE_SUPPORT_PHONE`.
4. `npx zmp login` (đăng nhập tài khoản quản trị Mini App) → `npm run build` → `npx zmp deploy` → chọn bản **Testing / Development**.
5. Quét mã QR bằng Zalo trên điện thoại (tài khoản quản trị / người thử được mời).
6. Phát hành: gửi duyệt trên trang quản lý Mini App (tên, mô tả, biểu tượng 500×500, ảnh chụp – có trong `assets/screenshots`, danh mục, chính sách). App nội bộ cho đại lý: nên đặt chế độ chỉ người được mời.

`app-config.json`: tiêu đề, màu thanh Zalo (`#104E30`, chữ trắng). Đổi ở đây thay vì sửa mã.

### Checklist trên máy thật (chưa thể kiểm khi phát triển)
- [ ] Đăng nhập, đóng hẳn Zalo, mở lại → vẫn đăng nhập (nativeStorage giữ refresh token).
- [ ] Gửi bill: "Thêm ảnh" mở chọn ảnh / camera; ảnh tải lên được (Android + iOS).
- [ ] Màn đại lý → Gọi điện (NVKD) mở trình quay số.
- [ ] Thanh tab dưới không bị che bởi thanh điều hướng Android / vùng an toàn iPhone.
- [ ] Bàn phím số khi nhập tiền, số lượng, cân thực tế.
- [ ] Ngày giao: chọn bằng lịch của máy.

## Cấu trúc
```
src/api        client (Bearer + X-Client: mini-app + tự refresh) · storage (nativeStorage) · session · hooks · cart
src/lib        nav (tab theo vai trò) · status (nhãn dùng chung với web) · format · icons · media (chọn / chụp ảnh)
src/components ui · Shell (tab dưới) · BillPicker · toast
src/pages      common (đơn, công nợ, thanh toán, thông báo, tài khoản) · dealer (trang chủ, sản phẩm, giỏ, đặt đơn) · staff (tổng quan theo vai trò, phê duyệt, đại lý, khách hàng, sản xuất, tồn kho)
```
Thêm màn: tạo trang trong `src/pages`, khai báo route + quyền trong `src/App.tsx`, thêm tab (nếu cần) trong `src/lib/nav.ts`.

## Xác thực
Tài khoản hệ thống (cùng tài khoản web). Backend trả refresh token trong body khi request có header `X-Client: mini-app`; app lưu bằng `nativeStorage` và tự làm mới khi gặp 401. Đăng xuất / đổi mật khẩu sẽ thu hồi phiên.
