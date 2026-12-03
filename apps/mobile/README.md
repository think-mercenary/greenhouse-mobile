# apps/mobile – React Native (Android + iOS)

> **Trạng thái: mới là khung thư mục, chưa có code.** Sẽ bắt đầu sau khi bản Zalo Mini App hoàn thiện.

Một codebase **React Native** duy nhất cho cả Android và iOS (không viết app native riêng từng nền tảng).

## Định hướng công nghệ (đề xuất, chốt khi bắt đầu giai đoạn 2)

| Hạng mục | Đề xuất | Ghi chú |
|---|---|---|
| Framework | React Native + TypeScript | Cùng React/TS với Zalo Mini App nên tái dùng được logic |
| Công cụ | Expo (dev build) hoặc React Native CLI | Quyết định khi khởi tạo |
| Điều hướng | React Navigation | Tương đương react-router bên Mini App |
| Data fetching | TanStack Query | Mini App đã dùng, giữ nguyên cách viết hook |
| State/Storage | Zustand + secure storage (Keychain/Keystore) | Lưu token an toàn |
| Chụp/chọn ảnh chứng từ | react-native-image-picker / expo-image-picker | Thay `zmp-sdk` media |

## Cấu trúc thư mục `src/`

```
src/
├── api/          # API client, hooks (tương ứng zalo-mini-app/src/api)
├── navigation/   # Stack/Tab navigator
├── screens/
│   ├── auth/     # Đăng nhập
│   ├── dealer/   # Màn hình đại lý
│   └── staff/    # Màn hình nhân sự
├── components/   # UI dùng chung
├── hooks/
├── store/
├── theme/        # Màu sắc, font (xanh chủ đạo #104E30)
├── utils/
└── assets/
android/          # Sinh ra khi khởi tạo dự án RN
ios/              # Sinh ra khi khởi tạo dự án RN
```

## Khi bắt đầu giai đoạn 2

1. Khởi tạo dự án RN ngay trong thư mục này (giữ nguyên `src/`).
2. Trích phần dùng chung (types, format, status, API client) từ `apps/zalo-mini-app/src/{api,lib}` sang `packages/shared`.
3. Port từng màn hình từ `apps/zalo-mini-app/src/pages/*` sang `src/screens/*`.
