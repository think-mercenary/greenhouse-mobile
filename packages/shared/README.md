# packages/shared

> **Trạng thái: khung, chưa có code.**

Nơi chứa code dùng chung giữa `apps/zalo-mini-app` và `apps/mobile` (React Native), ví dụ:

- Kiểu dữ liệu (types) của Backend API
- API client thuần (không phụ thuộc `zmp-sdk` hay API riêng của RN)
- Hàm tiện ích: format tiền/ngày, map trạng thái đơn hàng/công nợ

Nguyên tắc: **không** import thứ gì phụ thuộc nền tảng (`zmp-sdk`, `react-native`, DOM) vào đây.

Chỉ nên trích code sang đây khi bản Zalo Mini App đã ổn định, tránh tối ưu sớm.
