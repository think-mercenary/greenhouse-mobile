import { useMemo, useState } from 'react';
import { useNavigate } from 'zmp-ui';
import { useCart } from '../../api/cart';
import { useGet } from '../../api/hooks';
import { Bag, Chips, Icon, Q } from '../../components/ui';
import { toast } from '../../components/toast';
import { vnd } from '../../lib/format';
import { STOCK_LABEL } from '../../lib/status';
import { St } from '../../components/ui';

/** m03 – danh mục sản phẩm: tìm kiếm, lọc theo dòng, thêm nhanh vào giỏ với số lượng tối thiểu. */
export default function Catalog() {
  const q = useGet<any[]>('/products'), nav = useNavigate(), cart = useCart(), [line, setLine] = useState('ALL'), [s, setS] = useState('');
  const lines = useMemo(() => { const m = new Map<string, string>(); (q.data ?? []).forEach((p) => p.lineId && m.set(p.lineId._id, p.lineId.name)); return [...m]; }, [q.data]);
  const list = (q.data ?? []).filter((p) => (line === 'ALL' || p.lineId?._id === line) && (!s || `${p.code} ${p.name}`.toLowerCase().includes(s.toLowerCase())));
  return <>
    <div className="top"><h1>Sản phẩm</h1><button className="ib" onClick={() => nav('/cart')} aria-label="Giỏ hàng"><Icon n="cart" />{!!cart.items.length && <span className="dot">{cart.items.length}</span>}</button></div>
    <div className="wrap">
      <div className="search"><Icon n="search" /><input value={s} onChange={(e) => setS(e.target.value)} placeholder="Tìm tên, mã sản phẩm…" /></div>
      <Chips items={[['ALL', 'Tất cả', (q.data ?? []).length], ...lines.map(([id, n]) => [id, n] as [string, string])]} value={line} onChange={setLine} />
      <Q q={q} rows={4} h={200} empty="Chưa có sản phẩm đang bán" isEmpty={() => list.length === 0}>{() => <div className="pgrid">{list.map((p) => <a key={p._id} className="pc" onClick={() => nav(`/product/${p._id}`)}>
        <div className="art"><St m={STOCK_LABEL} v={p.stockLabel} /><Bag code={p.code} line={p.lineId?.name} size={92} /></div>
        <div className="bd"><b>{p.name}</b><small>{p.code} · bao {p.kgPerBag} kg</small><div className="ft"><b className="num">{vnd(p.price)} đ</b><button className="add" aria-label="Thêm vào giỏ" onClick={(e) => { e.stopPropagation(); cart.add(p._id, p.minQty); toast(`Đã thêm ${p.minQty} bao ${p.code}`); }}><Icon n="plus" size={18} sw={2.4} /></button></div></div>
      </a>)}</div>}</Q>
    </div>
  </>;
}
