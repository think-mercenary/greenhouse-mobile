import { useState } from 'react';
import { useNavigate } from 'zmp-ui';
import { useGet } from '../../api/hooks';
import { useSession } from '../../api/session';
import { Btn, Card, Field, KV, Li, Sheet, St } from '../../components/ui';
import { toast } from '../../components/toast';
import { initials, money } from '../../lib/format';
import { DEALER } from '../../lib/status';

/** m11 – tài khoản: hồ sơ, đổi mật khẩu, thông báo, đăng xuất. */
export default function Account() {
  const { user, logout, is } = useSession(), nav = useNavigate(), [pw, setPw] = useState(false), [bye, setBye] = useState(false);
  const me = useGet(is('DEALER') ? '/dealers/me' : null), noti = useGet<{ unread: number }>('/notifications/unread');
  const d = me.data;
  return <>
    <div className="hero" style={{ paddingBottom: 46 }}><div className="row sp"><b style={{ fontSize: 18 }}>Tài khoản</b></div></div>
    <div className="wrap" style={{ marginTop: -38 }}>
      <Card><div className="row g12"><div style={{ width: 52, height: 52, borderRadius: 16, background: 'var(--g100)', color: 'var(--g800)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 18 }}>{initials(d?.name ?? user!.name)}</div>
        <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 16 }}>{d?.name ?? user!.name}</b><div className="muted sm">{d ? `Mã đại lý: ${d.code}` : user!.roleNames.join(' · ')}</div>{d && <div style={{ marginTop: 4 }}><St m={DEALER} v={d.status} /></div>}</div></div>
        {d && <div style={{ marginTop: 10 }}><KV k="Người đại diện" v={d.representative} /><KV k="Điện thoại" v={d.phone} /><KV k="Địa chỉ" v={d.address} /><KV k="Khu vực" v={d.region} /><KV k="Hạn mức" v={money(d.creditLimit)} /><KV k="Kỳ hạn thanh toán" v={`${d.paymentTermDays} ngày`} /></div>}
        {!d && <div style={{ marginTop: 10 }}><KV k="Tên đăng nhập" v={user!.username} /></div>}
      </Card>
      <div className="list">
        <Li icon="bell" title="Thông báo" right={noti.data?.unread ? <span className="st bad">{noti.data.unread} mới</span> : undefined} onClick={() => nav('/notifications')} />
        {is('DEALER') && <Li icon="receipt" title="Lịch sử thanh toán" onClick={() => nav('/payments')} />}
        {is('DEALER') && <Li icon="pin" title="Địa chỉ giao hàng" sub={`${d?.addresses?.length ?? 0} địa chỉ`} onClick={() => toast('Thêm / sửa địa chỉ giao hàng: liên hệ NVKD phụ trách')} />}
        <Li icon="lock" title="Đổi mật khẩu" onClick={() => setPw(true)} />
      </div>
      <div className="list"><Li icon="logout" tone="bad" title={<span className="red">Đăng xuất</span>} onClick={() => setBye(true)} chevron={false} /></div>
      <div className="muted sm" style={{ textAlign: 'center' }}>GreenHouse ERP · Zalo Mini App 1.0</div>
    </div>
    {pw && <PasswordSheet onClose={() => setPw(false)} />}
    {bye && <Sheet title="Đăng xuất?" onClose={() => setBye(false)} footer={<><Btn kind="s" onClick={() => setBye(false)}>Ở lại</Btn><Btn kind="d" onClick={() => void logout()}>Đăng xuất</Btn></>}><div className="muted">Lần sau mở app cần đăng nhập lại.</div></Sheet>}
  </>;
}
export function PasswordSheet({ onClose, forced }: { onClose: () => void; forced?: boolean }) {
  const { changePassword } = useSession(), [a, setA] = useState(''), [b, setB] = useState(''), [c, setC] = useState(''), [busy, setBusy] = useState(false);
  const ok = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(b) && b === c && !!a;
  const go = async () => { setBusy(true); try { await changePassword(a, b); toast('Đã đổi mật khẩu'); onClose(); } catch (e) { toast((e as Error).message, true); } finally { setBusy(false); } };
  return <Sheet title={forced ? 'Đổi mật khẩu lần đầu' : 'Đổi mật khẩu'} onClose={forced ? () => undefined : onClose} footer={<>{!forced && <Btn kind="s" onClick={onClose}>Hủy</Btn>}<Btn busy={busy} disabled={!ok} onClick={() => void go()}>Lưu mật khẩu</Btn></>}>
    {forced && <div className="muted sm">Vì lý do bảo mật, vui lòng đặt mật khẩu mới trước khi sử dụng.</div>}
    <Field label="Mật khẩu hiện tại" req><div className="inp"><input type="password" value={a} onChange={(e) => setA(e.target.value)} /></div></Field>
    <Field label="Mật khẩu mới" req hint="Tối thiểu 8 ký tự, gồm cả chữ và số"><div className="inp"><input type="password" value={b} onChange={(e) => setB(e.target.value)} /></div></Field>
    <Field label="Nhập lại mật khẩu mới" req hint={c && b !== c ? <span className="red">Chưa khớp</span> : undefined}><div className="inp"><input type="password" value={c} onChange={(e) => setC(e.target.value)} /></div></Field>
  </Sheet>;
}
