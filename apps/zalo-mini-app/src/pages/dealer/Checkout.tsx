import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'zmp-ui';
import { post, put } from '../../api/client';
import { useCart } from '../../api/cart';
import { useAct, useGet } from '../../api/hooks';
import { useSession } from '../../api/session';
import { Actions, Alert, Btn, Card, Field, Icon, Qty, Sheet, Skeleton, Top } from '../../components/ui';
import { date, dayjs, iso, money, short, vnd } from '../../lib/format';

/**
 * m06 – xác nhận đơn: địa chỉ, ngày giao (1 đợt hoặc chia đều nhiều tuần – PLN-F02), hình thức thanh toán.
 * Dùng cho: đại lý đặt từ giỏ; NVKD đặt thay đại lý (?dealer=); sửa đơn cần bổ sung (?edit=).
 */
export default function Checkout() {
  const [sp] = useSearchParams(), edit = sp.get('edit'), forDealer = sp.get('dealer'), { is } = useSession(), nav = useNavigate(), cart = useCart(), { busy, run } = useAct();
  const ps = useGet<any[]>('/products'), old = useGet<any>(edit ? `/orders/${edit}` : null);
  const dealerId = forDealer ?? old.data?.dealerId?._id;
  const me = useGet<any>(is('DEALER') ? '/dealers/me' : dealerId ? `/dealers/${dealerId}` : null);
  const [lines, setLines] = useState<{ productId: string; qty: number }[] | null>(null);
  const [addr, setAddr] = useState({ receiver: '', receiverPhone: '', address: '' }), [pickAddr, setPickAddr] = useState(false);
  const [first, setFirst] = useState(iso(dayjs().add(3, 'day'))), [weeks, setWeeks] = useState(1), [pay, setPay] = useState<'CONG_NO' | 'CK_TRUOC'>('CONG_NO'), [note, setNote] = useState('');
  useEffect(() => { // khởi tạo từ đơn cũ (sửa) hoặc giỏ hàng
    if (lines) return;
    if (edit && old.data) { const o = old.data; setLines(o.items.map((i: any) => ({ productId: i.productId, qty: i.qty }))); setAddr({ receiver: o.receiver, receiverPhone: o.receiverPhone, address: o.address }); setPay(o.paymentMethod); setNote(o.note ?? ''); setFirst(iso(o.schedules[0]?.date)); setWeeks(o.schedules.length); }
    else if (!edit && !is('DEALER')) setLines([]);
    else if (!edit && cart.q.data) setLines(cart.items);
  }, [edit, old.data, cart.q.data]); // eslint-disable-line
  useEffect(() => { const a = me.data?.addresses?.find((x: any) => x.isDefault) ?? me.data?.addresses?.[0]; if (a && !addr.address) setAddr({ receiver: a.receiver, receiverPhone: a.phone, address: a.address }); }, [me.data]); // eslint-disable-line
  if (!lines || ps.isLoading || me.isLoading) return <><Top title="Xác nhận đơn hàng" /><div className="wrap"><Skeleton rows={4} h={90} /></div></>;
  const rows = lines.map((l) => ({ ...l, p: ps.data!.find((x) => x._id === l.productId) })).filter((r) => r.p);
  const total = rows.reduce((a, r) => a + r.qty * r.p.price, 0), credit = me.data?.credit;
  // chia đều theo tuần, phần dư dồn vào đợt đầu
  const schedules = Array.from({ length: weeks }, (_, w) => ({ date: iso(dayjs(first).add(w * 7, 'day')), lines: rows.map((r) => ({ productId: r.productId, qty: Math.floor(r.qty / weeks) + (w === 0 ? r.qty % weeks : 0) })).filter((l) => l.qty > 0) }));
  const okPhone = /^0\d{9}$/.test(addr.receiverPhone), valid = rows.length && addr.receiver && okPhone && addr.address && !dayjs(first).isBefore(dayjs(), 'day');
  const send = () => run(async () => {
    const body = { ...(forDealer ? { dealerId: forDealer } : {}), items: rows.map((r) => ({ productId: r.productId, qty: r.qty })), schedules, ...addr, paymentMethod: pay, note: note || undefined };
    const o = edit ? await put(`/orders/${edit}`, body) : await post('/orders', body);
    nav(`/order-sent/${o._id}`, { replace: true });
  });
  return <div className="pg nonav">
    <Top title={edit ? 'Sửa & gửi lại đơn' : 'Xác nhận đơn hàng'} />
    <div className="wrap">
      {forDealer && me.data && <Alert icon="store">Đặt thay <b>{me.data.name}</b> ({me.data.code})</Alert>}
      {(edit || !is('DEALER')) && <Card title="Sản phẩm" extra={<span className="muted sm">bao</span>}>{ps.data!.map((p) => { const l = lines.find((x) => x.productId === p._id); return <div key={p._id} className="kv" style={{ alignItems: 'center' }}><span><b style={{ color: 'var(--ink)' }}>{p.code}</b><br /><small>{vnd(p.price)} đ · tối thiểu {p.minQty}</small></span>{l ? <Qty value={l.qty} min={0} onChange={(n) => setLines(n ? lines.map((x) => (x.productId === p._id ? { ...x, qty: n } : x)) : lines.filter((x) => x.productId !== p._id))} /> : <button className="btn sm g" onClick={() => setLines([...lines, { productId: p._id, qty: p.minQty }])}>Thêm</button>}</div>; })}</Card>}
      <Card title="Giao hàng đến" extra={me.data?.addresses?.length > 1 ? <button className="btn sm g" onClick={() => setPickAddr(true)}>Đổi</button> : undefined}>
        <div className="col g8">
          <Field label="Người nhận" req><div className="inp"><input value={addr.receiver} onChange={(e) => setAddr({ ...addr, receiver: e.target.value })} /></div></Field>
          <Field label="Số điện thoại" req hint={addr.receiverPhone && !okPhone ? <span className="red">Gồm 10 số, bắt đầu bằng 0</span> : undefined}><div className="inp"><input inputMode="tel" value={addr.receiverPhone} onChange={(e) => setAddr({ ...addr, receiverPhone: e.target.value.replace(/\D/g, '').slice(0, 10) })} /></div></Field>
          <Field label="Địa chỉ giao" req><div className="inp"><textarea style={{ minHeight: 48 }} value={addr.address} onChange={(e) => setAddr({ ...addr, address: e.target.value })} /></div></Field>
        </div>
      </Card>
      <Card title="Ngày giao mong muốn">
        <div className="col g12">
          <div className="inp"><Icon n="calendar" color="var(--ink3)" /><input type="date" min={iso()} value={first} onChange={(e) => setFirst(e.target.value)} /></div>
          <div className="row sp"><span className="sm">Chia giao theo tuần</span><div className="qty"><button onClick={() => setWeeks(Math.max(1, weeks - 1))}>−</button><input readOnly value={`${weeks} đợt`} style={{ width: 64 }} /><button onClick={() => setWeeks(Math.min(8, weeks + 1))}>+</button></div></div>
          {weeks > 1 && <div className="col g8">{schedules.map((s, i) => <div key={i} className="kv"><span>Đợt {i + 1} · {date(s.date)}</span><span className="sm">{s.lines.map((l) => `${rows.find((r) => r.productId === l.productId)!.p.code} ×${l.qty}`).join(', ')}</span></div>)}</div>}
        </div>
      </Card>
      <Card title="Hình thức thanh toán"><div className="col g8">
        {([['CONG_NO', 'Ghi công nợ', `Thanh toán theo kỳ hạn ${me.data?.paymentTermDays ?? 30} ngày từ khi nhận hàng`], ['CK_TRUOC', 'Chuyển khoản trước khi giao', 'Kho chỉ xuất hàng sau khi kế toán xác nhận tiền về']] as const).map(([k, t, s]) => <button key={k} className={`radio${pay === k ? ' on' : ''}`} style={{ textAlign: 'left' }} onClick={() => setPay(k)}><span className="o" /><span><b>{t}</b><small>{s}</small></span></button>)}
      </div></Card>
      {credit && pay === 'CONG_NO' && total > credit.available && <Alert tone="warn">Giá trị đơn vượt hạn mức khả dụng ({short(Math.max(0, credit.available))} đ). Đơn vẫn được gửi và sẽ được Kế toán xem xét, có thể trình Ban Giám đốc.</Alert>}
      <Card title={`Tóm tắt đơn hàng · ${rows.length} sản phẩm`}>{rows.map((r) => <div key={r.productId} className="kv"><span>{r.p.name} × {r.qty}</span><span className="num">{vnd(r.qty * r.p.price)}</span></div>)}</Card>
      <Field label="Ghi chú cho đơn"><div className="inp"><textarea style={{ minHeight: 48 }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ví dụ: giao buổi sáng, xe vào được 10 tấn" /></div></Field>
    </div>
    <Actions><div className="sum"><small>Tổng thanh toán</small><b className="num">{money(total)}</b></div><Btn icon="send" busy={busy} disabled={!valid} onClick={() => void send()}>{edit ? 'Gửi lại' : 'Gửi đơn'}</Btn></Actions>
    {pickAddr && <Sheet title="Chọn địa chỉ giao" onClose={() => setPickAddr(false)}>{me.data.addresses.map((a: any) => <button key={a._id} className={`radio${a.address === addr.address ? ' on' : ''}`} style={{ textAlign: 'left' }} onClick={() => { setAddr({ receiver: a.receiver, receiverPhone: a.phone, address: a.address }); setPickAddr(false); }}><span className="o" /><span><b>{a.receiver} · {a.phone}</b><small>{a.address}</small></span></button>)}</Sheet>}
  </div>;
}
