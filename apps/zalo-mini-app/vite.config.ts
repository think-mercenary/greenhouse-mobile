import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import zaloMiniApp from 'zmp-vite-plugin';
import appConfig from './app-config.json';

// `zmp start` / `zmp deploy` dùng cấu hình này. Đầu ra ./www là thư mục zmp deploy tải lên.
export default defineConfig({
  root: '.',
  base: '',
  // Chỉ truyền phần `app`: plugin tự thêm danh sách tệp build, tránh trùng với danh sách đã đồng bộ vào app-config.json ở gốc.
  plugins: [zaloMiniApp({ app: appConfig.app } as Parameters<typeof zaloMiniApp>[0]), react()],
  build: { outDir: 'www', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
});
