import { ReactNode } from 'react';
import { useLocation, useNavigate } from 'zmp-ui';
import { useGet } from '../api/hooks';
import { useSession } from '../api/session';
import { tabsOf } from '../lib/nav';
import { Icon } from './ui';

/** Trang có thanh điều hướng dưới. Trang con (chi tiết, form) không dùng Shell để màn hình gọn. */
export default function Shell({ children }: { children: ReactNode }) {
  const { user, can } = useSession(), loc = useLocation(), nav = useNavigate();
  const tabs = tabsOf(user!.roles);
  const cart = useGet<{ items: unknown[] }>(can('order.receive') ? '/cart' : null);
  const appr = useGet<number>(can('approval.decide') ? '/approvals/inbox-count' : null, { refetchInterval: 60_000 });
  const pays = useGet<{ total: number }>(can('payment.confirm') ? '/payments?status=CHO_XAC_NHAN&limit=1' : null, { refetchInterval: 60_000 });
  const count = { cart: cart.data?.items.length, approvals: typeof appr.data === 'number' ? appr.data : (appr.data as any)?.count, payments: pays.data?.total, noti: 0 };
  const active = (p: string) => (p === '/' ? loc.pathname === '/' : loc.pathname.startsWith(p));
  return <div className="pg">{children}<nav className="bnav">{tabs.map(([p, ic, label, b]) => <a key={p} className={active(p) ? 'on' : ''} onClick={() => !active(p) && nav(p, { animate: false })}><Icon n={ic} size={22} sw={active(p) ? 2.2 : 1.8} />{label}{b && !!count[b] && <span className="dot">{count[b]}</span>}</a>)}</nav></div>;
}
