# Hướng dẫn deploy GreenHouse Zalo Mini App

Áp dụng cho repo `newcode/zalo-mini-app` (React 18 · Vite 5 · zmp-ui · zmp-sdk · zmp-cli 4).
Mini App dùng chung Backend hiện tại (`newcode/Backend`), không có server riêng.

> Các bước tạo Mini App và deploy lên Zalo **chưa được chạy thử** vì cần tài khoản Zalo Developers của công ty. Những chỗ chưa xác nhận được đều có ghi chú. Nếu giao diện Zalo hoặc câu hỏi của `zmp-cli` khác mô tả, làm theo hướng dẫn trên màn hình.

---

## 1. Chuẩn bị (làm một lần)

### 1a. Backend có tên miền HTTPS công khai
Mini App chạy trên máy chủ của Zalo (`https://h5.zdn.vn`), nên **không gọi được** `localhost` hay IP nội bộ (ví dụ `192.168.1.21:30111`).

Cần:
- Một tên miền, ví dụ `https://erp.greenhousevn.vn`, trỏ về Backend qua reverse proxy, có chứng chỉ SSL hợp lệ.
- Kiểm tra: `https://erp.greenhousevn.vn/api/v1/health` trả `{"status":"ok"}`.

### 1b. Cho phép Mini App gọi Backend (CORS)
Trong biến môi trường của Backend trên server:
```
CORS_ORIGINS=https://<tên-miền-web>,https://h5.zdn.vn
COOKIE_SECURE=true
```
Khởi động lại Backend sau khi sửa.

Kiểm tra nhanh từ máy bất kỳ:
```bash
curl -s -i -X OPTIONS https://erp.greenhousevn.vn/api/v1/auth/login \
  -H "Origin: https://h5.zdn.vn" -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: content-type,x-client,authorization" | grep -i access-control
```
Phải thấy `Access-Control-Allow-Origin: https://h5.zdn.vn`.

### 1b'. Header `X-Client`
Mọi request từ Mini App gửi header `X-Client: mini-app`. Backend dựa vào header này để trả refresh token trong body (Zalo không có cookie), nên **bản Backend chạy trên server phải có thay đổi này** (vẫn nhận cả giá trị cũ `mobile`). Nếu có proxy / gateway phía trước có danh sách header được phép (CORS), phải có `x-client`, `authorization`, `content-type`.

### 1c. Tạo Mini App trên Zalo
1. Vào <https://developers.zalo.me>, đăng nhập Zalo, tạo **Ứng dụng (Zalo App)**, rồi bật ứng dụng trong mục **Cài đặt**.
2. Vào <https://mini.zalo.me/developers>, tạo **Mini App** gắn với Zalo App vừa tạo. Ghi lại **Mini App ID**.
3. Nhập tên (ví dụ "GreenHouse"), mô tả, logo 500×500 px, danh mục (Kinh doanh / Mua sắm).
   Theo tài liệu Zalo, muốn đổi tên, mô tả, logo, banner hay danh mục sau khi tạo thì phải gửi yêu cầu hỗ trợ, nên nhập đúng ngay từ đầu.
4. Nếu trang quản lý có mục **Domain được phép / Request domain**, thêm tên miền Backend vào đó. Tài liệu Zalo hiện hành không nhắc mục này (chưa xác nhận), nhưng nếu có thì phải khai báo.

---

## 2. Cấu hình app

Sửa file `zalo-mini-app/.env` (không commit file này):
```
VITE_API_URL=https://erp.greenhousevn.vn/api/v1
VITE_SUPPORT_PHONE=09xx xxx xxx
```

| Biến | Ý nghĩa |
|---|---|
| `VITE_API_URL` | Địa chỉ Backend, kết thúc bằng `/api/v1`, **bắt buộc HTTPS công khai** khi chạy trong Zalo |
| `VITE_SUPPORT_PHONE` | Số hỗ trợ hiển thị ở màn đăng nhập (tùy chọn) |

Tiêu đề và màu thanh trên của Zalo nằm trong `app-config.json` (hiện để xanh `#104E30`, chữ trắng). Đổi ở đây, không cần sửa mã.

---

## 3. Build và đưa lên Zalo

```bash
cd newcode/zalo-mini-app
npm ci                 # nếu chưa cài
npm run build          # kiểm tra lỗi, tạo thư mục www/
npx zmp login          # hiện mã QR → mở Zalo trên điện thoại quét (tài khoản quản trị Mini App)
npx zmp deploy         # nhập Mini App ID (lần đầu), mô tả phiên bản, chọn Testing
```

- Lần deploy đầu, `zmp-cli` lưu Mini App ID vào `zmp-cli.json`. File này đã nằm trong `.gitignore`.
- Thứ tự câu hỏi chính xác của `zmp deploy` chưa được kiểm chứng; làm theo hướng dẫn trên màn hình.
- Nếu không muốn dùng dòng lệnh: cài **Zalo Mini App Extension** cho VS Code (id `zalo-mini-app.zalo-mini-app`), có sẵn các nút Login / Start / Deploy.
- Có thể chạy giả lập Zalo trên máy trước khi deploy: `npx zmp start`.

---

## 4. Thử trên điện thoại

1. Sau khi deploy bản **Testing**, trang quản lý Mini App (mục **Phiên bản**) có **mã QR**. Quét bằng Zalo (tài khoản quản trị hoặc người thử được mời).
2. Đăng nhập bằng tài khoản hệ thống (giống web), ví dụ `dl003`.
3. Kiểm tra:

| # | Hạng mục | Cách thử | Đạt |
|---|---|---|---|
| 1 | Giữ phiên đăng nhập | Đóng hẳn Zalo, mở lại Mini App → vẫn đăng nhập | ☐ |
| 2 | Chọn / chụp ảnh bill | Công nợ → Gửi bill → "Thêm ảnh" → mở được camera / thư viện, ảnh tải lên được (Android **và** iPhone) | ☐ |
| 3 | Đặt đơn | Đặt một đơn; đăng nhập `ketoan.ha` trên web thấy đơn đó | ☐ |
| 4 | Vùng an toàn | Thanh tab dưới không bị che trên iPhone có tai thỏ và Android có thanh điều hướng | ☐ |
| 5 | Bàn phím số | Ô tiền, số lượng, cân thực tế hiện bàn phím số | ☐ |
| 6 | Chọn ngày | Ngày giao mở lịch của máy | ☐ |
| 7 | Gọi điện | Màn đại lý (tài khoản NVKD) → bấm số điện thoại → mở trình quay số | ☐ |
| 8 | Vai trò nội bộ | Đăng nhập `ketoan.ha`, `ktkho.minh`, `nm.son` → thấy đúng tab của vai trò | ☐ |

Nếu app báo **"Không kết nối được máy chủ"**: kiểm tra lại bước 1a, 1b và `VITE_API_URL`, rồi build và deploy lại.

---

## 5. Phát hành chính thức

1. Trên trang quản lý Mini App, chọn phiên bản đã thử rồi **gửi duyệt**. Chuẩn bị:
   - Ảnh chụp màn hình: có sẵn trong `assets/screenshots/`.
   - Mô tả ngắn, mô tả đầy đủ.
   - Chính sách quyền riêng tư (đường link).
2. App dùng nội bộ cho đại lý nên đặt chế độ hiển thị **chỉ người có link / người được mời**, không công khai trên tìm kiếm Zalo.
3. Sau khi Zalo duyệt: gửi link hoặc mã QR Mini App cho đại lý qua Zalo.

---

## 6. Cập nhật phiên bản sau này

```bash
cd newcode/zalo-mini-app
npm run build
npx zmp deploy         # chọn Testing → thử bằng QR → gửi duyệt lại
```

Thay đổi chỉ ở Backend (nghiệp vụ, dữ liệu) **không cần deploy lại Mini App**. Chỉ deploy lại khi sửa mã trong `zalo-mini-app/`, `.env` hoặc `app-config.json`.

---

## 7. Lỗi thường gặp

| Hiện tượng | Nguyên nhân | Cách xử lý |
|---|---|---|
| "Không kết nối được máy chủ" | Backend không truy cập được từ Internet / không phải HTTPS / `VITE_API_URL` sai | Kiểm tra `…/api/v1/health` từ điện thoại bằng 4G |
| Lỗi CORS (xem bằng công cụ debug của `zmp start`) | Thiếu `https://h5.zdn.vn` trong `CORS_ORIGINS` | Thêm vào và khởi động lại Backend |
| Mở lại app phải đăng nhập lại | `nativeStorage` không lưu được (bản Zalo cũ / SDK) | Cập nhật Zalo; báo lại để kiểm tra |
| Không thêm được ảnh bill | Quyền camera / thư viện bị tắt | Cấp quyền cho Zalo trong Cài đặt điện thoại |
| Đăng nhập bị khóa 15 phút | Nhập sai mật khẩu 5 lần | Đợi, hoặc `admin` mở khóa trên web |

---

## 8. Việc cần chủ tài khoản thực hiện
- Tạo Zalo App và Mini App bằng tài khoản Zalo của công ty (bước 1c).
- Gắn tên miền HTTPS cho Backend và cập nhật `CORS_ORIGINS` (bước 1a, 1b).

Khi có tên miền, cập nhật `VITE_API_URL` trong `.env` rồi làm từ bước 3.

Tài liệu liên quan: [README](README.md) · [Phạm vi Mini App](../review-docs/08_ZALO_MINI_APP_SCOPE.md) · [Thiết kế Mini App](../review-docs/09_ZALO_MINI_APP_DESIGN.md) · [Hướng dẫn chạy local](../LOCAL_SETUP_GUIDE.md)
