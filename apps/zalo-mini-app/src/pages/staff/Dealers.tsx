import { useState } from 'react';
import { openPhone } from 'zmp-sdk/apis';
import { useNavigate, useParams } from 'zmp-ui';
import { qs } from '../../api/client';
import { useGet } from '../../api/hooks';
import { useSession } from '../../api/session';
import { Actions, Btn, Card, Chips, Icon, KV, Li, Q, St, Top } from '../../components/ui';
import { date, money, short } from '../../lib/format';
import { DEALER, ORDER } from '../../lib/status';

/** Đại lý (NVKD: đại lý phụ trách; KT VP, BGĐ: tất cả). */
export default function Dealers() {
  const nav = useNavigate(), [s, setS] = useState(''), [f, setF] = useState('ALL'), q = useGet<any>(`/dealers${qs({ limit: 200, q: s })}`, { keep: true });
  const items = (q.data?.items ?? []).filter((d: any) => f === 'ALL' || (f === 'OVER' ? d.credit?.overdue > 0 : d.credit?.usedPct >= 80));
  return <><div className="top"><h1>Đại lý</h1></div><div className="wrap">
    <div className="search"><Icon n="search" /><input value={s} onChange={(e) => setS(e.target.value)} placeholder="Tên, mã, SĐT…" /></div>
    <Chips items={[['ALL', 'Tất cả', q.data?.total], ['OVER', 'Có quá hạn'], ['NEAR', 'Gần hạn mức']]} value={f} onChange={setF} />
    <Q q={q} isEmpty={() => !items.length} empty="Không có đại lý" emptyIcon="store">{() => <div className="list">{items.map((d: any) => <Li key={d._id} icon="store" tone={d.credit?.overdue ? 'bad' : d.status !== 'HOAT_DONG' ? 'warn' : ''} title={d.name} sub={`${d.code} · ${d.region} · dùng ${d.credit?.usedPct ?? 0}% HM`} right={d.credit?.overdue ? <span className="st bad">Quá hạn {short(d.credit.overdue)}</span> : <St m={DEALER} v={d.status} />} onClick={() => nav(`/dealers/${d._id}`)} />)}</div>}</Q>
  </div></>;
}
export function DealerView() {
  const { id } = useParams(), nav = useNavigate(), { can } = useSession(), q = useGet<any>(`/dealers/${id}`), orders = useGet<any>(`/orders?dealerId=${id}&limit=5`);
  return <div className="pg nonav"><Top title={q.data?.name ?? 'Đại lý'} /><div className="wrap"><Q q={q}>{(d) => { const c = d.credit;
    return <>
      <Card><div className="row sp"><div><div className="b" style={{ fontSize: 16 }}>{d.name}</div><div className="muted sm">{d.code} · {d.region} · NVKD {d.salesRepId?.name ?? '—'}</div></div><St m={DEALER} v={d.status} /></div>
        <div style={{ marginTop: 10 }}><KV k="Người đại diện" v={d.representative} /><KV k="Điện thoại" v={<a onClick={() => void openPhone({ phoneNumber: d.phone }).catch(() => (location.href = `tel:${d.phone}`))}>{d.phone} <Icon n="phone" size={14} /></a>} /><KV k="Địa chỉ" v={d.address} /></div></Card>
      <Card title="Hạn mức & công nợ"><div className="bar l" style={{ margin: '2px 0 8px' }}><i style={{ width: `${Math.min(100, c.usedPct)}%`, background: c.usedPct >= 90 ? 'var(--bad)' : 'var(--g600)' }} /></div><KV k="Hạn mức" v={money(c.limit)} /><KV k="Đã dùng" v={`${short(c.used)} · ${c.usedPct}%`} /><KV k="Còn được đặt" v={<b>{short(Math.max(0, c.available))}</b>} /><KV k="Còn nợ" v={short(c.receivable)} />{c.overdue > 0 && <KV k="Quá hạn" v={<b className="red">{money(c.overdue)} · {c.maxOverdueDays} ngày</b>} />}<KV k="Kỳ hạn" v={`${d.paymentTermDays} ngày`} />
        <div style={{ marginTop: 10 }}><Btn block kind="g" icon="wallet" onClick={() => nav(`/debts/${id}`)}>Công nợ theo đơn</Btn></div></Card>
      <Card title="Đơn gần đây" p0><Q q={orders} empty="Chưa có đơn">{(o: any) => <div>{o.items.map((x: any) => <Li key={x._id} icon="orders" title={x.code} sub={`${date(x.submittedAt)} · ${money(x.total)}`} right={<St m={ORDER} v={x.status} />} onClick={() => nav(`/orders/${x._id}`)} />)}</div>}</Q></Card>
      {can('order.create') && d.status === 'HOAT_DONG' && <Actions><Btn block icon="cartPlus" onClick={() => nav(`/checkout?dealer=${id}`)}>Tạo đơn thay đại lý</Btn></Actions>}
    </>; }}</Q></div></div>;
}
