import { useState } from 'react';
import { useNavigate, useParams } from 'zmp-ui';
import { useCart } from '../../api/cart';
import { useGet } from '../../api/hooks';
import { Actions, Bag, Btn, Card, Empty, KV, Qty, Skeleton, St, Top } from '../../components/ui';
import { toast } from '../../components/toast';
import { money, num, vnd } from '../../lib/format';
import { STOCK_LABEL } from '../../lib/status';

/** m04 – chi tiết sản phẩm (dùng danh sách sản phẩm đang bán, Backend không cần API riêng). */
export default function Product() {
  const { id } = useParams(), q = useGet<any[]>('/products'), cart = useCart(), nav = useNavigate();
  const p = q.data?.find((x) => x._id === id), [qty, setQty] = useState(0);
  if (q.isLoading) return <><Top title="Sản phẩm" /><div className="wrap"><Skeleton rows={3} h={120} /></div></>;
  if (!p) return <><Top title="Sản phẩm" /><Empty icon="box">Sản phẩm không còn bán</Empty></>;
  const n = qty || p.minQty;
  return <div className="pg nonav">
    <Top title={p.code} />
    <div style={{ background: 'var(--g50)', display: 'flex', justifyContent: 'center', padding: 18 }}><Bag code={p.code} line={p.lineId?.name} size={150} /></div>
    <div className="wrap">
      <div className="card"><div className="row g8"><span className="st g">{p.lineId?.name}</span><St m={STOCK_LABEL} v={p.stockLabel} /></div>
        <div style={{ font: '700 19px BVP', margin: '8px 0 2px' }}>{p.name}</div><div className="muted sm">{p.code}{p.englishName ? ` · ${p.englishName}` : ''}</div>
        <div className="row sp" style={{ marginTop: 10 }}><div><span style={{ font: '700 24px BVP', color: 'var(--g800)' }} className="num">{vnd(p.price)} đ</span><span className="muted"> / bao</span></div><div className="tr sm muted">Đặt tối thiểu<br /><b style={{ color: 'var(--ink)' }}>{p.minQty} bao</b></div></div></div>
      <Card title="Thông số"><KV k="Quy cách" v={`Bao ${p.kgPerBag} kg`} /><KV k="Dòng sản phẩm" v={p.lineId?.name} /><KV k="Tình trạng" v={STOCK_LABEL[p.stockLabel]?.[0] ?? '—'} /></Card>
      {p.description && <Card title="Mô tả"><div className="sm" style={{ color: 'var(--ink2)' }}>{p.description}</div></Card>}
      <Card title="Số lượng"><div className="row sp"><Qty value={n} min={p.minQty} onChange={setQty} /><div className="tr"><b className="num">{money(n * p.price)}</b><div className="muted sm">{num((n * p.kgPerBag) / 1000, 2)} tấn</div></div></div></Card>
    </div>
    <Actions><Btn kind="s" onClick={() => { cart.add(p._id, n); toast(`Đã thêm ${n} bao vào giỏ`); }}>Thêm vào giỏ</Btn><Btn icon="cart" onClick={() => { cart.add(p._id, n); nav('/cart'); }}>Đặt ngay</Btn></Actions>
  </div>;
}
