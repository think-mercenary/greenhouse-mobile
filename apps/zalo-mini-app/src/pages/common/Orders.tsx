import { useState } from 'react';
import { useNavigate } from 'zmp-ui';
import { useGet } from '../../api/hooks';
import { useSession } from '../../api/session';
import { qs } from '../../api/client';
import { Chips, Icon, Li, Q, St } from '../../components/ui';
import { date, money, ton } from '../../lib/format';
import { ORDER, PAY } from '../../lib/status';

const G: Record<string, [string, string]> = {
  ALL: ['Tất cả', ''], DUYET: ['Chờ duyệt', 'CHO_KE_TOAN,CHO_BGD,CAN_BO_SUNG'], SX: ['Chờ sản xuất', 'CHO_SAN_XUAT'], GIAO: ['Chờ giao', 'SAN_SANG_GIAO'],
  DANG: ['Đang giao', 'DANG_GIAO,DA_GIAO'], XONG: ['Hoàn thành', 'HOAN_THANH'], HUY: ['Hủy / từ chối', 'DA_HUY,TU_CHOI'],
};
/** Mặc định mở đúng hàng việc của vai trò. */
const DEF: Record<string, string> = { ACC_OFFICE: 'DUYET', ACC_WH: 'GIAO', FACTORY: 'SX' };
/** M-DL-02 / W-ORD – danh sách đơn (đại lý: đơn của mình; NVKD: đại lý phụ trách; nội bộ: toàn bộ). */
export default function Orders() {
  const { user, is, can } = useSession(), nav = useNavigate(), [g, setG] = useState(DEF[user!.roles[0]] ?? 'ALL'), [s, setS] = useState('');
  const q = useGet<any>(`/orders${qs({ limit: 100, status: G[g][1], q: s })}`, { keep: true });
  const c = q.data?.counts ?? {}, n = (k: string) => G[k][1].split(',').reduce((a, x) => a + (c[x] ?? 0), 0);
  return <>
    <div className="top"><h1>{is('DEALER') ? 'Đơn hàng của tôi' : 'Đơn hàng'}</h1>{can('order.create') && <button className="btn sm" onClick={() => nav(is('DEALER') ? '/catalog' : '/dealers')}><Icon n="plus" size={16} />Tạo đơn</button>}</div>
    <div className="wrap">
      {!is('DEALER') && <div className="search"><Icon n="search" /><input value={s} onChange={(e) => setS(e.target.value)} placeholder="Mã đơn, tên / mã đại lý…" /></div>}
      <Chips items={Object.keys(G).map((k) => [k, G[k][0], k === 'ALL' ? undefined : n(k) || undefined])} value={g} onChange={setG} />
      <Q q={q} empty="Không có đơn hàng" emptyIcon="orders">{(d: any) => <div className="list">{d.items.map((o: any) => <Li key={o._id}
        icon={['DANG_GIAO', 'DA_GIAO'].includes(o.status) ? 'truck' : o.status === 'HOAN_THANH' ? 'checkCircle' : 'orders'} tone={o.creditCheck?.level === 'OVER' || o.status === 'CAN_BO_SUNG' ? 'bad' : o.status.startsWith('CHO') ? 'warn' : ''}
        title={is('DEALER') ? o.code : `${o.code} · ${o.dealerId?.name ?? ''}`}
        sub={`${date(o.submittedAt)} · ${ton(o.totalKg)} t · ${money(o.total)}${o.creditCheck ? ` · hạn mức ${o.creditCheck.pct}%` : ''}`}
        right={<><St m={ORDER} v={o.status} />{o.paymentStatus !== 'CHUA_PHAT_SINH' && <St m={PAY} v={o.paymentStatus} />}</>} onClick={() => nav(`/orders/${o._id}`)} />)}</div>}</Q>
    </div>
  </>;
}
