import { useState } from 'react';
import { useNavigate, useParams } from 'zmp-ui';
import { post, qs } from '../../api/client';
import { useAct, useGet } from '../../api/hooks';
import { useSession } from '../../api/session';
import { Actions, Ask, Btn, Card, Chips, Field, KV, Li, Q, St, Top } from '../../components/ui';
import { ago, date, dt, money, num, parseNum, short, ton, vnd } from '../../lib/format';
import { APPROVAL, APPROVAL_TYPE } from '../../lib/status';

/** M-BOD-02 – trung tâm phê duyệt: chờ tôi duyệt / tôi đã gửi / đã xử lý. */
export default function Approvals() {
  const { can } = useSession(), nav = useNavigate(), [box, setBox] = useState(can('approval.decide') ? 'inbox' : 'mine');
  const q = useGet<any>(`/approvals${qs({ box, limit: 100 })}`, { keep: true });
  return <><div className="top"><h1>Phê duyệt</h1></div><div className="wrap">
    <Chips items={[...(can('approval.decide') ? [['inbox', 'Chờ tôi duyệt', box === 'inbox' ? q.data?.total : undefined] as [string, string, number?], ['done', 'Đã xử lý'] as [string, string]] : []), ['mine', 'Tôi đã gửi'], ['all', 'Tất cả']]} value={box} onChange={setBox} />
    <Q q={q} empty={box === 'inbox' ? 'Không có yêu cầu chờ bạn duyệt' : 'Không có yêu cầu'} emptyIcon="stamp">{(d: any) => <div className="list">{d.items.map((r: any) => <Li key={r._id} icon={(APPROVAL_TYPE[r.type]?.[1] ?? 'stamp') as any} tone={r.status === 'CHO_DUYET' ? 'warn' : ''} title={r.title} sub={`${APPROVAL_TYPE[r.type]?.[0] ?? r.type} · ${r.requesterName} · ${ago(r.createdAt)}`} right={<St m={APPROVAL} v={r.status} />} onClick={() => nav(`/approvals/${r._id}`)} />)}</div>}</Q>
  </div></>;
}
export function ApprovalDetail() {
  const { id } = useParams(), { user, is } = useSession(), q = useGet<any>(`/approvals/${id}`), { busy, run } = useAct(), [m, setM] = useState<'APPROVE' | 'RETURN' | 'REJECT' | null>(null), [limit, setLimit] = useState(''), nav = useNavigate();
  const decide = (decision: string, comment: string, extra = {}) => run(() => post(`/approvals/${id}/decide`, { decision, comment: comment || undefined, ...extra }), decision === 'APPROVE' ? 'Đã phê duyệt' : decision === 'RETURN' ? 'Đã yêu cầu chỉnh sửa' : 'Đã từ chối').then((r) => r && nav(-1));
  return <div className="pg nonav"><Top title={q.data?.code ?? 'Yêu cầu'} right={q.data && <St m={APPROVAL} v={q.data.status} />} /><div className="wrap"><Q q={q}>{(r) => {
    const step = r.steps[r.current], mine = r.status === 'CHO_DUYET' && step?.roles?.some((x: string) => user!.roles.includes(x)) && r.requesterId !== user!.id;
    return <>
      <Card><span className="st warn">{APPROVAL_TYPE[r.type]?.[0] ?? r.type}</span><div style={{ font: '700 17px BVP', margin: '8px 0 4px' }}>{r.title}</div><div className="muted sm">{r.requesterName} · {dt(r.createdAt)}</div>{r.summary && <div className="sm" style={{ marginTop: 8 }}>{r.summary}</div>}</Card>
      <Detail type={r.type} d={r.detail} />
      <Card title="Các bước duyệt">{r.steps.map((s: any, i: number) => <KV key={i} k={`${i + 1}. ${s.label}`} v={s.approverName ? <span className="sm"><b>{s.decision === 'APPROVE' ? 'Duyệt' : s.decision === 'RETURN' ? 'Trả về' : s.decision === 'REJECT' ? 'Từ chối' : ''}</b> · {s.approverName}{s.comment ? <><br /><small className="muted">{s.comment}</small></> : null}</span> : i === r.current && r.status === 'CHO_DUYET' ? <span className="st warn">Đang chờ</span> : '—'} />)}</Card>
      {mine && <Actions><Btn kind="d" onClick={() => setM('REJECT')}>Từ chối</Btn><Btn kind="s" onClick={() => setM('RETURN')}>Yêu cầu sửa</Btn><Btn icon="check" onClick={() => setM('APPROVE')}>Duyệt</Btn></Actions>}
      {r.status === 'CHO_DUYET' && r.requesterId === user!.id && !r.steps.some((s: any) => s.approverName) && <Actions><Btn kind="s" block busy={busy} onClick={() => void run(() => post(`/approvals/${id}/withdraw`), 'Đã thu hồi yêu cầu').then((x) => x && nav(-1))}>Thu hồi yêu cầu</Btn></Actions>}
      {m && <Ask title={m === 'APPROVE' ? 'Phê duyệt' : m === 'RETURN' ? 'Yêu cầu chỉnh sửa' : 'Từ chối'} required={m !== 'APPROVE'} danger={m === 'REJECT'} ok={m === 'APPROVE' ? 'Duyệt' : 'Gửi'} busy={busy} onClose={() => setM(null)}
        onOk={(c) => { const lim = parseNum(limit); void decide(m, c, m === 'APPROVE' && lim ? { creditLimit: lim } : {}); }}>
        {m === 'APPROVE' && is('ACC_OFFICE') && ['DEALER_OPEN', 'CREDIT_CHANGE'].includes(r.type) && r.current === 0 && <Field label="Hạn mức duyệt (được sửa số)" hint={`Đề xuất: ${money(r.detail?.request?.proposedLimit ?? r.detail?.change?.newLimit)}`}><div className="inp"><input inputMode="numeric" defaultValue={vnd(r.detail?.request?.proposedLimit ?? r.detail?.change?.newLimit)} onChange={(e) => setLimit(e.target.value)} /><span className="suf">đ</span></div></Field>}
      </Ask>}
    </>;
  }}</Q></div></div>;
}
/** Nội dung chính theo loại yêu cầu – chỉ những gì cần để quyết định; đầy đủ hơn xem trên web. */
function Detail({ type, d }: { type: string; d: any }) {
  if (!d) return null;
  if (type.startsWith('FORMULA')) { const v = d.version, a = d.active, old = new Map((a?.lines ?? []).map((l: any) => [l.code, l.ratio]));
    return <><Card title={`${v?.productId?.code ?? ''} · ${v?.formulaCode} v${v?.version}`}>{(v?.lines ?? []).map((l: any) => { const o = old.get(l.code) as number | undefined; const ch = o !== undefined && o !== l.ratio;
      return <KV key={l.code} k={`${l.order}. ${l.name}`} v={<span className={ch ? 'warnc b' : ''}>{num(l.ratio, 3)}%{ch ? ` (cũ ${num(o, 3)}%)` : o === undefined && a ? ' (mới)' : ''}</span>} />; })}<KV k="Tổng" v={<b>{num((v?.lines ?? []).reduce((s: number, l: any) => s + l.ratio, 0), 3)}%</b>} /></Card>
      {(v?.reason || v?.testResult) && <Card title="Lý do & kết quả thử">{v.reason && <div className="sm">{v.reason}</div>}{v.testResult && <div className="sm b" style={{ marginTop: 6 }}>{v.testResult}</div>}</Card>}</>; }
  if (type === 'ORDER_EXCEPTION') { const o = d.order, c = d.checks?.credit;
    return <Card title={`${o?.code} · ${o?.dealerId?.name ?? ''}`}><KV k="Giá trị đơn" v={<b>{money(o?.total)}</b>} /><KV k="Khối lượng" v={`${ton(o?.totalKg)} tấn`} />{c && <><KV k="Hạn mức" v={money(c.limit)} /><KV k="Sau đơn này" v={<b className="red">{c.projectedPct}% ({short(c.projected)})</b>} />{c.overdue > 0 && <KV k="Nợ quá hạn" v={<span className="red">{money(c.overdue)}</span>} />}</>}</Card>; }
  if (type === 'DEALER_OPEN') { const r = d.request;
    return <><Card title={r?.name}><KV k="Người đại diện" v={`${r?.representative} · ${r?.phone}`} /><KV k="Khu vực" v={r?.region} /><KV k="Hạn mức đề xuất" v={<b>{money(r?.proposedLimit)}</b>} /><KV k="Kỳ hạn" v={`${r?.proposedTermDays} ngày`} />{r?.approvedLimit && <KV k="KT VP duyệt" v={<b className="green">{money(r.approvedLimit)}</b>} />}{d.suggestedLimit && <KV k="Gợi ý theo sản lượng" v={money(d.suggestedLimit)} />}{r?.reason && <div className="sm" style={{ marginTop: 6 }}>{r.reason}</div>}</Card>
      {d.peers?.length > 0 && <Card title="Đại lý cùng khu vực">{d.peers.map((p: any) => <KV key={p.code} k={p.name} v={<span className="sm">HM {short(p.creditLimit)} · dùng {p.usedPct}%{p.overdue ? ' · có quá hạn' : ''}</span>} />)}</Card>}</>; }
  if (type === 'CREDIT_CHANGE') { const c = d.change;
    return <Card title={c?.dealerId?.name}><KV k="Hạn mức hiện tại" v={money(c?.oldLimit)} /><KV k="Đề xuất mới" v={<b>{money(c?.newLimit)}</b>} /><KV k="Đang dùng" v={`${short(d.credit?.used)} · ${d.credit?.usedPct}%`} />{d.credit?.overdue > 0 && <KV k="Quá hạn" v={<span className="red">{money(d.credit.overdue)}</span>} />}<div className="sm" style={{ marginTop: 6 }}>{c?.reason}</div></Card>; }
  if (type === 'PROD_PLAN') return <Card title={`${d.code} · ${d.week}`}>{(d.lines ?? []).map((l: any) => <KV key={l.code} k={l.code} v={`${ton(l.plannedKg)} t · ${num(l.batches, 0)} mẻ`} />)}<KV k="Tổng" v={<b>{ton(d.totalKg)} tấn</b>} /><KV k="Công suất" v={`${num(d.capacityKgPerDay / 1000, 0)} t/ngày`} /></Card>;
  if (type === 'PURCHASE') return <Card title={d.title ?? d.code}>{(d.lines ?? []).map((l: any, i: number) => <KV key={i} k={`${l.itemId?.code ?? ''} ${l.itemId?.name ?? ''}`} v={<span className="sm">{num(l.qty, 0)} {l.itemId?.unit ?? ''} · {short(l.qty * l.price)}</span>} />)}<KV k="Tổng giá trị" v={<b>{money(d.total)}</b>} />{d.impact && <div className="sm warnc" style={{ marginTop: 6 }}>{d.impact}</div>}</Card>;
  if (type === 'STOCK_COUNT') return <Card title={`${d.code} · ${d.warehouse}`}>{(d.lines ?? []).filter((l: any) => l.counted !== l.system).map((l: any, i: number) => <KV key={i} k={`${l.itemId?.code ?? ''}${l.lotNo ? ` · ${l.lotNo}` : ''}`} v={<span className="sm">sổ {num(l.system)} → đếm {num(l.counted)} <b className={l.counted < l.system ? 'red' : 'green'}>({l.counted > l.system ? '+' : ''}{num(l.counted - l.system)})</b>{l.reason ? <><br /><small>{l.reason}</small></> : null}</span>} />)}</Card>;
  if (type === 'BATCH_DOWNGRADE') return <Card title={`Mẻ ${d.lotNo}`}><KV k="Sản phẩm" v={d.productCode} /><KV k="Hạ cấp thành" v={<b>{d.downgradeTo?.code} · {d.downgradeTo?.name}</b>} /><KV k="Ngày" v={date(d.date)} /></Card>;
  return null;
}
