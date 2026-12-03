import { FormEvent, useState } from 'react';
import { useSession } from '../../api/session';
import { Alert, Field, Icon } from '../../components/ui';

const SUPPORT = import.meta.env.VITE_SUPPORT_PHONE as string | undefined;
/** m01 – đăng nhập bằng tài khoản GreenHouse cấp (dùng chung với web). */
export default function Login() {
  const { login } = useSession(), [u, setU] = useState(''), [p, setP] = useState(''), [show, setShow] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const go = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setErr(''); try { await login(u, p); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); } };
  return <div style={{ minHeight: '100%', background: '#fff' }}>
    <div className="hero" style={{ padding: '36px 22px 40px', borderRadius: '0 0 28px 28px' }}>
      <div className="row g12"><div style={{ width: 48, height: 48, borderRadius: 14, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><img src="/logo.svg" width={34} height={34} alt="" /></div><div><b style={{ fontSize: 20, letterSpacing: 0.5 }}>GREEN HOUSE</b><div style={{ fontSize: 12.5, opacity: 0.85 }}>Vật liệu đúng. Giải pháp phù hợp</div></div></div>
      <div style={{ font: '700 24px/1.3 BVP', marginTop: 30 }}>Đặt hàng nhanh,<br />theo dõi minh bạch.</div>
      <div style={{ opacity: 0.85, marginTop: 6, fontSize: 13.5 }}>Đơn hàng · công nợ · phê duyệt · sản xuất ngay trong Zalo</div>
    </div>
    <form onSubmit={go} className="wrap" style={{ padding: 22, gap: 16 }}>
      <div><div style={{ font: '700 20px BVP' }}>Đăng nhập</div><div className="muted sm">Dùng tài khoản do GreenHouse cấp (giống bản web)</div></div>
      <Field label="Tên đăng nhập"><div className="inp"><Icon n="user" color="var(--ink3)" /><input autoComplete="username" autoCapitalize="none" value={u} onChange={(e) => setU(e.target.value)} placeholder="Ví dụ: dl001" /></div></Field>
      <Field label="Mật khẩu"><div className="inp"><Icon n="lock" color="var(--ink3)" /><input type={show ? 'text' : 'password'} autoComplete="current-password" value={p} onChange={(e) => setP(e.target.value)} /><button type="button" onClick={() => setShow(!show)} style={{ border: 0, background: 'none', display: 'flex' }} aria-label="Hiện mật khẩu"><Icon n={show ? 'eyeOff' : 'eye'} color="var(--ink3)" /></button></div></Field>
      {err && <Alert tone="bad">{err}</Alert>}
      <button className="btn block" type="submit" disabled={!u || !p || busy}>{busy ? <span className="spin" /> : <>Đăng nhập <Icon n="arrowUp" size={18} style={{ transform: 'rotate(90deg)' }} /></>}</button>
      <div className="muted sm" style={{ textAlign: 'center' }}>Quên mật khẩu? Liên hệ nhân viên kinh doanh phụ trách{SUPPORT ? <> hoặc gọi <b>{SUPPORT}</b></> : ''}.</div>
    </form>
  </div>;
}
