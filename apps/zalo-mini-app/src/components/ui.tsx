import { CSSProperties, ReactNode, useEffect, useState } from 'react';
import { useNavigate } from 'zmp-ui';
import type { UseQueryResult } from '@tanstack/react-query';
import { ICONS, IconName } from '../lib/icons';
import type { Tone } from '../lib/status';

export function Icon({ n, size, sw = 1.8, color, style }: { n: IconName | string; size?: number; sw?: number; color?: string; style?: CSSProperties }) {
  return <span className="i" style={{ ...(size ? { width: size, height: size } : {}), color, ...style }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden dangerouslySetInnerHTML={{ __html: ICONS[n as IconName] ?? '' }} /></span>;
}
/** Nhãn trạng thái theo bảng nhãn dùng chung với web (lib/status). */
export function St({ m, v }: { m: Record<string, [string, Tone]>; v?: string }) {
  if (!v) return null;
  const [t, tone] = m[v] ?? [v, 'neu'];
  return <span className={`st ${tone}`}>{t}</span>;
}
export function Btn({ kind, sm, block, busy, icon, children, ...p }: { kind?: 's' | 'g' | 'd'; sm?: boolean; block?: boolean; busy?: boolean; icon?: IconName } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...p} disabled={p.disabled || busy} className={['btn', kind, sm && 'sm', block && 'block', p.className].filter(Boolean).join(' ')}>{busy ? <span className="spin" /> : icon && <Icon n={icon} size={18} />}{children}</button>;
}
/** Thanh tiêu đề trang con (có nút quay lại). */
export function Top({ title, back = true, right }: { title: ReactNode; back?: boolean; right?: ReactNode }) {
  const nav = useNavigate();
  return <div className="top">{back && <button className="back" aria-label="Quay lại" onClick={() => nav(-1)}><Icon n="chevR" style={{ transform: 'rotate(180deg)' }} /></button>}<h1>{title}</h1>{right}</div>;
}
export const Card = ({ title, extra, children, p0, style }: { title?: ReactNode; extra?: ReactNode; children: ReactNode; p0?: boolean; style?: CSSProperties }) =>
  <div className={`card${p0 ? ' p0' : ''}`} style={style}>{(title || extra) && <div className="row sp" style={{ marginBottom: 10, ...(p0 ? { padding: '14px 14px 0' } : {}) }}><h3 style={{ margin: 0 }}>{title}</h3>{extra}</div>}{children}</div>;
export const KV = ({ k, v, cls }: { k: ReactNode; v: ReactNode; cls?: string }) => <div className="kv"><span>{k}</span><span className={cls}>{v}</span></div>;
export const Sec = ({ title, more, onMore }: { title: ReactNode; more?: string; onMore?: () => void }) => <div className="sec"><h2>{title}</h2>{more && <button onClick={onMore}>{more}</button>}</div>;
export function Stat({ label, value, sub, tone, onClick }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'bad' | 'warn'; onClick?: () => void }) {
  return <button className={`stat ${tone ?? ''}`} style={{ border: 0, textAlign: 'left' }} onClick={onClick}><small>{label}</small><b className="num">{value}</b>{sub && <em>{sub}</em>}</button>;
}
/** Một dòng danh sách: icon · tiêu đề + phụ · phần phải. */
export function Li({ icon, tone, title, sub, right, onClick, chevron = !!onClick }: { icon?: IconName; tone?: string; title: ReactNode; sub?: ReactNode; right?: ReactNode; onClick?: () => void; chevron?: boolean }) {
  return <button className="li" onClick={onClick} disabled={!onClick} style={{ cursor: onClick ? 'pointer' : 'default', color: 'inherit' }}>
    {icon && <span className={`ic ${tone ?? ''}`}><Icon n={icon} /></span>}
    <span className="m"><b>{title}</b>{sub && <small>{sub}</small>}</span>
    {right && <span className="r">{right}</span>}{chevron && <Icon n="chevR" size={16} color="var(--ink4)" />}
  </button>;
}
export const Empty = ({ icon = 'box', children }: { icon?: IconName; children: ReactNode }) => <div className="empty"><span className="ic"><Icon n={icon} size={26} /></span><div>{children}</div></div>;
export const Skeleton = ({ rows = 3, h = 64 }: { rows?: number; h?: number }) => <div className="col g8">{Array.from({ length: rows }, (_, i) => <div key={i} className="sk" style={{ height: h }} />)}</div>;
/** Hiển thị kết quả truy vấn với đủ trạng thái: đang tải · lỗi (thử lại) · rỗng · có dữ liệu. */
export function Q<T>({ q, children, empty, emptyIcon, isEmpty, rows, h }: { q: UseQueryResult<T, Error>; children: (d: T) => ReactNode; empty?: ReactNode; emptyIcon?: IconName; isEmpty?: (d: T) => boolean; rows?: number; h?: number }) {
  if (q.isLoading) return <Skeleton rows={rows} h={h} />;
  if (q.isError) return <div className="card"><Empty icon="alert">{q.error.message}<div style={{ marginTop: 10 }}><Btn sm kind="s" icon="refresh" onClick={() => void q.refetch()}>Thử lại</Btn></div></Empty></div>;
  const d = q.data as T;
  const none = isEmpty ? isEmpty(d) : Array.isArray(d) ? d.length === 0 : Array.isArray((d as any)?.items) ? (d as any).items.length === 0 : !d;
  if (none && empty) return <div className="card"><Empty icon={emptyIcon}>{empty}</Empty></div>;
  return <>{children(d)}</>;
}
export function Alert({ tone, icon, children }: { tone?: 'warn' | 'bad' | 'ok'; icon?: IconName; children: ReactNode }) {
  return <div className={`alert ${tone ?? ''}`}><Icon n={icon ?? (tone === 'ok' ? 'checkCircle' : tone ? 'alert' : 'info')} />{children ? <div>{children}</div> : null}</div>;
}
export function Chips<T extends string>({ items, value, onChange }: { items: [T, ReactNode, number?][]; value: T; onChange: (v: T) => void }) {
  return <div className="chips">{items.map(([k, label, n]) => <button key={k} className={`chip${k === value ? ' on' : ''}`} onClick={() => onChange(k)}>{label}{n !== undefined && <span className="n">{n}</span>}</button>)}</div>;
}
/** Bảng dưới (bottom sheet) cho xác nhận, nhập lý do, chọn lựa. */
export function Sheet({ title, onClose, children, footer }: { title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [onClose]);
  return <div className="mask" onClick={onClose}><div className="sheet" onClick={(e) => e.stopPropagation()}><div className="hd"><b>{title}</b><button className="back" style={{ border: 0, background: 'none' }} onClick={onClose} aria-label="Đóng"><Icon n="xCircle" color="var(--ink3)" /></button></div><div className="bd">{children}</div>{footer && <div className="ft">{footer}</div>}</div></div>;
}
/** Hỏi lý do / ý kiến rồi gọi onOk. */
export function Ask({ title, label = 'Ý kiến', required, ok = 'Xác nhận', danger, busy, onClose, onOk, children }: { title: string; label?: string; required?: boolean; ok?: string; danger?: boolean; busy?: boolean; onClose: () => void; onOk: (text: string) => void; children?: ReactNode }) {
  const [t, setT] = useState('');
  return <Sheet title={title} onClose={onClose} footer={<><Btn kind="s" onClick={onClose}>Đóng</Btn><Btn kind={danger ? 'd' : undefined} busy={busy} disabled={required && !t.trim()} onClick={() => onOk(t.trim())}>{ok}</Btn></>}>
    {children}<Field label={label} req={required}><div className="inp"><textarea value={t} onChange={(e) => setT(e.target.value)} placeholder={required ? 'Bắt buộc' : 'Không bắt buộc'} /></div></Field>
  </Sheet>;
}
export const Field = ({ label, req, hint, children }: { label: ReactNode; req?: boolean; hint?: ReactNode; children: ReactNode }) => <div className="fld"><label>{label}{req && <i> *</i>}</label>{children}{hint && <div className="hint">{hint}</div>}</div>;
export const Actions = ({ children }: { children: ReactNode }) => <div className="actions">{children}</div>;
export function Check({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return <button className={`check${on ? ' on' : ''}`} style={{ border: 0, background: 'none', padding: 0, textAlign: 'left' }} onClick={() => onChange(!on)}><span className="bx">{on && <Icon n="check" size={15} sw={3} />}</span><span>{children}</span></button>;
}
export function Qty({ value, onChange, min = 1 }: { value: number; onChange: (n: number) => void; min?: number }) {
  return <div className="qty"><button onClick={() => onChange(Math.max(min, value - 10))}>−</button><input inputMode="numeric" value={value || ''} onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, '')) || 0)} onBlur={() => value < min && onChange(min)} /><button onClick={() => onChange(value + 10)}>+</button></div>;
}
/** Hình bao sản phẩm (sản phẩm chưa có ảnh): màu theo dòng sản phẩm, in mã. */
export function Bag({ code, line, size = 96 }: { code: string; line?: string; size?: number }) {
  const c = /keo/i.test(line ?? '') ? '#19663F' : /chống/i.test(line ?? '') ? '#1F5E8C' : /kỹ thuật/i.test(line ?? '') ? '#6B4E9B' : '#8A5A1C';
  const short = code.replace(/^GH-/, '');
  return <svg width={size} height={size * 1.1} viewBox="0 0 100 110" aria-hidden><path d="M18 10h64l6 92H12z" fill="#fff" stroke="#D6DDE2" /><path d="M18 10h64l2 18H16z" fill="#EEF1F3" /><rect x="22" y="40" width="56" height="34" rx="3" fill={c} /><text x="50" y="52" textAnchor="middle" fontSize="7" fontWeight="700" fill="#fff" fontFamily="BVP,Arial">GREEN HOUSE</text><text x="50" y="67" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff" fontFamily="BVP,Arial">{short}</text><text x="50" y="88" textAnchor="middle" fontSize="6" fill="#7A858F" fontFamily="BVP,Arial">{(line ?? '').toUpperCase()}</text></svg>;
}
