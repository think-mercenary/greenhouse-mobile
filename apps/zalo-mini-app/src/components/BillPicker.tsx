import { useEffect, useState } from 'react';
import { fileUrl, upload } from '../api/client';
import { pickImages } from '../lib/media';
import { toast } from './toast';
import { Icon } from './ui';

/** Chọn tối đa `max` ảnh, tải lên ngay và trả về danh sách id tệp. */
export default function BillPicker({ value, onChange, max = 3 }: { value: string[]; onChange: (ids: string[]) => void; max?: number }) {
  const [thumbs, setThumbs] = useState<Record<string, string>>({}), [busy, setBusy] = useState(false);
  useEffect(() => () => Object.values(thumbs).forEach((u) => URL.revokeObjectURL(u)), []); // eslint-disable-line
  const add = async () => {
    try {
      const files = await pickImages(max - value.length);
      if (!files.length) return;
      setBusy(true);
      const ids: string[] = [], t: Record<string, string> = {};
      for (const f of files) { const r = await upload(f, `bill-${Date.now()}.jpg`); ids.push(r._id); t[r._id] = URL.createObjectURL(f); }
      setThumbs({ ...thumbs, ...t }); onChange([...value, ...ids]);
    } catch (e) { toast((e as Error).message || 'Không chọn được ảnh', true); } finally { setBusy(false); }
  };
  return <div className="row g8 wrapf">
    {value.map((id) => <div key={id} style={{ width: 86, height: 86, borderRadius: 12, overflow: 'hidden', position: 'relative', background: 'var(--line2)' }}>{thumbs[id] && <img src={thumbs[id]} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Ảnh bill" />}<button onClick={() => onChange(value.filter((x) => x !== id))} aria-label="Bỏ ảnh" style={{ position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, border: 0, background: 'rgba(0,0,0,.55)', color: '#fff', fontSize: 14, lineHeight: '22px' }}>×</button></div>)}
    {value.length < max && <button onClick={() => void add()} disabled={busy} style={{ width: 86, height: 86, borderRadius: 12, border: '1.5px dashed var(--ink4)', background: '#fff', color: 'var(--ink3)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 12 }}>{busy ? <span className="spin" /> : <><Icon n="camera" />Thêm ảnh</>}</button>}
  </div>;
}
/** Ảnh lưu trên máy chủ (cần token) → tải về để hiển thị. */
export function RemoteImg({ id, onOpen }: { id: string; onOpen?: (url: string) => void }) {
  const [u, setU] = useState('');
  useEffect(() => { let live = true; let url = ''; void fileUrl(id).then((x) => { url = x; if (live) setU(x); }).catch(() => undefined); return () => { live = false; if (url) URL.revokeObjectURL(url); }; }, [id]);
  return <button onClick={() => u && onOpen?.(u)} style={{ width: 96, height: 120, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--line)', background: 'var(--line2)', padding: 0 }}>{u ? <img src={u} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Ảnh bill" /> : <span className="spin" style={{ color: 'var(--ink4)' }} />}</button>;
}
