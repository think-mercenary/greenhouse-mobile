import { useState } from 'react';
import { post, qs } from '../../api/client';
import { useAct, useGet } from '../../api/hooks';
import { Btn, Chips, Field, Icon, KV, Li, Q, Sheet, St } from '../../components/ui';
import { ago, date, iso } from '../../lib/format';
import { ACTIVITY, LEAD } from '../../lib/status';

/** M-SAL – khách hàng tiềm năng: thêm mới, ghi hoạt động chăm sóc. Khảo sát & đề xuất mở đại lý (nhiều ảnh, nhiều trường) làm trên web. */
export default function Leads() {
  const [st, setSt] = useState(''), q = useGet<any>(`/leads${qs({ limit: 100, status: st })}`, { keep: true }), [add, setAdd] = useState(false), [cur, setCur] = useState<any>(null);
  const stages = q.data?.stages ?? {};
  return <><div className="top"><h1>Khách hàng tiềm năng</h1><button className="btn sm" onClick={() => setAdd(true)}><Icon n="plus" size={16} />Thêm</button></div><div className="wrap">
    <Chips items={[['', 'Tất cả'], ...Object.keys(LEAD).filter((k) => stages[k]).map((k) => [k, LEAD[k][0], stages[k]] as [string, string, number])]} value={st} onChange={setSt} />
    <Q q={q} empty="Chưa có khách hàng tiềm năng" emptyIcon="userPlus">{(d: any) => <div className="list">{d.items.map((l: any) => <Li key={l._id} icon="userPlus" title={l.name} sub={`${l.code} · ${l.contact} · ${l.region}${l.potentialTon ? ` · ~${l.potentialTon} t/tháng` : ''}`} right={<St m={LEAD} v={l.stage} />} onClick={() => setCur(l)} />)}</div>}</Q>
  </div>{add && <NewLead onClose={() => setAdd(false)} />}{cur && <LeadSheet l={cur} onClose={() => setCur(null)} />}</>;
}
function NewLead({ onClose }: { onClose: () => void }) {
  const [f, setF] = useState({ name: '', contact: '', phone: '', region: '', potentialTon: '' }), { busy, run } = useAct();
  const ok = f.name && f.contact && /^0\d{9}$/.test(f.phone) && f.region;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: k === 'phone' ? e.target.value.replace(/\D/g, '').slice(0, 10) : e.target.value });
  return <Sheet title="Thêm khách hàng tiềm năng" onClose={onClose} footer={<><Btn kind="s" onClick={onClose}>Hủy</Btn><Btn busy={busy} disabled={!ok} onClick={() => void run(() => post('/leads', { ...f, potentialTon: f.potentialTon ? Number(f.potentialTon) : undefined, source: 'Mini App' }), 'Đã thêm khách hàng').then((r) => r && onClose())}>Lưu</Btn></>}>
    <Field label="Tên cửa hàng" req><div className="inp"><input value={f.name} onChange={set('name')} /></div></Field>
    <Field label="Người liên hệ" req><div className="inp"><input value={f.contact} onChange={set('contact')} /></div></Field>
    <Field label="Số điện thoại" req hint="Hệ thống chặn trùng SĐT với khách NVKD khác đang phụ trách"><div className="inp"><input inputMode="tel" value={f.phone} onChange={set('phone')} /></div></Field>
    <Field label="Khu vực" req><div className="inp"><input value={f.region} onChange={set('region')} placeholder="Tỉnh / huyện" /></div></Field>
    <Field label="Sản lượng tiềm năng"><div className="inp"><input inputMode="decimal" value={f.potentialTon} onChange={set('potentialTon')} /><span className="suf">tấn/tháng</span></div></Field>
  </Sheet>;
}
function LeadSheet({ l, onClose }: { l: any; onClose: () => void }) {
  const [type, setType] = useState<'GOI' | 'GAP' | 'BAO_GIA'>('GOI'), [content, setContent] = useState(''), { busy, run } = useAct();
  return <Sheet title={l.name} onClose={onClose} footer={<Btn block busy={busy} disabled={!content.trim()} onClick={() => void run(() => post(`/leads/${l._id}/activities`, { type, date: iso(), content }), 'Đã ghi hoạt động').then((r) => r && onClose())}>Ghi hoạt động</Btn>}>
    <div><KV k="Mã" v={l.code} /><KV k="Liên hệ" v={`${l.contact} · ${l.phone}`} /><KV k="Giai đoạn" v={<St m={LEAD} v={l.stage} />} />{l.survey && <KV k="Khảo sát" v={date(l.survey.date)} />}</div>
    {l.activities?.length > 0 && <div><div className="sm b" style={{ marginBottom: 4 }}>Hoạt động gần đây</div>{l.activities.slice(-3).reverse().map((a: any, i: number) => <KV key={i} k={`${ACTIVITY[a.type] ?? a.type} · ${ago(a.date)}`} v={<span className="sm">{a.content}</span>} />)}</div>}
    <div className="row g8">{(['GOI', 'GAP', 'BAO_GIA'] as const).map((k) => <button key={k} className={`chip${type === k ? ' on' : ''}`} onClick={() => setType(k)}>{ACTIVITY[k]}</button>)}</div>
    <Field label="Nội dung"><div className="inp"><textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Đã trao đổi gì, hẹn bước tiếp theo…" /></div></Field>
  </Sheet>;
}
