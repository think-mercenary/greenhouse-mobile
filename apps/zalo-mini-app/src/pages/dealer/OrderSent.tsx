import { useNavigate, useParams } from 'zmp-ui';
import { useGet } from '../../api/hooks';
import { Btn, Card, Icon, KV, St } from '../../components/ui';
import { dt, money } from '../../lib/format';
import { ORDER } from '../../lib/status';

/** m07 – đơn đã gửi: mã đơn, các bước tiếp theo. */
export default function OrderSent() {
  const { id } = useParams(), o = useGet<any>(`/orders/${id}`).data, nav = useNavigate();
  return <div className="pg nonav" style={{ background: '#fff' }}>
    <div className="wrap" style={{ alignItems: 'center', textAlign: 'center', paddingTop: 48 }}>
      <div style={{ width: 84, height: 84, borderRadius: 42, background: 'var(--g100)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div style={{ width: 60, height: 60, borderRadius: 30, background: 'var(--g700)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon n="check" size={32} sw={3} /></div></div>
      <div style={{ font: '700 21px BVP' }}>Đơn hàng đã được gửi!</div>
      <div className="muted">GreenHouse đã tiếp nhận đơn. Bạn sẽ nhận thông báo mỗi khi trạng thái thay đổi.</div>
    </div>
    {o && <div className="wrap"><Card><KV k="Mã đơn hàng" v={<b>{o.code}</b>} /><KV k="Thời gian gửi" v={dt(o.submittedAt)} /><KV k="Sản phẩm" v={`${o.items.length} sản phẩm`} /><KV k="Tổng giá trị" v={<b>{money(o.total)}</b>} /><KV k="Trạng thái" v={<St m={ORDER} v={o.status} />} /></Card>
      <Card title="Các bước tiếp theo"><div className="tl">{['Hệ thống kiểm tra hạn mức, nợ quá hạn, tồn kho', 'Kế toán văn phòng duyệt đơn (vượt hạn mức: trình Ban Giám đốc)', 'Nhà máy giữ hàng hoặc đưa vào kế hoạch sản xuất', 'Kho xuất hàng · bạn xác nhận đã nhận'].map((t, i) => <div key={i} className={`s ${i === 0 ? 'done' : 'todo'}`}><span className="b">{i === 0 ? <Icon n="check" size={14} sw={3} /> : <span className="sm">{i + 1}</span>}</span><div><b>{t}</b></div></div>)}</div></Card></div>}
    <div className="actions" style={{ flexDirection: 'column' }}><Btn block icon="activity" onClick={() => nav(`/orders/${id}`, { replace: true })}>Theo dõi đơn hàng</Btn><Btn block kind="s" onClick={() => nav('/', { replace: true })}>Về trang chủ</Btn></div>
  </div>;
}
