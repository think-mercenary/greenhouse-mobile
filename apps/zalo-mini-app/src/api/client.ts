import { storage } from './storage';

/**
 * Lớp gọi Backend GreenHouse ERP (dùng chung với web).
 * - Access token: bộ nhớ; refresh token: nativeStorage. Mọi request gửi header `X-Client: mini-app`
 *   để Backend trả refresh token trong body (Mini App không có cookie).
 * - 401 → tự làm mới phiên một lần rồi gọi lại.
 */
export const API = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/$/, '');
export interface SessionUser { id: string; username: string; name: string; roles: string[]; roleNames: string[]; dealerId?: string; permissions: string[]; mustChangePassword: boolean }
export class ApiError extends Error { constructor(public status: number, message: string, public code?: string) { super(message); } }

const RT = 'gh_rt';
let access = '';
let onExpired: () => void = () => undefined;
let refreshing: Promise<{ user: SessionUser } | null> | null = null;
export const setOnExpired = (f: () => void) => { onExpired = f; };
export const hasRefresh = () => !!storage.get(RT);
export function saveSession(r: { accessToken: string; refreshToken: string }) { access = r.accessToken; storage.set(RT, r.refreshToken); }
export function clearSession() { access = ''; storage.remove(RT); }

/** Nhiều request 401 cùng lúc chỉ làm mới một lần. */
export function refresh(): Promise<{ user: SessionUser } | null> {
  const rt = storage.get(RT);
  if (!rt) return Promise.resolve(null);
  refreshing ??= fetch(`${API}/auth/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Client': 'mini-app' }, body: JSON.stringify({ refreshToken: rt }) })
    .then(async (r) => { if (!r.ok) { if (r.status === 401) clearSession(); return null; } const d = await r.json(); saveSession(d); return { user: d.user as SessionUser }; })
    .catch(() => null)
    .finally(() => { setTimeout(() => { refreshing = null; }, 0); });
  return refreshing;
}

async function raw(path: string, init: RequestInit = {}, retry = true): Promise<Response> {
  if (!API) throw new ApiError(0, 'Chưa cấu hình địa chỉ máy chủ (VITE_API_URL).');
  let r: Response;
  try { r = await fetch(API + path, { ...init, headers: { 'X-Client': 'mini-app', ...(init.headers ?? {}), ...(access ? { Authorization: `Bearer ${access}` } : {}) } }); }
  catch { throw new ApiError(0, 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'); }
  if (r.status === 401 && retry && !path.startsWith('/auth/login')) {
    if (await refresh()) return raw(path, init, false);
    clearSession(); onExpired();
  }
  if (!r.ok) {
    const d = await r.json().catch(() => null);
    const ms: string[] = Array.isArray(d?.message) ? d.message : d?.message ? [d.message] : [`Lỗi máy chủ (${r.status})`];
    throw new ApiError(r.status, ms.join('; '), d?.code);
  }
  return r;
}
async function json<T>(method: string, path: string, body?: unknown): Promise<T> {
  const r = await raw(path, { method, ...(body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  const t = await r.text();
  return (t ? JSON.parse(t) : null) as T;
}
export const get = <T = any>(p: string) => json<T>('GET', p);
export const post = <T = any>(p: string, b: unknown = {}) => json<T>('POST', p, b);
export const put = <T = any>(p: string, b: unknown) => json<T>('PUT', p, b);
export const patch = <T = any>(p: string, b: unknown) => json<T>('PATCH', p, b);

export async function login(username: string, password: string) {
  const r = await json<{ accessToken: string; refreshToken: string; user: SessionUser }>('POST', '/auth/login', { username, password });
  saveSession(r);
  return r.user;
}
export async function logout() {
  const rt = storage.get(RT);
  await fetch(`${API}/auth/logout`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Client': 'mini-app' }, body: JSON.stringify({ refreshToken: rt }) }).catch(() => undefined);
  clearSession();
}
export async function changePassword(currentPassword: string, newPassword: string) {
  const r = await post<{ accessToken: string; refreshToken: string; user: SessionUser }>('/auth/change-password', { currentPassword, newPassword });
  saveSession(r);
  return r.user;
}
/** Tải ảnh lên (bill thanh toán, ảnh KCS…): trả về id tệp để gửi kèm nghiệp vụ. */
export async function upload(file: Blob, name = 'anh.jpg'): Promise<{ _id: string; name: string; mime: string }> {
  const f = new FormData();
  f.append('file', file, name);
  return (await raw('/files', { method: 'POST', body: f })).json();
}
/** Ảnh cần token nên tải về blob rồi tạo URL tạm. */
export const fileUrl = async (id: string) => URL.createObjectURL(await (await raw(`/files/${id}`)).blob());
export const qs = (o: Record<string, unknown>) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== null && v !== '') p.set(k, String(v)); const s = p.toString(); return s ? `?${s}` : ''; };
