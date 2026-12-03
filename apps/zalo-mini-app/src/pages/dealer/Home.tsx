import { useNavigate } from 'zmp-ui';
import { useCart } from '../../api/cart';
import { useGet } from '../../api/hooks';
import { useSession } from '../../api/session';
import { Alert, Icon, Li, Q, Sec, Skeleton, St } from '../../components/ui';
import { date, money, short, ton, vnd } from '../../lib/format';
import { ORDER } from '../../lib/status';

/** M-DL-01 / m02 – trang chủ đại lý: hạn mức, việc cần làm, đơn đang xử lý. Mỗi khối chỉ một thông điệp. */
export default function DealerHome() {
  const { user } = useSession(), nav = useNavigate(), cart = useCart();
  const me = useGet('/dealers/me'), debt = useGet(`/debts/dealers/${user!.dealerId}`), orders = useGet('/orders?limit=20&status=CHO_KE_TOAN,CAN_BO_SUNG,CHO_BGD,CHO_SAN_XUAT,SAN_SANG_GIAO,DANG_GIAO,DA_GIAO'), noti = useGet<{ unread: number }>('/notifications/unread', { refetchInterval: 60_000 });
  const c = me.data?.credit, near = (debt.data?.open ?? []).filter((o: any) => o.daysLeft >= 0 && o.daysLeft <= 7);
  return <>
    <div className="hero">
      <div className="hi"><div style={{ width: 40, height: 40, borderRadius: 12, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><img src="/logo.svg" width={28} alt="" /></div><div className="who"><small>Xin chào,</small><b className="ell">{me.data?.name ?? user!.name}</b></div>
        <button className="ib" onClick={() => nav('/cart')} aria-label="Giỏ hàng"><Icon n="cart" />{!!cart.items.length && <span className="dot">{cart.items.length}</span>}</button>
        <button className="ib" onClick={() => nav('/notifications')} aria-label="Thông báo"><Icon n="bell" />{!!noti.data?.unread && <span className="dot">{noti.data.unread}</span>}</button></div>
      {c ? <div className="credit"><div className="row sp"><small>Hạn mức đã dùng / được phép</small><small>{me.data.code}</small></div>
        <div className="big num">{short(c.used)} <span style={{ fontSize: 15, fontWeight: 500, opacity: 0.8 }}>/ {short(c.limit)} đ</span></div>
        <div className="bar"><i style={{ width: `${Math.min(100, (c.debt / (c.limit || 1)) * 100)}%`, background: c.usedPct >= 90 ? '#FF8A80' : '#9BE3BD' }} /><i style={{ width: `${Math.min(100, (c.undelivered / (c.limit || 1)) * 100)}%`, background: '#F5C77E' }} /></div>
        <div className="row2"><span>Còn được đặt: <b>{short(Math.max(0, c.available))}</b></span><span>Công nợ {short(c.debt)}</span></div></div> : <div className="credit"><Skeleton rows={2} h={22} /></div>}
    </div>
    <div className="wrap">
      {me.data?.status === 'KHOA_DAT' && <Alert tone="bad">Đại lý đang tạm khóa đặt hàng. Vui lòng liên hệ nhân viên kinh doanh.</Alert>}
      {c?.overdue > 0 && <div className="card" style={{ background: 'var(--badbg)', boxShadow: 'none' }}><div className="row g8 red" style={{ fontWeight: 600 }}><Icon n="alert" />{c.overdueOrders} đơn quá hạn thanh toán · {short(c.overdue)} đ</div><div className="sm" style={{ color: '#8E2A20', margin: '4px 0 10px' }}>Thanh toán để tiếp tục được duyệt đơn mới.</div><button className="btn block" onClick={() => nav('/pay')}><Icon n="upload" size={18} />Thanh toán ngay</button></div>}
      <div className="stats" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
        {[['cartPlus', 'Đặt hàng', '/catalog'], ['orders', 'Đơn hàng', '/orders'], ['receipt', 'Gửi bill', '/pay']].map(([i, l, p]) => <button key={p} className="stat" style={{ border: 0, textAlign: 'center' }} onClick={() => nav(p)}><span style={{ width: 42, height: 42, borderRadius: 13, margin: '0 auto 6px', background: 'var(--g800)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon n={i} /></span><span className="sm b">{l}</span></button>)}
      </div>
      {near.length > 0 && <><Sec title="Sắp đến hạn" more="Tất cả" onMore={() => nav('/debts')} /><div className="list">{near.slice(0, 3).map((o: any) => <Li key={o.orderCode} icon="clock" tone="warn" title={o.orderCode} sub={`Hạn ${date(o.dueDate)}`} right={<><b className="num">{vnd(o.remaining)}</b><span className="st warn">{o.daysLeft === 0 ? 'Hôm nay' : `${o.daysLeft} ngày`}</span></>} onClick={() => nav('/debts')} />)}</div></>}
      <Sec title="Đơn đang xử lý" more="Xem tất cả" onMore={() => nav('/orders')} />
      <Q q={orders} empty={<>Chưa có đơn đang xử lý<div style={{ marginTop: 10 }}><button className="btn sm" onClick={() => nav('/catalog')}>Đặt hàng ngay</button></div></>} emptyIcon="orders">{(d: any) => <div className="list">{d.items.slice(0, 5).map((o: any) => <Li key={o._id} icon={o.status === 'DANG_GIAO' ? 'truck' : 'orders'} tone={['CAN_BO_SUNG'].includes(o.status) ? 'bad' : ''} title={`${o.code} · ${ton(o.totalKg)} tấn`} sub={`Gửi ${date(o.submittedAt)} · ${money(o.total)}`} right={<St m={ORDER} v={o.status} />} onClick={() => nav(`/orders/${o._id}`)} />)}</div>}</Q>
    </div>
  </>;
}
