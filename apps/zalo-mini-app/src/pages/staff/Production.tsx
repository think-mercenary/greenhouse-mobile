import { useState } from 'react';
import { useNavigate, useParams } from 'zmp-ui';
import { post, qs } from '../../api/client';
import { useAct, useGet } from '../../api/hooks';
import { useSession } from '../../api/session';
import { Actions, Alert, Ask, Btn, Card, Check, Chips, Field, Icon, KV, Li, Q, Sheet, St, Top } from '../../components/ui';
import { date, dt, num, ton } from '../../lib/format';
import { BATCH, MO } from '../../lib/status';

const F: Record<string, [string, string]> = { OPEN: ['Đang chạy', 'CHO_CAP_NVL,SAN_SANG,DANG_SX,CHO_DONG'], NVL: ['Chờ cấp NVL', 'CHO_CAP_NVL'], DONE: ['Đã đóng', 'DONG'], ALL: ['Tất cả', ''] };
/** M-FAC / M-MFG – danh sách lệnh sản xuất. */
export default function Production() {
  const { is } = useSession(), nav = useNavigate(), [f, setF] = useState(is('ACC_WH') ? 'NVL' : 'OPEN');
  const q = useGet<any>(`/production/orders${qs({ limit: 60, status: F[f][1] })}`, { keep: true });
  return <><div className="top"><h1>Lệnh sản xuất</h1></div><div className="wrap">
    <Chips items={Object.keys(F).map((k) => [k, F[k][0]])} value={f} onChange={setF} />
    <Q q={q} empty="Không có lệnh sản xuất" emptyIcon="clipboard">{(d: any) => <div className="list">{d.items.map((o: any) => <MoRow key={o._id} o={o} onClick={() => nav(`/production/${o._id}`)} />)}</div>}</Q>
  </div></>;
}
export function MoRow({ o, onClick }: { o: any; onClick: () => void }) {
  const p = o.progress ?? {};
  return <button className="li" onClick={onClick} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
    <div className="row sp"><b>{o.code}</b><St m={MO} v={o.status} /></div>
    <div className="row sp sm muted"><span>{o.productCode} · {o.batchCount} mẻ · {date(o.date)}</span><span>{p.done ?? 0}/{o.batchCount} mẻ</span></div>
    <div className="bar l"><i style={{ width: `${((p.received ?? 0) / o.batchCount) * 100}%`, background: 'var(--g600)' }} /><i style={{ width: `${(((p.done ?? 0) - (p.received ?? 0)) / o.batchCount) * 100}%`, background: 'var(--sand500)' }} /></div>
    {p.waitQc > 0 && <span className="sm warnc">{p.waitQc} mẻ chờ KCS</span>}{p.failed > 0 && <span className="sm red">{p.failed} mẻ không đạt</span>}
  </button>;
}
/** Chi tiết lệnh: cấp NVL (KT kho), danh sách mẻ, đóng lệnh (GĐ NM). */
export function ProductionDetail() {
  const { id } = useParams(), { can } = useSession(), nav = useNavigate(), q = useGet<any>(`/production/orders/${id}`), { busy, run } = useAct();
  return <div className="pg nonav"><Top title={q.data?.code ?? 'Lệnh sản xuất'} right={q.data && <St m={MO} v={q.data.status} />} /><div className="wrap"><Q q={q}>{(o) => <>
    <Card><div className="b" style={{ fontSize: 16 }}>{o.productName} · {o.productCode}</div><div className="muted sm">{date(o.date)} · {o.batchCount} mẻ × {num(o.batchKg, 0)} kg · công thức {o.formulaSnapshot?.formulaCode} v{o.formulaSnapshot?.version}</div>
      <div className="stats" style={{ marginTop: 10, gridTemplateColumns: '1fr 1fr 1fr' }}><div><small className="muted">Kế hoạch</small><div className="b">{ton(o.plannedKg)} t</div></div><div><small className="muted">Đã SX</small><div className="b">{ton(o.batches.reduce((a: number, b: any) => a + (b.actualKg ?? 0), 0))} t</div></div><div><small className="muted">Nhập kho</small><div className="b">{o.batches.reduce((a: number, b: any) => a + (b.receipt?.bags ?? 0), 0)} bao</div></div></div></Card>
    {o.status === 'CHO_CAP_NVL' && <Card title="Nguyên vật liệu cần cấp">{o.issue.map((i: any) => <KV key={i.itemId} k={`${i.code} · ${i.name}`} v={`${num(i.planned, 2)} kg`} />)}</Card>}
    <Card title={`Mẻ sản xuất (${o.batches.length})`} p0><div>{o.batches.map((b: any) => <Li key={b._id} icon={b.status === 'DA_NHAP_KHO' ? 'checkCircle' : b.status === 'CHO_KCS' ? 'shield' : ['KHONG_DAT', 'GIU_LAI'].includes(b.status) ? 'alert' : 'scale'} tone={b.status === 'CHO_KCS' ? 'warn' : ['KHONG_DAT', 'GIU_LAI'].includes(b.status) ? 'bad' : ''} title={`Mẻ ${String(b.seq).padStart(2, '0')} · ${b.lotNo}`} sub={b.startAt ? `${b.operator ?? ''} · ${dt(b.startAt)}` : 'Chưa sản xuất'} right={<St m={BATCH} v={b.status} />} onClick={() => nav(`/production/${id}/batch/${b.seq}`)} />)}</div></Card>
    {can('mfg.warehouse') && o.status === 'CHO_CAP_NVL' && <Actions><Btn block icon="check" busy={busy} onClick={() => void run(() => post(`/production/orders/${id}/issue`), 'Đã xác nhận cấp NVL')}>Xác nhận đã cấp NVL</Btn></Actions>}
    {can('mfg.operate') && o.status === 'CHO_DONG' && <Actions><Btn block busy={busy} onClick={() => void run(() => post(`/production/orders/${id}/close`), 'Đã đóng lệnh')}>Đóng lệnh sản xuất</Btn></Actions>}
  </>}</Q></div></div>;
}
/** M-MFG-01 – một mẻ: cân thực tế từng NVL theo thứ tự, tick trình tự, kết thúc → KCS → nhập kho. */
export function Batch() {
  const { id, seq } = useParams(), { can } = useSession(), q = useGet<any>(`/production/orders/${id}`), { busy, run } = useAct(), [m, setM] = useState<string | null>(null);
  const o = q.data, b = o?.batches.find((x: any) => String(x.seq) === seq);
  const act = (path: string, body: unknown, ok?: string) => run(() => post(`/production/batches/${b._id}/${path}`, body), ok).then((r) => { if (r) setM(null); return r; });
  return <div className="pg nonav"><Top title={b ? `Mẻ ${String(b.seq).padStart(2, '0')} · ${o.code}` : 'Mẻ sản xuất'} right={b && <St m={BATCH} v={b.status} />} /><div className="wrap"><Q q={q}>{() => !b ? <Alert tone="bad">Không tìm thấy mẻ</Alert> : <>
    <Card><div className="row sp"><div><div className="muted sm">{o.productCode} · {o.formulaSnapshot?.formulaCode} v{o.formulaSnapshot?.version} · KL mẻ {num(o.batchKg, 0)} kg</div><div className="b" style={{ fontSize: 16 }}>Số lô {b.lotNo}</div></div></div>
      {b.startAt && <div className="sm muted" style={{ marginTop: 4 }}>Bắt đầu {dt(b.startAt)}{b.endAt ? ` · kết thúc ${dt(b.endAt)}` : ''} · {b.operator}</div>}</Card>
    {o.formulaSnapshot?.safety && b.status === 'CHUA_SX' && <Alert tone="warn" icon="shield">{o.formulaSnapshot.safety}</Alert>}
    {b.status !== 'CHUA_SX' && <Card title="Cân từng nguyên liệu (thứ tự cho vào cối)">{[...b.weighings].sort((a: any, c: any) => a.order - c.order).map((w: any) => <Weigh key={w.itemId} w={w} edit={can('mfg.operate') && b.status === 'DANG_SX'} busy={busy} onSave={(actual) => void act('weigh', { itemId: w.itemId, actual, loaded: true })} onAccept={() => void act('accept', { itemId: w.itemId }, 'Đã chấp nhận sai lệch')} />)}</Card>}
    {b.status !== 'CHUA_SX' && <Card title="Trình tự sản xuất">{b.steps.map((s: any) => <div key={s.no} style={{ padding: '6px 0' }}><Check on={s.done} onChange={(v) => can('mfg.operate') && b.status === 'DANG_SX' && void act('step', { no: s.no, done: v })}><span className="sm">{String(s.no).padStart(2, '0')}. {s.text}</span></Check></div>)}</Card>}
    {b.qc && <Card title="Kết quả KCS" extra={<span className={`st ${b.qc.conclusion === 'DAT' ? 'ok' : 'bad'}`}>{b.qc.conclusion === 'DAT' ? 'Đồng ý xuất' : 'Không đồng ý xuất'}</span>}>{b.qc.results.map((r: any) => <KV key={r.name} k={r.name} v={<span className={r.pass ? '' : 'red b'}>{num(r.value)} {r.unit}</span>} />)}{b.qc.byName && <div className="sm muted">{b.qc.byName} · {dt(b.qc.at)}</div>}</Card>}
    {b.lateTests?.length > 0 && <Card title="Cường độ R1 / R3 / R28">{b.lateTests.map((t: any) => <KV key={t.name} k={`${t.name} (${t.spec ?? ''})`} v={t.value !== undefined ? <span className={t.pass === false ? 'red b' : 'green b'}>{num(t.value)} {t.unit}</span> : <span className="muted sm">hạn {date(t.dueDate)}</span>} />)}</Card>}
    {can('mfg.operate') && b.status === 'CHUA_SX' && <Actions><Btn block icon="activity" onClick={() => setM('start')}>Bắt đầu mẻ</Btn></Actions>}
    {can('mfg.operate') && b.status === 'DANG_SX' && <Actions><Btn block icon="check" busy={busy} disabled={!b.weighings.every((w: any) => w.weighed && (w.ok || w.acceptedByName)) || !b.steps.every((s: any) => s.done)} onClick={() => void act('finish', {}, 'Đã kết thúc mẻ, chờ KCS')}>Kết thúc mẻ & gửi KCS</Btn></Actions>}
    {can('mfg.qc') && b.status === 'CHO_KCS' && <Actions><Btn block icon="shield" onClick={() => setM('qc')}>Nhập kết quả KCS</Btn></Actions>}
    {can('mfg.warehouse') && b.status === 'DAT' && <Actions><Btn block icon="warehouse" busy={busy} onClick={() => void act('receive', {}, 'Đã nhập kho thành phẩm')}>Đóng bao & nhập kho</Btn></Actions>}
    {can('mfg.operate') && ['KHONG_DAT', 'GIU_LAI'].includes(b.status) && <Actions><Btn kind="d" onClick={() => setM('HUY')}>Hủy mẻ</Btn><Btn onClick={() => setM('LAM_LAI')}>Làm lại / trộn bổ sung</Btn></Actions>}
    {can('mfg.qc') && ['DAT', 'DA_NHAP_KHO'].includes(b.status) && b.lateTests?.some((t: any) => t.value === undefined) && <Actions><Btn block kind="g" onClick={() => setM('late')}>Nhập cường độ R1 / R3 / R28</Btn></Actions>}
    {m === 'start' && <Ask title="Bắt đầu mẻ" label="Người thao tác" required ok="Bắt đầu" busy={busy} onClose={() => setM(null)} onOk={(operator) => void act('start', { operator }, 'Đã bắt đầu mẻ')} />}
    {(m === 'HUY' || m === 'LAM_LAI') && <Ask title={m === 'HUY' ? 'Hủy mẻ không đạt' : 'Làm lại / trộn bổ sung'} label="Ghi chú xử lý" required danger={m === 'HUY'} ok="Xác nhận" busy={busy} onClose={() => setM(null)} onOk={(note) => void act('handle', { method: m, note }, 'Đã ghi nhận xử lý')}><div className="hint">Hạ cấp sang mã sản phẩm khác (cần BGĐ duyệt) thực hiện trên web.</div></Ask>}
    {m === 'qc' && <Qc specs={(o.formulaSnapshot?.qcSpecs ?? []).filter((s: any) => s.forRelease)} busy={busy} onClose={() => setM(null)} onOk={(body) => void act('qc', body, 'Đã ghi nhận KCS')} />}
    {m === 'late' && <Late tests={b.lateTests.filter((t: any) => t.value === undefined)} busy={busy} onClose={() => setM(null)} onOk={(body) => void act('late-test', body, 'Đã ghi nhận cường độ')} />}
  </>}</Q></div></div>;
}
function Weigh({ w, edit, busy, onSave, onAccept }: { w: any; edit: boolean; busy: boolean; onSave: (n: number) => void; onAccept: () => void }) {
  const [v, setV] = useState(w.actual !== undefined ? String(w.actual) : ''), n = Number(v.replace(',', '.')), dev = n && w.target ? ((n - w.target) / w.target) * 100 : 0, bad = !!n && Math.abs(dev) > w.tolerancePct;
  return <div className="kv" style={{ alignItems: 'center' }}>
    <span style={{ flex: 1 }}><b style={{ color: 'var(--ink)' }}>{w.order}. {w.name}</b><br /><small>Định mức {num(w.target, 2)} kg (±{w.tolerancePct}%){n ? <> · <b className={bad ? 'red' : 'green'}>lệch {dev > 0 ? '+' : ''}{num(dev, 1)}%</b></> : null}</small>
      {w.weighed && !w.ok && !w.acceptedByName && <><br /><small className="red">Vượt dung sai – cân lại hoặc GĐ NM chấp nhận</small>{edit && <button className="btn sm d" style={{ marginTop: 6 }} disabled={busy} onClick={onAccept}>Chấp nhận sai lệch</button>}</>}
      {w.acceptedByName && <><br /><small className="warnc">Đã chấp nhận: {w.acceptedByName}</small></>}</span>
    {edit ? <div className="row g8"><div className="inp" style={{ width: 96, minHeight: 40, borderColor: bad ? 'var(--bad)' : undefined }}><input inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} /></div><button className="add" aria-label="Lưu" disabled={busy || !n || n === w.actual} onClick={() => onSave(n)} style={{ opacity: !n || n === w.actual ? 0.4 : 1 }}><Icon n="check" size={18} sw={2.6} /></button></div> : <b className="num">{w.actual !== undefined ? num(w.actual, 2) : '—'}</b>}
  </div>;
}
function Qc({ specs, busy, onClose, onOk }: { specs: any[]; busy: boolean; onClose: () => void; onOk: (b: unknown) => void }) {
  const [v, setV] = useState<Record<string, string>>({}), val = (s: any) => Number((v[s.name] ?? '').replace(',', '.'));
  const pass = (s: any) => { const x = val(s); return s.kind === 'RANGE' ? x >= s.min && x <= s.max : s.kind === 'GTE' ? x >= s.min : true; };
  const all = specs.every((s) => v[s.name]), ok = all && specs.every(pass), [concl, setConcl] = useState<'DAT' | 'KHONG_DAT' | null>(null), c = concl ?? (all ? (ok ? 'DAT' : 'KHONG_DAT') : null);
  return <Sheet title="Kiểm tra chất lượng (KCS)" onClose={onClose} footer={<><Btn kind="s" onClick={onClose}>Hủy</Btn><Btn busy={busy} disabled={!all || !c} kind={c === 'KHONG_DAT' ? 'd' : undefined} onClick={() => onOk({ results: specs.map((s) => ({ name: s.name, value: val(s) })), conclusion: c })}>{c === 'KHONG_DAT' ? 'Không đồng ý xuất' : 'Đồng ý xuất'}</Btn></>}>
    {specs.map((s) => <Field key={s.name} label={`${s.name} (${s.kind === 'RANGE' ? `${s.min}–${s.max}` : `≥ ${s.min}`} ${s.unit})`} hint={v[s.name] ? (pass(s) ? <span className="green">Đạt</span> : <span className="red">Ngoài tiêu chuẩn</span>) : undefined}><div className="inp"><input inputMode="decimal" value={v[s.name] ?? ''} onChange={(e) => setV({ ...v, [s.name]: e.target.value })} /><span className="suf">{s.unit}</span></div></Field>)}
    {all && <div className="row g8">{(['DAT', 'KHONG_DAT'] as const).map((k) => <button key={k} className={`radio${c === k ? ' on' : ''}`} style={{ flex: 1 }} onClick={() => setConcl(k)}><span className="o" /><b>{k === 'DAT' ? 'Đồng ý xuất' : 'Không đồng ý'}</b></button>)}</div>}
  </Sheet>;
}
function Late({ tests, busy, onClose, onOk }: { tests: any[]; busy: boolean; onClose: () => void; onOk: (b: unknown) => void }) {
  const [name, setName] = useState(tests[0]?.name ?? ''), [v, setV] = useState('');
  return <Sheet title="Nhập cường độ" onClose={onClose} footer={<><Btn kind="s" onClick={onClose}>Hủy</Btn><Btn busy={busy} disabled={!v} onClick={() => onOk({ name, value: Number(v.replace(',', '.')) })}>Lưu</Btn></>}>
    <div className="row g8 wrapf">{tests.map((t) => <button key={t.name} className={`chip${name === t.name ? ' on' : ''}`} onClick={() => setName(t.name)}>{t.name}</button>)}</div>
    <Field label={`Giá trị ${name}`} hint={tests.find((t) => t.name === name)?.spec}><div className="inp"><input inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} /><span className="suf">MPa</span></div></Field>
  </Sheet>;
}
