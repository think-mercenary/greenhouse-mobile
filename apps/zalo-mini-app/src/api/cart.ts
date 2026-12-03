import { useQueryClient } from '@tanstack/react-query';
import { put } from './client';
import { useGet } from './hooks';
import { toast } from '../components/toast';

export interface CartLine { productId: string; qty: number }
/** Giỏ hàng lưu trên máy chủ (dùng chung với web đại lý). */
export function useCart() {
  const q = useGet<{ items: CartLine[] }>('/cart'), qc = useQueryClient();
  const items = q.data?.items ?? [];
  const save = async (next: CartLine[]) => {
    qc.setQueryData(['/cart'], { items: next });
    try { await put('/cart', { items: next.filter((x) => x.qty > 0) }); } catch (e) { toast((e as Error).message, true); void q.refetch(); }
  };
  return {
    q, items,
    add: (productId: string, qty: number) => { const ex = items.find((x) => x.productId === productId); void save(ex ? items.map((x) => (x.productId === productId ? { ...x, qty: x.qty + qty } : x)) : [...items, { productId, qty }]); },
    set: (productId: string, qty: number) => void save(items.map((x) => (x.productId === productId ? { ...x, qty } : x))),
    remove: (productId: string) => void save(items.filter((x) => x.productId !== productId)),
    clear: () => void save([]),
  };
}
