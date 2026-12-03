import { ReactNode } from 'react';
import { useNavigate } from 'zmp-ui';
import { useGet } from '../../api/hooks';
import { useSession } from '../../api/session';
import { Alert, Icon, Li, Q, Sec, St, Stat } from '../../components/ui';
import { dayjs, money, num, short, ton } from '../../lib/format';
import { BATCH, RANK } from '../../lib/status';
import { MoRow } from './Production';

/** Trang đầu nội bộ: mỗi vai trò thấy "việc của tôi hôm nay" trước, số liệu sau (M-BOD-01, M-SAL-01, M-FAC-01, M-INV-01). */
export default function StaffHome() {
  const { user } = useSession(), r = user!.roles[0];
  const body = r.startsWith('BOD') ? <Bod /> : r === 'ACC_OFFICE' ? <Acc /> : r === 'SALES' ? <Sales /> : r === 'FACTORY' ? <Factory /> : r === 'ACC_WH' ? <Wh /> : r === 'LAB' ? <Lab /> : <Admin />;
  return <><Hero />{body}</>;
}
/** Tab "Nhà máy" của BGĐ: cùng nội dung điều hành nhà máy với GĐ NM (chỉ xem). */
export function FactoryHome() { return <><Hero /><Factory /></>; }
function Hero() {
  const { user } = useSession(), nav = useNavigate(), noti = useGet<{ unread: number }>('/notifications/unread', { refetchInterval: 60_000 });
  return <div className="hero" style={{ paddingBottom: 18 }}><div className="hi"><div className="who"><small>{user!.roleNames.join(' · ')}</small><b className="ell">{user!.name}</b></div><button className="ib" onClick={() => nav('/notifications')} aria-label="Thông báo"><Icon n="bell" />{!!noti.data?.unread && <span className="dot">{noti.data.unread}</span>}</button></div></div>;
}
const W = ({ children }: { children: ReactNode }) => <div className="wrap">{children}</div>;
function Task({ n, label, icon, tone, to }: { n?: number; label: string; icon: any; tone?: string; to: string }) {
  const nav = useNavigate();
  return <Li icon={icon} tone={n ? tone : ''} title={label} right={<b className={n ? (tone === 'bad' ? 'red' : 'warnc') : 'muted'}>{n ?? '…'}</b>} onClick={() => nav(to)} />;
}
function Bod() {
  const q = useGet<any>('/reports/executive?period=month'), nav = useNavigate();
  return <W><Q q={q}>{(d) => { const p = d.production;
    return <>
      {d.approvalsWaiting > 0 && <button className="card" style={{ border: 0, textAlign: 'left', background: 'var(--g50)' }} onClick={() => nav('/approvals')}><div className="row g12"><span style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--g800)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon n="stamp" /></span><div style={{ flex: 1 }}><b>{d.approvalsWaiting} yêu cầu chờ bạn duyệt</b><div className="sm muted">Công thức · KHSX · mua hàng · đơn ngoại lệ</div></div><Icon n="chevR" color="var(--ink4)" /></div></button>}
      <div className="stats"><Stat label="Doanh số tháng" value={short(d.revenue)} sub={d.target ? `${num((d.revenue / d.target) * 100, 1)}% kế hoạch` : undefined} /><Stat tone={d.debt.overdue.amount ? 'bad' : undefined} label="Nợ quá hạn" value={short(d.debt.overdue.amount)} sub={`${d.debt.overdue.dealers} đại lý`} onClick={() => nav('/debts')} />
        <Stat label={`Sản lượng ${p.week?.slice(-3)}`} value={`${ton(p.actualKg)} t`} sub={`/ ${ton(p.plannedKg)} t kế hoạch`} onClick={() => nav('/factory')} /><Stat label="Đơn chờ duyệt" value={(d.orders.CHO_KE_TOAN ?? 0) + (d.orders.CHO_BGD ?? 0)} sub={`${d.orders.CHO_SAN_XUAT ?? 0} chờ sản xuất`} onClick={() => nav('/orders')} /></div>
      {(p.waitQc.length > 0 || p.failed.length > 0 || p.materialAlerts > 0) && <><Sec title="Cảnh báo" /><div className="col g8">{p.materialAlerts > 0 && <Alert tone="warn" icon="package">{p.materialAlerts} vật tư dưới mức an toàn / thiếu cho KHSX</Alert>}{p.failed.map((b: any) => <Alert key={b._id} tone="bad">Mẻ {b.lotNo} không đạt KCS</Alert>)}{p.waitQc.length > 0 && <Alert icon="shield">{p.waitQc.length} mẻ đang chờ KCS</Alert>}</div></>}
      {d.debt.overdueDealers?.length > 0 && <><Sec title="Đại lý quá hạn" more="Công nợ" onMore={() => nav('/debts')} /><div className="list">{d.debt.overdueDealers.slice(0, 4).map((x: any) => <Li key={x._id} icon="store" tone="bad" title={x.name} sub={`${x.orders} đơn · lâu nhất ${x.days} ngày`} right={<b className="red">{short(x.overdue)}</b>} onClick={() => nav(`/dealers/${x._id}`)} />)}</div></>}
      {d.kpi?.length > 0 && <><Sec title="KPI kinh doanh" /><div className="list">{d.kpi.map((k: any) => <Li key={k.userId} icon="target" title={k.name} sub={`${short(k.revenue)} / ${short(k.target.revenue)} · ${k.dealers} đại lý`} right={<>{k.score !== null && <b>{num(k.score, 1)}</b>}<St m={RANK} v={k.rank} /></>} />)}</div></>}
    </>; }}</Q></W>;
}
function Acc() {
  const o = useGet<any>('/orders?status=CHO_KE_TOAN&limit=5'), p = useGet<any>('/payments?status=CHO_XAC_NHAN&limit=1'), a = useGet<any>('/approvals/inbox-count'), d = useGet<any>('/debts/overview'), nav = useNavigate();
  return <W>
    <Sec title="Việc của tôi" />
    <div className="list"><Task icon="orders" tone="warn" n={o.data?.total} label="Đơn chờ duyệt hạn mức" to="/orders" /><Task icon="receipt" tone="warn" n={p.data?.total} label="Bill thanh toán chờ xác nhận" to="/payments" /><Task icon="stamp" tone="warn" n={a.data?.count} label="Mở đại lý · hạn mức · kiểm kê" to="/approvals" /></div>
    {d.data && <div className="stats"><Stat label="Tổng còn nợ" value={short(d.data.total.amount)} sub={`${d.data.total.dealers} đại lý`} onClick={() => nav('/debts')} /><Stat tone="bad" label="Quá hạn" value={short(d.data.overdue.amount)} sub={`${d.data.overdue.orders} đơn`} onClick={() => nav('/debts')} /></div>}
    <Sec title="Đơn chờ duyệt" more="Tất cả" onMore={() => nav('/orders')} />
    <Q q={o} empty="Không có đơn chờ duyệt" emptyIcon="checkCircle">{(x: any) => <div className="list">{x.items.map((r: any) => <Li key={r._id} icon="orders" tone={r.creditCheck?.level === 'OVER' ? 'bad' : r.creditCheck?.level === 'NEAR' ? 'warn' : ''} title={`${r.code} · ${r.dealerId?.name}`} sub={`${money(r.total)} · hạn mức sau đơn ${r.creditCheck?.pct ?? '—'}%${r.creditCheck?.overdue ? ' · có nợ quá hạn' : ''}`} onClick={() => nav(`/orders/${r._id}`)} />)}</div>}</Q>
  </W>;
}
function Sales() {
  const { user } = useSession(), k = useGet<any>(`/reports/kpi?month=${dayjs().format('YYYY-MM')}`), d = useGet<any>('/debts/overview'), o = useGet<any>('/orders?status=CAN_BO_SUNG,CHO_KE_TOAN&limit=5'), nav = useNavigate();
  const me = k.data?.rows?.find((x: any) => x.userId === user!.id), over = (d.data?.dealers ?? []).filter((x: any) => x.overdue > 0);
  return <W>
    {me && <div className="card" style={{ background: 'linear-gradient(150deg,var(--g800),var(--g700))', color: '#fff' }}><div className="row sp sm" style={{ opacity: 0.85 }}><span>KPI tháng {dayjs().format('MM')}</span><span>Điểm {me.score !== null ? num(me.score, 1) : '—'} · {me.rank ? RANK[me.rank][0] : ''}</span></div>
      <div style={{ font: '700 24px BVP', margin: '4px 0 8px' }}>{short(me.revenue)} <span style={{ fontSize: 14, opacity: 0.8 }}>/ {short(me.target.revenue)} đ</span></div><div className="bar"><i style={{ width: `${Math.min(100, me.revenuePct ?? 0)}%`, background: '#9BE3BD' }} /></div>
      <div className="row sp sm" style={{ marginTop: 8, opacity: 0.9 }}><span>Thu tiền {short(me.collected)}</span><span>ĐL mới {me.newDealers}/{me.target.newDealers}</span><span>Đúng hạn {me.collectPct}%</span></div></div>}
    <Sec title="Việc cần làm hôm nay" />
    <div className="list">
      {over.slice(0, 3).map((x: any) => <Li key={x._id} icon="wallet" tone="bad" title={`Nhắc ${x.name} thanh toán`} sub={`Quá hạn ${short(x.overdue)}`} onClick={() => nav(`/debts/${x._id}`)} />)}
      {(o.data?.items ?? []).filter((x: any) => x.status === 'CAN_BO_SUNG').map((x: any) => <Li key={x._id} icon="orders" tone="warn" title={`${x.code} cần bổ sung`} sub={x.dealerId?.name} onClick={() => nav(`/orders/${x._id}`)} />)}
      <Li icon="userPlus" title="Khách hàng tiềm năng" sub="Ghi hoạt động, thêm khách mới" onClick={() => nav('/leads')} />
    </div>
    <div className="row g8"><button className="btn s" style={{ flex: 1 }} onClick={() => nav('/dealers')}><Icon n="cartPlus" size={18} />Tạo đơn thay ĐL</button><button className="btn s" style={{ flex: 1 }} onClick={() => nav('/approvals')}><Icon n="stamp" size={18} />Yêu cầu của tôi</button></div>
  </W>;
}
function Factory() {
  const q = useGet<any>('/production/dashboard'), nav = useNavigate();
  return <W><Q q={q}>{(d) => <>
    <div className="stats"><Stat label="Hôm nay" value={`${ton(d.today.actualKg)} / ${ton(d.today.plannedKg)} t`} /><Stat label={`Tuần ${d.week?.slice(-2)}`} value={`${ton(d.weekTotal.actualKg)} / ${ton(d.weekTotal.plannedKg)} t`} sub={d.planCode} /></div>
    {d.materialAlerts?.length > 0 && <Alert tone="warn" icon="package">{d.materialAlerts.length} vật tư thiếu cho kế hoạch: {d.materialAlerts.slice(0, 3).map((x: any) => x.code).join(', ')}</Alert>}
    {d.failed?.map((b: any) => <Alert key={b._id} tone="bad">Mẻ {b.lotNo} không đạt KCS – cần xử lý</Alert>)}
    <Sec title="Lệnh sản xuất đang chạy" more="Tất cả" onMore={() => nav('/production')} />
    {d.openOrders.length ? <div className="list">{d.openOrders.map((o: any) => <MoRow key={o._id} o={o} onClick={() => nav(`/production/${o._id}`)} />)}</div> : <div className="card muted">Không có lệnh đang chạy</div>}
    {d.waitQc.length > 0 && <><Sec title="Mẻ chờ KCS" /><div className="list">{d.waitQc.map((b: any) => <Li key={b._id} icon="shield" tone="warn" title={b.lotNo} sub={b.productCode} right={<St m={BATCH} v={b.status} />} onClick={() => nav(`/production/${b.productionOrderId}/batch/${b.seq}`)} />)}</div></>}
  </>}</Q></W>;
}
function Wh() {
  const ship = useGet<any>('/orders?status=SAN_SANG_GIAO&limit=5'), mo = useGet<any>('/production/orders?status=CHO_CAP_NVL&limit=5'), dash = useGet<any>('/production/dashboard'), al = useGet<any[]>('/inventory/alerts'), nav = useNavigate();
  const recv = (dash.data?.openOrders ?? []).reduce((a: number, o: any) => a + (o.progress?.waitReceive ?? 0), 0);
  return <W>
    <Sec title="Việc của tôi" />
    <div className="list"><Task icon="truck" tone="warn" n={ship.data?.total} label="Đơn sẵn sàng giao – lập phiếu xuất" to="/orders" /><Task icon="clipboard" tone="warn" n={mo.data?.total} label="Lệnh SX chờ cấp NVL" to="/production" /><Task icon="warehouse" tone="warn" n={recv} label="Mẻ đạt KCS chờ nhập kho" to="/production" /><Task icon="package" tone="bad" n={al.data?.length} label="Vật tư dưới mức an toàn" to="/stock" /></div>
    {(al.data ?? []).length > 0 && <><Sec title="Cảnh báo tồn" more="Tồn kho" onMore={() => nav('/stock')} /><div className="list">{al.data!.slice(0, 5).map((x: any) => <Li key={x._id} icon="package" tone={x.state === 'THIEU' ? 'bad' : 'warn'} title={x.name} sub={`Khả dụng ${num(x.available, 0)} ${x.unit} · an toàn ${num(x.safetyStock, 0)}`} />)}</div></>}
  </W>;
}
function Lab() {
  const q = useGet<any>('/production/dashboard'), mine = useGet<any>('/approvals?box=mine&limit=5'), nav = useNavigate();
  return <W>
    <Sec title="Mẻ chờ KCS" />
    <Q q={q} isEmpty={(d: any) => !d.waitQc.length} empty="Không có mẻ chờ KCS" emptyIcon="shield">{(d: any) => <div className="list">{d.waitQc.map((b: any) => <Li key={b._id} icon="shield" tone="warn" title={b.lotNo} sub={b.productCode} onClick={() => nav(`/production/${b.productionOrderId}/batch/${b.seq}`)} />)}</div>}</Q>
    <Sec title="Yêu cầu tôi đã gửi" more="Tất cả" onMore={() => nav('/approvals')} />
    <Q q={mine} empty="Chưa có yêu cầu">{(d: any) => <div className="list">{d.items.map((r: any) => <Li key={r._id} icon="flask" title={r.title} sub={r.code} onClick={() => nav(`/approvals/${r._id}`)} />)}</div>}</Q>
    <Alert>Soạn, sửa công thức và tiêu chuẩn KCS thực hiện trên web (bảng tỷ lệ nhiều cột).</Alert>
  </W>;
}
function Admin() {
  return <W><Alert icon="settings">Quản trị người dùng, phân quyền, cấu hình hệ thống và nhật ký thao tác thực hiện trên <b>web quản trị</b> để tránh thao tác nhầm trên điện thoại.</Alert></W>;
}
