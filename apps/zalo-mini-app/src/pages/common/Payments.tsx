import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'zmp-ui';
import { post, qs } from '../../api/client';
import { useAct, useGet } from '../../api/hooks';
import { useSession } from '../../api/session';
import BillPicker, { RemoteImg } from '../../components/BillPicker';
import { Actions, Alert, Ask, Btn, Card, Check, Chips, Field, KV, Li, Q, Sheet, Skeleton, St, Top } from '../../components/ui';
import { date, dt, iso, money, parseNum, short, vnd } from '../../lib/format';
import { PAYMENT } from '../../lib/status';

/** Danh sách thanh toán: đại lý xem lịch sử; KT VP xác nhận bill. */
export default function Payments() {
  const { can, is } = useSession(), nav = useNavigate(), [st, setSt] = useState(can('payment.confirm') ? 'CHO_XAC_NHAN' : '');
  const q = useGet<any>(`/payments${qs({ limit: 100, status: st })}`, { keep: true });
  return <>{is('DEALER') ? <Top title="Lịch sử thanh toán" /> : <div className="top"><h1>Thanh toán</h1></div>}<div className="wrap">
    <Chips items={[['CHO_XAC_NHAN', 'Chờ xác nhận'], ['DA_XAC_NHAN', 'Đã xác nhận'], ['TU_CHOI', 'Từ chối'], ['', 'Tất cả']]} value={st} onChange={setSt} />
    <Q q={q} empty="Không có thanh toán" emptyIcon="receipt">{(d: any) => <div className="list">{d.items.map((p: any) => <Li key={p._id} icon="receipt" tone={p.status === 'CHO_XAC_NHAN' ? 'warn' : p.status === 'TU_CHOI' ? 'bad' : ''} title={is('DEALER') ? p.code : `${p.dealerId?.name ?? ''}`} sub={`${is('DEALER') ? '' : `${p.code} · `}${date(p.date)} · ${p.allocations?.map((a: any) => a.orderCode).join(', ') ?? ''}`} right={<><b className="num">{short(p.receivedAmount ?? p.declaredAmount)}</b><St m={PAYMENT} v={p.status} /></>} onClick={() => nav(`/payments/${p._id}`)} />)}</div>}</Q>
  </div></>;
}
/** M-ACC-01 – chi tiết thanh toán; KT VP đối chiếu sao kê rồi xác nhận / từ chối. */
export function PaymentDetail() {
  const { id } = useParams(), { can } = useSession(), q = useGet<any>(`/payments/${id}`), { busy, run } = useAct(), [img, setImg] = useState(''), [m, setM] = useState<'ok' | 'no' | null>(null);
  return <div className="pg nonav"><Top title={q.data?.code ?? 'Thanh toán'} right={q.data && <St m={PAYMENT} v={q.data.status} />} /><div className="wrap"><Q q={q}>{(p) => <>
    <Card><div className="muted sm">{p.dealerId?.name} · {p.sentByName}{p.sentBySales ? ' (NVKD gửi)' : ''} · {dt(p.createdAt)}</div><div style={{ font: '700 26px BVP', margin: '4px 0' }} className="num">{money(p.declaredAmount)}</div><div className="muted sm">Chuyển ngày {date(p.date)}{p.refNo ? ` · mã GD ${p.refNo}` : ''}</div></Card>
    {p.bills?.length > 0 && <Card title="Ảnh bill / ủy nhiệm chi"><div className="row g8 wrapf">{p.bills.map((b: string) => <RemoteImg key={b} id={b} onOpen={setImg} />)}</div><div className="hint" style={{ marginTop: 6 }}>Chạm để phóng to</div></Card>}
    <Card title="Phân bổ theo đơn">{p.allocations.map((a: any) => <KV key={a.receivableId ?? a.orderId} k={a.orderCode} v={<b className="num">{vnd(a.amount)}</b>} />)}{p.toCredit > 0 && <KV k="Vào số dư có" v={vnd(p.toCredit)} />}</Card>
    {p.note && <Card title="Ghi chú"><div className="sm">{p.note}</div></Card>}
    {p.status !== 'CHO_XAC_NHAN' && <Card><KV k="Kết quả" v={<St m={PAYMENT} v={p.status} />} />{p.receivedAmount !== undefined && <KV k="Số thực nhận" v={money(p.receivedAmount)} />}{p.confirmedByName && <KV k="Người xác nhận" v={p.confirmedByName} />}{p.rejectReason && <KV k="Lý do" v={p.rejectReason} />}</Card>}
    {can('payment.confirm') && p.status === 'CHO_XAC_NHAN' && <Actions><Btn kind="d" icon="xCircle" onClick={() => setM('no')}>Từ chối</Btn><Btn icon="check" onClick={() => setM('ok')}>Xác nhận</Btn></Actions>}
    {m === 'ok' && <Confirm p={p} busy={busy} onClose={() => setM(null)} onOk={(b) => void run(() => post(`/payments/${id}/confirm`, b), 'Đã xác nhận thanh toán').then((r) => r && setM(null))} />}
    {m === 'no' && <Ask title="Từ chối thanh toán" label="Lý do (đại lý sẽ thấy)" required danger ok="Từ chối" busy={busy} onClose={() => setM(null)} onOk={(reason) => void run(() => post(`/payments/${id}/reject`, { reason }), 'Đã từ chối').then((r) => r && setM(null))} />}
    {img && <div className="mask" style={{ alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,.9)' }} onClick={() => setImg('')}><img src={img} style={{ maxWidth: '100%', maxHeight: '90vh' }} alt="Ảnh bill" /></div>}
  </>}</Q></div></div>;
}
function Confirm({ p, busy, onClose, onOk }: { p: any; busy: boolean; onClose: () => void; onOk: (b: unknown) => void }) {
  const [amt, setAmt] = useState(String(p.declaredAmount)), [rec, setRec] = useState(false), n = parseNum(amt);
  return <Sheet title="Xác nhận đã nhận tiền" onClose={onClose} footer={<><Btn kind="s" onClick={onClose}>Hủy</Btn><Btn busy={busy} disabled={!rec || !n} onClick={() => onOk({ receivedAmount: n, reconciled: true })}>Xác nhận</Btn></>}>
    <Field label="Số tiền thực nhận" req hint={n !== p.declaredAmount ? <span className="warnc">Khác số đại lý khai ({vnd(p.declaredAmount)}): hệ thống trừ vào đơn đến hạn sớm nhất trước, thừa thì vào số dư có.</span> : 'Phân bổ theo các đơn đại lý đã chọn.'}><div className="inp"><input inputMode="numeric" value={vnd(n)} onChange={(e) => setAmt(e.target.value)} /><span className="suf">đ</span></div></Field>
    <Check on={rec} onChange={setRec}>Đã đối chiếu sao kê ngân hàng, số tiền khớp</Check>
  </Sheet>;
}
/** M-DL-04 – gửi xác nhận thanh toán kèm ảnh bill. Công nợ chỉ giảm sau khi KT VP xác nhận. */
export function Pay() {
  const [sp] = useSearchParams(), { user, is } = useSession(), nav = useNavigate(), { busy, run } = useAct();
  const dealerId = sp.get('dealer') ?? user!.dealerId, pre = sp.get('orders')?.split(',') ?? [], one = sp.get('order');
  const d = useGet<any>(dealerId ? `/debts/dealers/${dealerId}` : null), bank = useGet<any>('/settings/public');
  const [sel, setSel] = useState<string[]>(pre.length ? pre : one ? [one] : []), [amt, setAmt] = useState(''), [day, setDay] = useState(iso()), [ref, setRef] = useState(''), [bills, setBills] = useState<string[]>([]), [note, setNote] = useState('');
  const open = (d.data?.open ?? []).filter((o: any) => o.remaining > o.pendingPayment), due = open.filter((o: any) => sel.includes(o.orderId)).reduce((a: number, o: any) => a + o.remaining - o.pendingPayment, 0);
  useEffect(() => { if (!sel.length && d.data && open.length) setSel(open.filter((o: any) => o.overdueDays > 0).map((o: any) => o.orderId)); }, [d.data]); // eslint-disable-line
  useEffect(() => { setAmt(due ? String(due) : ''); }, [due]);
  const n = parseNum(amt), ok = sel.length && n > 0 && bills.length && day;
  const send = () => run(() => post('/payments', { ...(is('DEALER') ? {} : { dealerId }), orderIds: sel, amount: n, date: day, refNo: ref || undefined, bills, note: note || undefined }), 'Đã gửi cho Kế toán – chờ xác nhận').then((r) => r && nav('/payments', { replace: true }));
  const b = bank.data, code = d.data?.dealer?.code;
  return <div className="pg nonav"><Top title="Gửi xác nhận thanh toán" /><div className="wrap">
    {d.isLoading ? <Skeleton rows={3} /> : <>
      <Card title={`Thanh toán cho ${sel.length} đơn`} extra={<span className="muted sm">chạm để chọn</span>}>{open.length === 0 ? <div className="muted">Không còn đơn cần thanh toán</div> : open.map((o: any) => <div key={o.orderId} className="kv" style={{ alignItems: 'center' }}><Check on={sel.includes(o.orderId)} onChange={(v) => setSel(v ? [...sel, o.orderId] : sel.filter((x) => x !== o.orderId))}><b>{o.orderCode}</b><br /><small className={o.overdueDays ? 'red' : 'muted'}>{o.overdueDays ? `Quá hạn ${o.overdueDays} ngày` : `Hạn ${date(o.dueDate)}`}</small></Check><b className="num">{vnd(o.remaining - o.pendingPayment)}</b></div>)}{sel.length > 0 && <><div className="hr" /><KV k="Tổng" v={<b className="num">{money(due)}</b>} /></>}</Card>
      {b?.bankAccount && <Card title="Chuyển khoản đến"><KV k="Ngân hàng" v={b.bankName} /><KV k="Số tài khoản" v={<b>{b.bankAccount}</b>} /><KV k="Chủ tài khoản" v={b.bankHolder} /><KV k="Nội dung" v={<b>{code} TT {open.filter((o: any) => sel.includes(o.orderId)).map((o: any) => o.orderCode.replace('ĐH-', '')).join(' ')}</b>} /></Card>}
      <Field label="Số tiền đã chuyển" req hint="Chuyển thiếu: hệ thống trừ vào đơn đến hạn sớm nhất trước"><div className="inp"><input inputMode="numeric" value={n ? vnd(n) : ''} onChange={(e) => setAmt(e.target.value)} /><span className="suf">đ</span></div></Field>
      <Field label="Ngày chuyển" req><div className="inp"><input type="date" max={iso()} value={day} onChange={(e) => setDay(e.target.value)} /></div></Field>
      <Field label="Mã giao dịch"><div className="inp"><input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Ví dụ: FT26329001552" /></div></Field>
      <Field label="Ảnh bill / ủy nhiệm chi" req hint="Tối đa 3 ảnh"><BillPicker value={bills} onChange={setBills} /></Field>
      <Field label="Ghi chú"><div className="inp"><textarea style={{ minHeight: 48 }} value={note} onChange={(e) => setNote(e.target.value)} /></div></Field>
      <Alert>Công nợ chỉ giảm sau khi Kế toán văn phòng xác nhận đã nhận tiền.</Alert>
    </>}
  </div><Actions><Btn block icon="send" busy={busy} disabled={!ok} onClick={() => void send()}>Gửi cho Kế toán</Btn></Actions></div>;
}
