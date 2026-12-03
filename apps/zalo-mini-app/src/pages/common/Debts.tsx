import { useState } from 'react';
import { useNavigate, useParams } from 'zmp-ui';
import { useGet } from '../../api/hooks';
import { useSession } from '../../api/session';
import { Actions, Btn, Check, Chips, Icon, Li, Q, Stat, Top } from '../../components/ui';
import { date, money, short, vnd } from '../../lib/format';

/** Tab Công nợ: đại lý → công nợ của mình; nội bộ → tổng quan theo đại lý. */
export default function Debts() { const { is, user } = useSession(); return is('DEALER') ? <DealerDebt dealerId={user!.dealerId!} /> : <Overview />; }
export function DealerDebtPage() { const { id } = useParams(); return <DealerDebt dealerId={id!} back />; }

function Overview() {
  const q = useGet<any>('/debts/overview'), nav = useNavigate(), [f, setF] = useState('OVER');
  return <><div className="top"><h1>Công nợ</h1></div><div className="wrap"><Q q={q}>{(d) => { const list = d.dealers.filter((x: any) => f === 'ALL' || (f === 'OVER' ? x.overdue > 0 : x.usedPct >= 80)).sort((a: any, b: any) => b.overdue - a.overdue || b.debt - a.debt);
    return <>
      <div className="stats"><Stat label="Tổng còn nợ" value={short(d.total.amount)} sub={`${d.total.orders} đơn · ${d.total.dealers} đại lý`} /><Stat tone="bad" label="Quá hạn" value={short(d.overdue.amount)} sub={`${d.overdue.orders} đơn`} /><Stat tone="warn" label="Đến hạn ≤ 3 ngày" value={short(d.near.amount)} sub={`${d.near.orders} đơn`} /><Stat label="Bill chờ xác nhận" value={d.pending.count} sub={short(d.pending.amount)} onClick={() => nav('/payments')} /></div>
      <Chips items={[['OVER', 'Có quá hạn', d.dealers.filter((x: any) => x.overdue > 0).length], ['NEAR', 'Gần hạn mức'], ['ALL', 'Tất cả', d.dealers.length]]} value={f} onChange={setF} />
      <div className="list">{list.map((x: any) => <Li key={x._id} icon="store" tone={x.overdue ? 'bad' : x.usedPct >= 90 ? 'warn' : ''} title={x.name} sub={`${x.code} · ${x.salesRep ?? ''} · dùng ${x.usedPct}% hạn mức`} right={<><b className="num">{short(x.debt)}</b>{x.overdue > 0 && <span className="st bad">quá hạn {short(x.overdue)}</span>}</>} onClick={() => nav(`/debts/${x._id}`)} />)}</div>
    </>; }}</Q></div></>;
}
/** M-DL-03 – công nợ theo đơn; chọn đơn để thanh toán. */
function DealerDebt({ dealerId, back }: { dealerId: string; back?: boolean }) {
  const q = useGet<any>(`/debts/dealers/${dealerId}`), nav = useNavigate(), { can, is } = useSession(), [tab, setTab] = useState('OPEN'), [sel, setSel] = useState<string[]>([]);
  return <div className={`pg${sel.length ? ' nonav' : ''}`}>
    {back ? <Top title={q.data?.dealer?.name ?? 'Công nợ'} /> : <div className="top"><h1>Công nợ theo đơn</h1><button className="ib" onClick={() => nav('/payments')} aria-label="Lịch sử thanh toán"><Icon n="history" /></button></div>}
    <div className="wrap"><Q q={q}>{(d) => { const over = d.open.filter((o: any) => o.overdueDays > 0), list = tab === 'OPEN' ? d.open : tab === 'OVER' ? over : d.settled;
      return <>
        <div className="stats"><Stat label="Tổng còn nợ" value={short(d.credit.receivable)} sub={`${d.open.length} đơn`} /><Stat tone={d.credit.overdue ? 'bad' : undefined} label="Quá hạn" value={short(d.credit.overdue)} sub={d.credit.overdue ? `${over.length} đơn · lâu nhất ${d.credit.maxOverdueDays} ngày` : 'Không có'} /></div>
        <div className="card"><div className="row sp sm"><span className="muted">Hạn mức {short(d.credit.limit)} · đã dùng {d.credit.usedPct}%</span><b>Còn đặt {short(Math.max(0, d.credit.available))}</b></div><div className="bar l" style={{ marginTop: 8 }}><i style={{ width: `${Math.min(100, d.credit.usedPct)}%`, background: d.credit.usedPct >= 90 ? 'var(--bad)' : 'var(--g600)' }} /></div>{d.dealer.creditBalance > 0 && <div className="sm green" style={{ marginTop: 6 }}>Số dư có: {money(d.dealer.creditBalance)} (tự trừ vào đơn sau)</div>}</div>
        <Chips items={[['OPEN', 'Còn nợ', d.open.length], ['OVER', 'Quá hạn', over.length], ['DONE', 'Đã thanh toán', d.settled.length]]} value={tab} onChange={setTab} />
        {can('payment.submit') && tab !== 'DONE' && d.open.length > 0 && <div className="muted sm">Chọn đơn muốn thanh toán</div>}
        <div className="list">{list.length === 0 ? <div className="empty">Không có đơn</div> : list.map((o: any) => { const pick = can('payment.submit') && tab !== 'DONE' && o.remaining > o.pendingPayment;
          return <div key={o.orderCode} className="li">{pick && <Check on={sel.includes(o.orderId)} onChange={(v) => setSel(v ? [...sel, o.orderId] : sel.filter((x) => x !== o.orderId))}>{''}</Check>}
            <span className="m" onClick={() => o.orderId && nav(`/orders/${o.orderId}`)}><b>{o.orderCode}</b><small className={o.overdueDays ? 'red' : o.daysLeft <= 3 ? 'warnc' : ''}>{o.remaining === 0 ? `Đã trả đủ ${vnd(o.amount)}` : o.overdueDays ? `Quá hạn ${o.overdueDays} ngày · hạn ${date(o.dueDate)}` : `Hạn ${date(o.dueDate)} · còn ${o.daysLeft} ngày`}{o.partial ? ' · đã trả một phần' : ''}{o.pendingPayment ? ` · chờ xác nhận ${short(o.pendingPayment)}` : ''}</small></span>
            <span className="r"><b className="num">{short(o.remaining || o.amount)}</b></span></div>; })}</div>
      </>; }}</Q></div>
    {sel.length > 0 && <Actions><div className="sum"><small>Đã chọn {sel.length} đơn</small><b className="num">{money(q.data?.open.filter((o: any) => sel.includes(o.orderId)).reduce((a: number, o: any) => a + o.remaining - o.pendingPayment, 0))}</b></div><Btn icon="upload" onClick={() => nav(`/pay?orders=${sel.join(',')}${is('DEALER') ? '' : `&dealer=${dealerId}`}`)}>Gửi bill</Btn></Actions>}
  </div>;
}
