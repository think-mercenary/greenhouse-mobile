import { useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, get } from './client';
import { toast } from '../components/toast';

/** GET có cache; path = null thì không gọi. */
export function useGet<T = any>(path: string | null, opts: { refetchInterval?: number; keep?: boolean } = {}) {
  return useQuery<T, ApiError>({ queryKey: [path], queryFn: () => get<T>(path!), enabled: !!path, refetchInterval: opts.refetchInterval, placeholderData: opts.keep ? keepPreviousData : undefined });
}
/** Thao tác ghi: trạng thái bận, thông báo thành công / lỗi, làm mới dữ liệu. Lỗi → trả undefined. */
export function useAct() {
  const [busy, setBusy] = useState(false), qc = useQueryClient();
  const run = async <T,>(fn: () => Promise<T>, ok?: string): Promise<T | undefined> => {
    if (busy) return undefined;
    setBusy(true);
    try { const r = await fn(); if (ok) toast(ok); await qc.invalidateQueries(); return r; }
    catch (e) { toast(e instanceof Error ? e.message : 'Có lỗi xảy ra', true); if (e instanceof ApiError && e.status === 409) void qc.invalidateQueries(); return undefined; }
    finally { setBusy(false); }
  };
  return { busy, run };
}
