import { useState } from 'react';
import { useNavigate, useParams } from 'zmp-ui';
import { post } from '../../api/client';
import { useAct, useGet } from '../../api/hooks';
import { useSession } from '../../api/session';
import { Actions, Alert, Ask, Btn, Card, Field, Icon, KV, Li, Q, Sheet, St, Top } from '../../components/ui';
import { date, dm, dt, money, short, ton, vnd } from '../../lib/format';
import { ORDER, PAY, SHIP } from '../../lib/status';

const FLOW = ['Gửi đơn', 'Kế toán duyệt hạn mức', 'Nhà máy giữ hàng / sản xuất', 'Sẵn sàng giao', 'Đang giao', 'Đã nhận hàng', 'Thanh toán'];
const STEP: Record<string, number> = { CHO_KE_TOAN: 1, CAN_BO_SUNG: 1, CHO_BGD: 1, CHO_SAN_XUAT: 2, SAN_SANG_GIAO: 3, DANG_GIAO: 4, DA_GIAO: 5, HOAN_THANH: 6 };
type M = null | { k: 'approve' | 'escalate' | 'info' | 'reject' | 'cancel' | 'req' | 'rejReq' | 'accReq' | 'ship' | 'recv'; id?: string };

/** M-DL-02 / W-ORD-02 – chi tiết đơn; nút thao tác hiện theo quyền (Backend vẫn kiểm tra lại). */
export default function OrderDetail() {
  const { id } = useParams(), { can, is } = useSession(), nav = useNavigate(), q = useGet<any>(`/orders/${id}`), { busy, run } = useAct(), [m, setM] = useState<M>(null);
  const go = (path: string, body: unknown, ok: string) => run(() => post(`/orders/${id}${path}`, body), ok).then((r) => { if (r) setM(null); });
  return <div className="pg nonav">
    <Top title={q.data?.code ?? 'Đơn hàng'} right={q.data && <St m={ORDER} v={q.data.status} />} />
    <div className="wrap"><Q q={q}>{(o) => {
      const step = STEP[o.status] ?? 0, open = o.shipments.filter((s: any) => s.status !== 'DA_NHAN'), canShip = can('order.ship') && ['CHO_SAN_XUAT', 'SAN_SANG_GIAO', 'DANG_GIAO', 'DA_GIAO'].includes(o.status) && o.schedules.some((s: any) => s.lines.some((l: any) => l.reserved > 0));
      const last = [...(o.history ?? [])].reverse().find((h: any) => /bổ sung|Từ chối|xem lại/i.test(h.action));
      return <>
        <Card><div className="row sp"><div><div className="muted sm">{is('DEALER') ? `Đặt ${date(o.submittedAt)}` : `${o.dealerId?.code} · ${o.dealerId?.name}`}</div><div style={{ font: '700 22px BVP' }} className="num">{money(o.total)}</div></div><div className="tr"><div className="b">{ton(o.totalKg)} tấn</div><div className="muted sm">{o.items.length} sản phẩm</div></div></div>
          <div className="row g8 wrapf" style={{ marginTop: 8 }}><St m={PAY} v={o.paymentStatus} /><span className="st">{o.paymentMethod === 'CK_TRUOC' ? 'CK trước khi giao' : 'Ghi công nợ'}</span>{o.onBehalf && <span className="st info">NVKD đặt thay</span>}</div></Card>
        {o.status === 'CAN_BO_SUNG' && <Alert tone="warn"><b>Kế toán yêu cầu bổ sung</b>{last?.note ? `: ${last.note}` : ''}</Alert>}
        {o.status === 'TU_CHOI' && <Alert tone="bad"><b>Đơn bị từ chối</b>{last?.note ? `: ${last.note}` : ''}</Alert>}
        {o.changeRequest && ['MOI', 'TIEP_NHAN'].includes(o.changeRequest.status) && <Alert tone="warn"><b>Yêu cầu {o.changeRequest.type === 'HUY' ? 'hủy' : 'sửa'} đơn</b> ({o.changeRequest.status === 'MOI' ? 'chờ tiếp nhận' : 'đã tiếp nhận'}): {o.changeRequest.reason}</Alert>}
        {o.checks && <Checks c={o.checks} total={o.total} />}
        {!['TU_CHOI', 'DA_HUY'].includes(o.status) && <Card title="Tiến trình"><div className="tl">{FLOW.map((t, i) => { const done = i < step || (i === 6 && o.paymentStatus === 'DA_THANH_TOAN') || (i === step && o.status === 'HOAN_THANH'); const cur = i === step && !done; const h = i === 0 ? o.submittedAt : i === 1 ? o.approvedAt : undefined;
          return <div key={t} className={`s ${done ? 'done' : cur ? 'cur' : 'todo'}`}><span className="b">{done ? <Icon n="check" size={14} sw={3} /> : cur ? <Icon n="clock" size={14} /> : null}</span><div><b>{t}</b>{h && <small>{dt(h)}</small>}{cur && i === 1 && o.status === 'CHO_BGD' && <small>Đơn vượt hạn mức – chờ Ban Giám đốc duyệt ngoại lệ</small>}</div></div>; })}</div></Card>}
        <Card title="Sản phẩm" p0><div>{o.items.map((i: any) => <Li key={i.productId} icon="box" title={`${i.name} · ${i.code}`} sub={`${i.qty} bao × ${vnd(i.price)} đ${i.shipped ? ` · đã xuất ${i.shipped}` : ''}${i.cancelled ? ` · kết thúc ${i.cancelled}` : ''}`} right={<b className="num">{vnd(i.qty * i.price)}</b>} />)}</div></Card>
        <Card title={`Lịch giao (${o.schedules.length} đợt)`}>{o.schedules.map((s: any, k: number) => { const n = s.lines.reduce((a: number, l: any) => a + l.qty, 0), r = s.lines.reduce((a: number, l: any) => a + l.reserved, 0), sh = s.lines.reduce((a: number, l: any) => a + l.shipped, 0);
          return <KV key={s._id} k={`Đợt ${k + 1} · ${date(s.date)}`} v={<span className="sm">{n} bao{sh ? ` · đã xuất ${sh}` : r ? ` · đã giữ ${r}` : ''}</span>} />; })}
          <div className="hr" /><div className="sm muted">Giao đến: <b style={{ color: 'var(--ink)' }}>{o.receiver} · {o.receiverPhone}</b><br />{o.address}</div>{o.note && <div className="sm" style={{ marginTop: 6 }}>Ghi chú: {o.note}</div>}</Card>
        {o.shipments.length > 0 && <Card title={`Đợt giao (${o.shipments.length})`} p0><div>{o.shipments.map((s: any) => <div key={s._id}><Li icon="truck" tone={s.status === 'DA_NHAN' ? '' : 'info'} title={s.code} sub={`Xuất ${dm(s.issuedAt)} · ${s.lines.map((l: any) => `${l.code} ×${l.qty}`).join(', ')}${s.plate ? ` · ${s.plate}` : ''}`} right={<><St m={SHIP} v={s.status} /><span className="sm num">{vnd(s.amount)}</span></>} />
          {s.status !== 'DA_NHAN' && <div className="row g8" style={{ padding: '0 14px 12px' }}>{can('order.arrive') && s.status === 'DANG_GIAO' && <Btn sm kind="s" busy={busy} onClick={() => void run(() => post(`/shipments/${s._id}/arrive`), 'Đã báo hàng tới đại lý')}>Báo đã giao tới</Btn>}{can('order.receive') && <Btn sm icon="checkCircle" onClick={() => setM({ k: 'recv', id: s._id })}>Xác nhận đã nhận</Btn>}</div>}</div>)}</div></Card>}
        {o.receivables?.length > 0 && <Card title="Công nợ của đơn">{o.receivables.map((r: any) => <KV key={r._id} k={`${r.shipmentCode ?? 'Điều chỉnh'} · hạn ${date(r.dueDate)}`} v={r.remaining ? <span className="red b">còn {vnd(r.remaining)}</span> : <span className="green b">đã trả</span>} />)}{is('DEALER') && o.receivables.some((r: any) => r.remaining > 0) && <div style={{ marginTop: 10 }}><Btn block kind="g" icon="upload" onClick={() => nav(`/pay?order=${o._id}`)}>Thanh toán đơn này</Btn></div>}</Card>}
        {!is('DEALER') && <History h={o.history} />}
        <Bar o={o} open={open} canShip={canShip} setM={setM} />
        {m?.k === 'approve' && <Ask title="Duyệt hạn mức" ok="Duyệt đơn" busy={busy} onClose={() => setM(null)} onOk={(c) => void go('/decide', { decision: 'APPROVE', comment: c || undefined }, 'Đã duyệt đơn')} />}
        {m?.k === 'escalate' && <Ask title="Trình BGĐ duyệt ngoại lệ" required ok="Trình BGĐ" busy={busy} onClose={() => setM(null)} onOk={(c) => void go('/decide', { decision: 'ESCALATE', comment: c }, 'Đã trình Ban Giám đốc')} />}
        {m?.k === 'info' && <Ask title="Yêu cầu bổ sung" label="Cần bổ sung gì?" required ok="Gửi yêu cầu" busy={busy} onClose={() => setM(null)} onOk={(c) => void go('/decide', { decision: 'REQUEST_INFO', comment: c }, 'Đã yêu cầu bổ sung')} />}
        {m?.k === 'reject' && <Ask title="Từ chối đơn" label="Lý do" required danger ok="Từ chối" busy={busy} onClose={() => setM(null)} onOk={(c) => void go('/decide', { decision: 'REJECT', comment: c }, 'Đã từ chối đơn')} />}
        {m?.k === 'cancel' && <Ask title={o.shipments.length ? 'Kết thúc phần chưa giao' : 'Hủy đơn'} label="Lý do" required danger ok="Xác nhận" busy={busy} onClose={() => setM(null)} onOk={(c) => void go('/cancel', { reason: c }, 'Đã cập nhật đơn')}>{o.shipments.length > 0 && <Alert tone="warn">Đơn đã xuất ít nhất một đợt nên chỉ kết thúc phần còn lại.</Alert>}</Ask>}
        {m?.k === 'req' && <ChangeReq busy={busy} onClose={() => setM(null)} onOk={(type, reason) => void go('/change-request', { type, reason }, 'Đã gửi yêu cầu')} />}
        {m?.k === 'accReq' && <Ask title="Tiếp nhận yêu cầu" ok="Tiếp nhận" busy={busy} onClose={() => setM(null)} onOk={(c) => void go('/change-request/handle', { action: 'TIEP_NHAN', note: c || undefined }, 'Đã tiếp nhận yêu cầu')} />}
        {m?.k === 'rejReq' && <Ask title="Từ chối yêu cầu" label="Lý do" required danger ok="Từ chối" busy={busy} onClose={() => setM(null)} onOk={(c) => void go('/change-request/handle', { action: 'TU_CHOI', note: c }, 'Đã từ chối yêu cầu')} />}
        {m?.k === 'recv' && <Ask title="Xác nhận đã nhận hàng" label="Phản ánh (nếu hàng thiếu / hỏng)" ok="Đã nhận đủ" busy={busy} onClose={() => setM(null)} onOk={(c) => void run(() => post(`/shipments/${m.id}/receive`, { issueNote: c || undefined }), 'Đã xác nhận nhận hàng').then((r) => r && setM(null))}><div className="muted sm">Sau khi xác nhận, khoản phải thu được ghi nhận với hạn = ngày nhận + kỳ hạn thanh toán.</div></Ask>}
        {m?.k === 'ship' && <Ship o={o} busy={busy} onClose={() => setM(null)} onOk={(body) => void go('/shipments', body, 'Đã lập phiếu xuất kho')} />}
      </>;
    }}</Q></div>
  </div>;
}
/** Thanh hành động cuối màn: chỉ các nút người dùng có quyền ở trạng thái hiện tại. */
function Bar({ o, open, canShip, setM }: { o: any; open: any[]; canShip: boolean; setM: (m: M) => void }) {
  const { can, is } = useSession(), nav = useNavigate(), b: JSX.Element[] = [];
  const req = o.changeRequest && ['MOI', 'TIEP_NHAN'].includes(o.changeRequest.status);
  if (can('order.decide') && o.status === 'CHO_KE_TOAN') { b.push(<Btn key="m" kind="s" onClick={() => setM({ k: o.checks?.credit?.level === 'OVER' ? 'escalate' : 'info' })}>{o.checks?.credit?.level === 'OVER' ? 'Trình BGĐ' : 'Bổ sung'}</Btn>); b.push(<Btn key="r" kind="d" onClick={() => setM({ k: 'reject' })}>Từ chối</Btn>); if (o.checks?.credit?.level !== 'OVER') b.push(<Btn key="a" icon="check" onClick={() => setM({ k: 'approve' })}>Duyệt</Btn>); }
  else if (is('DEALER') && ['CHO_KE_TOAN', 'CAN_BO_SUNG'].includes(o.status)) { b.push(<Btn key="c" kind="d" onClick={() => setM({ k: 'cancel' })}>Hủy đơn</Btn>); b.push(<Btn key="e" icon="edit" onClick={() => nav(`/checkout?edit=${o._id}`)}>Sửa đơn</Btn>); }
  if (req && can('order.handleRequest') && o.changeRequest.status === 'MOI') { b.push(<Btn key="rr" kind="s" onClick={() => setM({ k: 'rejReq' })}>Từ chối YC</Btn>); b.push(<Btn key="ar" onClick={() => setM({ k: 'accReq' })}>Tiếp nhận</Btn>); }
  if (can('order.cancel') && !['CHO_KE_TOAN', 'HOAN_THANH', 'DA_HUY', 'TU_CHOI', 'DA_GIAO'].includes(o.status) && (req || is('ACC_OFFICE'))) b.push(<Btn key="x" kind="d" onClick={() => setM({ k: 'cancel' })}>{o.shipments.length ? 'Kết thúc' : 'Hủy đơn'}</Btn>);
  if (can('order.requestChange') && !req && ['CHO_BGD', 'CHO_SAN_XUAT', 'SAN_SANG_GIAO', 'DANG_GIAO'].includes(o.status)) b.push(<Btn key="q" kind="s" onClick={() => setM({ k: 'req' })}>Yêu cầu hủy / sửa</Btn>);
  if (canShip) b.push(<Btn key="s" icon="truck" onClick={() => setM({ k: 'ship' })}>Xuất kho</Btn>);
  if (is('DEALER') && open.length === 1 && !b.length) b.push(<Btn key="v" icon="checkCircle" onClick={() => setM({ k: 'recv', id: open[0]._id })}>Đã nhận hàng</Btn>);
  return b.length ? <Actions>{b.slice(-3)}</Actions> : null;
}
function Checks({ c, total }: { c: any; total: number }) {
  const cr = c.credit, lvl = cr.level, tone = lvl === 'OVER' ? 'bad' : lvl === 'NEAR' ? 'warn' : 'ok';
  return <Card title="Kiểm tra trước khi duyệt" extra={<span className={`st ${tone}`}>{lvl === 'OVER' ? 'Vượt hạn mức' : lvl === 'NEAR' ? 'Gần hạn mức' : 'Trong hạn mức'}</span>}>
    <KV k="Hạn mức" v={money(cr.limit)} /><KV k="Đã dùng + đơn này" v={<b className={tone === 'ok' ? '' : tone === 'bad' ? 'red' : 'warnc'}>{short(cr.used)} + {short(total)} = {cr.projectedPct}%</b>} />
    {cr.overdue > 0 && <KV k="Nợ quá hạn" v={<span className="red b">{money(cr.overdue)} · {cr.maxOverdueDays} ngày</span>} />}
    {c.lines.map((l: any) => <KV key={l.code} k={`Tồn ${l.code}`} v={l.ok ? <span className="green">Đủ ({l.available} bao)</span> : <span className="warnc">Thiếu {l.lackBags} bao · cần SX {l.needTon} t</span>} />)}
    {c.info.map((t: string) => <div key={t} className="sm warnc" style={{ marginTop: 6 }}>⚠ {t}</div>)}
  </Card>;
}
function History({ h }: { h: any[] }) {
  const [all, setAll] = useState(false), list = [...(h ?? [])].reverse();
  return <Card title="Lịch sử xử lý" extra={list.length > 3 ? <button className="btn sm g" onClick={() => setAll(!all)}>{all ? 'Thu gọn' : `Tất cả (${list.length})`}</button> : undefined}>{(all ? list : list.slice(0, 3)).map((x, i) => <div key={i} className="kv"><span><b style={{ color: 'var(--ink)' }}>{x.action}</b>{x.note && <><br /><small>{x.note}</small></>}</span><span className="sm">{x.byName ?? x.byRole}<br /><small className="muted">{dt(x.at)}</small></span></div>)}</Card>;
}
function ChangeReq({ busy, onClose, onOk }: { busy: boolean; onClose: () => void; onOk: (t: 'HUY' | 'SUA', r: string) => void }) {
  const [t, setT] = useState<'HUY' | 'SUA'>('SUA'), [r, setR] = useState('');
  return <Sheet title="Yêu cầu hủy / sửa đơn" onClose={onClose} footer={<><Btn kind="s" onClick={onClose}>Đóng</Btn><Btn busy={busy} disabled={!r.trim()} onClick={() => onOk(t, r.trim())}>Gửi yêu cầu</Btn></>}>
    <div className="muted sm">Đơn đã được duyệt nên cần NVKD tiếp nhận và Kế toán xử lý.</div>
    {(['SUA', 'HUY'] as const).map((k) => <button key={k} className={`radio${t === k ? ' on' : ''}`} style={{ textAlign: 'left' }} onClick={() => setT(k)}><span className="o" /><b>{k === 'SUA' ? 'Sửa đơn (số lượng, ngày giao…)' : 'Hủy đơn'}</b></button>)}
    <Field label="Lý do / nội dung cần sửa" req><div className="inp"><textarea value={r} onChange={(e) => setR(e.target.value)} /></div></Field>
  </Sheet>;
}
/** KT kho xuất giao: mặc định số đang giữ; lô chọn tự động theo FIFO ở Backend. */
function Ship({ o, busy, onClose, onOk }: { o: any; busy: boolean; onClose: () => void; onOk: (b: unknown) => void }) {
  const held = o.items.map((i: any) => ({ productId: i.productId, code: i.code, max: o.schedules.reduce((a: number, s: any) => a + s.lines.filter((l: any) => l.productId === i.productId).reduce((x: number, l: any) => x + l.reserved, 0), 0) })).filter((x: any) => x.max > 0);
  const [qty, setQty] = useState<Record<string, number>>(Object.fromEntries(held.map((h: any) => [h.productId, h.max]))), [carrier, setCarrier] = useState(''), [plate, setPlate] = useState('');
  const lines = held.filter((h: any) => qty[h.productId] > 0).map((h: any) => ({ productId: h.productId, qty: Math.min(qty[h.productId], h.max) }));
  return <Sheet title="Lập phiếu xuất giao" onClose={onClose} footer={<><Btn kind="s" onClick={onClose}>Hủy</Btn><Btn icon="truck" busy={busy} disabled={!lines.length} onClick={() => onOk({ lines, carrier: carrier || undefined, plate: plate || undefined })}>Xuất kho</Btn></>}>
    {held.map((h: any) => <div key={h.productId} className="kv" style={{ alignItems: 'center' }}><span><b style={{ color: 'var(--ink)' }}>{h.code}</b><br /><small>Đang giữ {h.max} bao</small></span><div className="inp" style={{ width: 110, minHeight: 40 }}><input inputMode="numeric" value={qty[h.productId] ?? ''} onChange={(e) => setQty({ ...qty, [h.productId]: Number(e.target.value.replace(/\D/g, '')) || 0 })} /><span className="suf">bao</span></div></div>)}
    <Field label="Người / đơn vị giao"><div className="inp"><input value={carrier} onChange={(e) => setCarrier(e.target.value)} placeholder="Xe công ty, tên tài xế…" /></div></Field>
    <Field label="Biển số xe"><div className="inp"><input value={plate} onChange={(e) => setPlate(e.target.value.toUpperCase())} placeholder="36C-123.45" /></div></Field>
    <div className="hint">Số lô xuất được chọn tự động theo lô cũ trước (FIFO) và in trên phiếu xuất.</div>
  </Sheet>;
}
