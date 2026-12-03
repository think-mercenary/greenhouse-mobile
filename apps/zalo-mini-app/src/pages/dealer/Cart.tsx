import { useNavigate } from 'zmp-ui';
import { useCart } from '../../api/cart';
import { useGet } from '../../api/hooks';
import { Actions, Bag, Btn, Empty, Icon, Qty, Skeleton, Top } from '../../components/ui';
import { money, num, vnd } from '../../lib/format';

/** m05 – giỏ hàng. */
export default function Cart() {
  const cart = useCart(), ps = useGet<any[]>('/products'), nav = useNavigate();
  const rows = cart.items.map((i) => ({ ...i, p: ps.data?.find((x) => x._id === i.productId) })).filter((r) => r.p);
  const total = rows.reduce((a, r) => a + r.qty * r.p.price, 0), kg = rows.reduce((a, r) => a + r.qty * r.p.kgPerBag, 0);
  const low = rows.filter((r) => r.qty < r.p.minQty);
  return <div className="pg nonav">
    <Top title={`Giỏ hàng (${rows.length})`} right={rows.length ? <button className="btn sm s" onClick={cart.clear}>Xóa hết</button> : undefined} />
    <div className="wrap">
      {cart.q.isLoading || ps.isLoading ? <Skeleton rows={3} h={92} /> : !rows.length ? <div className="card"><Empty icon="cart">Giỏ hàng trống<div style={{ marginTop: 10 }}><button className="btn sm" onClick={() => nav('/catalog')}>Chọn sản phẩm</button></div></Empty></div> :
        <div className="list">{rows.map((r) => <div key={r.productId} className="li" style={{ alignItems: 'flex-start' }}>
          <div style={{ background: 'var(--g50)', borderRadius: 10, padding: 4 }}><Bag code={r.p.code} line={r.p.lineId?.name} size={50} /></div>
          <div className="m"><b>{r.p.name}</b><small>{r.p.code} · {vnd(r.p.price)} đ/bao · tối thiểu {r.p.minQty}</small>
            <div className="row sp" style={{ marginTop: 8 }}><Qty value={r.qty} min={r.p.minQty} onChange={(n) => cart.set(r.productId, n)} /><b className="num">{vnd(r.qty * r.p.price)}</b></div></div>
          <button className="back" style={{ border: 0, background: 'none' }} aria-label="Xóa" onClick={() => cart.remove(r.productId)}><Icon n="trash" size={18} color="var(--ink3)" /></button>
        </div>)}</div>}
      {rows.length > 0 && <div className="card"><div className="kv"><span>Tạm tính ({rows.length} sản phẩm)</span><b>{money(total)}</b></div><div className="kv"><span>Khối lượng</span><span>{num(kg / 1000, 2)} tấn</span></div><div className="kv"><span>Phí vận chuyển</span><span>Theo chính sách giao hàng</span></div></div>}
    </div>
    {rows.length > 0 && <Actions><div className="sum"><small>Tổng giá trị</small><b className="num">{money(total)}</b></div><Btn disabled={low.length > 0} onClick={() => nav('/checkout')}>Tiếp tục</Btn></Actions>}
  </div>;
}
