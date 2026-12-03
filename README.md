# greenhouse-mobile

Ứng dụng client của GreenHouseVN ERP (đại lý + nhân sự), dùng chung Backend API.

## Cấu trúc

```
greenhouse-mobile/
├── apps/
│   ├── zalo-mini-app/   # Giai đoạn 1 – ĐANG PHÁT TRIỂN (Vite + React + zmp-sdk)
│   └── mobile/          # Giai đoạn 2 – React Native (Android + iOS), mới là khung, chưa có code
├── packages/
│   └── shared/          # Code dùng chung (types, API client, format...) – dự kiến, chưa có code
├── docs/                # Tài liệu kiến trúc, lộ trình
└── README.md
```

## Lộ trình

| Giai đoạn | Nội dung | Trạng thái |
|---|---|---|
| 1 | Hoàn thiện bản đầy đủ trên **Zalo Mini App** | Đang làm |
| 2 | App **React Native** cho Android + iOS (một codebase) | Mới dựng khung |

Xem chi tiết: [docs/ROADMAP.md](docs/ROADMAP.md) và [apps/mobile/README.md](apps/mobile/README.md).

## Bắt đầu với Zalo Mini App

```bash
cd apps/zalo-mini-app
npm install
cp .env.example .env   # rồi điền VITE_API_URL, ...
npm run dev
```

Hướng dẫn chi tiết: [apps/zalo-mini-app/README.md](apps/zalo-mini-app/README.md), triển khai: [apps/zalo-mini-app/DEPLOY.md](apps/zalo-mini-app/DEPLOY.md).

## Lưu ý bảo mật

- **Không commit** `.env` (chứa `ZMP_TOKEN`, `APP_ID`...). File này đã nằm trong `.gitignore`.
- Chỉ commit `.env.example` với giá trị mẫu.
