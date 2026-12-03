import { useState } from 'react';
import { useNavigate } from 'zmp-ui';
import { post } from '../../api/client';
import { useAct, useGet } from '../../api/hooks';
import { Chips, Li, Q, Top } from '../../components/ui';
import { ago } from '../../lib/format';

const TYPE: Record<string, [string, string, string]> = { ORDER: ['Đơn hàng', 'orders', 'info'], DEBT_REMINDER: ['Công nợ', 'wallet', 'bad'], PAYMENT: ['Thanh toán', 'receipt', ''], APPROVAL: ['Phê duyệt', 'stamp', 'warn'], PRODUCTION: ['Sản xuất', 'factory', ''], QUALITY: ['Chất lượng', 'shield', 'bad'], STOCK: ['Kho', 'warehouse', 'warn'] };
/** m10 – thông báo; chạm để mở đúng màn hình liên quan. */
export default function Notifications() {
  const [f, setF] = useState('ALL'), q = useGet<any>('/notifications?limit=100'), nav = useNavigate(), { run } = useAct();
  const items: any[] = q.data?.items ?? [], types = [...new Set(items.map((x) => x.type))];
  const open = async (n: any) => { if (!n.read) await post(`/notifications/${n._id}/read`).catch(() => undefined); const l = mapLink(n.link); if (l) nav(l); };
  return <>
    <Top title="Thông báo" right={q.data?.unread ? <button className="btn sm g" onClick={() => void run(() => post('/notifications/read-all'), 'Đã đánh dấu đã đọc')}>Đọc hết</button> : undefined} />
    <div className="wrap">
      {types.length > 1 && <Chips items={[['ALL', 'Tất cả', q.data?.unread || undefined], ...types.map((t) => [t, TYPE[t]?.[0] ?? t] as [string, string])]} value={f} onChange={setF} />}
      <Q q={q} empty="Chưa có thông báo" emptyIcon="bell">{() => <div className="list">{items.filter((x) => f === 'ALL' || x.type === f).map((n) => <Li key={n._id} icon={(TYPE[n.type]?.[1] ?? 'bell') as any} tone={TYPE[n.type]?.[2]} title={<span style={{ fontWeight: n.read ? 500 : 700 }}>{n.title}</span>} sub={[n.body, ago(n.createdAt)].filter(Boolean).join(' · ')} right={!n.read ? <span style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--g600)' }} /> : undefined} onClick={() => void open(n)} />)}</div>}</Q>
    </div>
  </>;
}
/** Liên kết của web → màn hình tương ứng trên Mini App. */
export function mapLink(link?: string) {
  if (!link) return null;
  const p = link.split('?')[0];
  if (/^\/(orders|production|approvals|payments|dealers)\/[\w-]+$/.test(p)) return p;
  if (p.startsWith('/debts')) return '/debts';
  if (p.startsWith('/approvals')) return '/approvals';
  if (p.startsWith('/payments')) return '/payments';
  if (p.startsWith('/planning') || p.startsWith('/factory')) return '/production';
  if (p.startsWith('/orders')) return '/orders';
  return null;
}
