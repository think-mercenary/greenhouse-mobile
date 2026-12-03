# Lộ trình

## Giai đoạn 1 – Zalo Mini App (`apps/zalo-mini-app`)

Hoàn thiện một bản đầy đủ cho đại lý và nhân sự, dùng chung Backend API. Xem README và DEPLOY trong thư mục app.

## Giai đoạn 2 – React Native (`apps/mobile`)

Một codebase cho Android + iOS. Chỉ bắt đầu sau khi giai đoạn 1 xong.

- [ ] Chốt công cụ: Expo hay React Native CLI
- [ ] Khởi tạo dự án trong `apps/mobile`
- [ ] Trích code dùng chung sang `packages/shared`
- [ ] Đăng nhập + lưu token an toàn
- [ ] Port màn hình đại lý
- [ ] Port màn hình nhân sự
- [ ] Chụp/chọn ảnh chứng từ (màn Công nợ)
- [ ] Build & phát hành lên App Store / Google Play

## Backend

Backend API nằm ở repo/thư mục riêng, hai app dùng chung nên cần đảm bảo CORS/Auth phục vụ cả hai client.
