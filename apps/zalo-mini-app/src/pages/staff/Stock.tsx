import { useState } from 'react';
import { useGet } from '../../api/hooks';
import { Chips, Icon, Li, Q, St } from '../../components/ui';
import { num } from '../../lib/format';
import { STOCK } from '../../lib/status';

const T: [string, string][] = [['NVL', 'NVL'], ['BAO_BI', 'Bao bì'], ['PALLET', 'Pallet'], ['TP', 'Thành phẩm']];
/** M-INV-01 – tồn kho theo loại: khả dụng, đủ / thiếu cho KHSX. */
export default function Stock() {
  const q = useGet<any[]>('/inventory/stock'), [t, setT] = useState('NVL'), [s, setS] = useState('');
  const list = (q.data ?? []).filter((x) => x.type === t && (!s || `${x.code} ${x.name}`.toLowerCase().includes(s.toLowerCase())));
  return <><div className="top"><h1>Tồn kho</h1></div><div className="wrap">
    <div className="search"><Icon n="search" /><input value={s} onChange={(e) => setS(e.target.value)} placeholder="Mã, tên vật tư…" /></div>
    <Chips items={T.map(([k, l]) => [k, l, (q.data ?? []).filter((x) => x.type === k && x.state && x.state !== 'DU').length || undefined])} value={t} onChange={setT} />
    <Q q={q} isEmpty={() => !list.length} empty="Không có vật tư">{() => <div className="list">{list.map((x) => <Li key={x._id} icon={t === 'TP' ? 'box' : t === 'PALLET' ? 'pallet' : 'package'} tone={x.state === 'THIEU' ? 'bad' : x.state === 'SAP_THIEU' ? 'warn' : ''} title={x.name} sub={`${x.code} · khả dụng ${num(x.available, 0)} ${x.unit}${x.planNeed ? ` · KHSX cần ${num(x.planNeed, 0)}` : ''}${x.daysLeft !== undefined && x.daysLeft !== null ? ` · đủ ${x.daysLeft} ngày` : ''}`} right={<><b className="num">{num(x.qty, 0)}</b>{x.state && <St m={STOCK} v={x.state} />}</>} />)}</div>}</Q>
  </div></>;
}
