import { nativeStorage } from 'zmp-sdk/apis';

/**
 * Lưu trữ trên máy. Trong Zalo Mini App không có localStorage / cookie (theo tài liệu Zalo),
 * nên dùng nativeStorage của zmp-sdk; chạy thử bằng trình duyệt thường thì rơi về localStorage.
 */
export const storage = {
  get(key: string): string | null {
    try { const v = nativeStorage.getItem(key); if (v) return v; } catch { /* ngoài Zalo */ }
    try { return window.localStorage.getItem(key); } catch { return null; }
  },
  set(key: string, value: string) {
    try { nativeStorage.setItem(key, value); return; } catch { /* ngoài Zalo */ }
    try { window.localStorage.setItem(key, value); } catch { /* bỏ qua */ }
  },
  remove(key: string) {
    try { nativeStorage.removeItem(key); } catch { /* ngoài Zalo */ }
    try { window.localStorage.removeItem(key); } catch { /* bỏ qua */ }
  },
};
