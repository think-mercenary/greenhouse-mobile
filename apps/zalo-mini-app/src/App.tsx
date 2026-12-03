import { ComponentType, ReactNode, useEffect, useState } from 'react';
import { AnimationRoutes, Route, useLocation } from 'zmp-ui';
import { useSession } from './api/session';
import Shell from './components/Shell';
import { Skeleton } from './components/ui';
import Account, { PasswordSheet } from './pages/common/Account';
import Debts, { DealerDebtPage } from './pages/common/Debts';
import Login from './pages/common/Login';
import Notifications from './pages/common/Notifications';
import OrderDetail from './pages/common/OrderDetail';
import Orders from './pages/common/Orders';
import Payments, { Pay, PaymentDetail } from './pages/common/Payments';
import Cart from './pages/dealer/Cart';
import Catalog from './pages/dealer/Catalog';
import Checkout from './pages/dealer/Checkout';
import DealerHome from './pages/dealer/Home';
import OrderSent from './pages/dealer/OrderSent';
import Product from './pages/dealer/Product';
import Approvals, { ApprovalDetail } from './pages/staff/Approvals';
import Dealers, { DealerView } from './pages/staff/Dealers';
import StaffHome, { FactoryHome } from './pages/staff/Home';
import Leads from './pages/staff/Leads';
import Production, { Batch, ProductionDetail } from './pages/staff/Production';
import Stock from './pages/staff/Stock';

/** [đường dẫn, trang, có thanh điều hướng dưới, quyền cần (một trong)] */
type R = [string, ComponentType, boolean, string[]?];
const DEALER: R[] = [['/', DealerHome, true], ['/catalog', Catalog, true], ['/product/:id', Product, false], ['/cart', Cart, false], ['/checkout', Checkout, false], ['/order-sent/:id', OrderSent, false], ['/debts', Debts, true], ['/pay', Pay, false]];
const STAFF: R[] = [['/', StaffHome, true], ['/approvals', Approvals, true, ['approval.read']], ['/approvals/:id', ApprovalDetail, false, ['approval.read']], ['/debts', Debts, true, ['debt.read']], ['/debts/:id', DealerDebtPage, false, ['debt.read']], ['/pay', Pay, false, ['payment.submit']],
  ['/dealers', Dealers, true, ['dealer.read']], ['/dealers/:id', DealerView, false, ['dealer.read']], ['/leads', Leads, true, ['lead.read']], ['/checkout', Checkout, false, ['order.create']], ['/order-sent/:id', OrderSent, false, ['order.create']],
  ['/factory', FactoryHome, true, ['mfg.read']], ['/production', Production, true, ['mfg.read']], ['/production/:id', ProductionDetail, false, ['mfg.read']], ['/production/:id/batch/:seq', Batch, false, ['mfg.read']], ['/stock', Stock, true, ['stock.read']]];
const COMMON: R[] = [['/orders', Orders, true, ['order.read']], ['/orders/:id', OrderDetail, false, ['order.read']], ['/payments', Payments, true, ['debt.read']], ['/payments/:id', PaymentDetail, false, ['debt.read']], ['/notifications', Notifications, false], ['/account', Account, true]];

export default function App() {
  const { user, ready, is, can } = useSession(), loc = useLocation();
  if (!ready) return <div style={{ padding: 24 }}><Skeleton rows={4} h={70} /></div>;
  if (!user) return <Login />;
  if (user.mustChangePassword) return <><Login /><PasswordSheet forced onClose={() => undefined} /></>;
  const routes = [...(is('DEALER') ? DEALER : STAFF), ...COMMON].filter(([, , , p]) => !p || can(...p));
  return <AnimationRoutes>
    {routes.map(([path, C, nav]) => <Route key={path} path={path} element={<Frame nav={nav} k={loc.pathname}><C /></Frame>} />)}
    <Route path="*" element={<Frame nav k="404"><div className="wrap"><div className="card">Không tìm thấy màn hình.</div></div></Frame>} />
  </AnimationRoutes>;
}
/** Mỗi trang cuộn riêng; trang chính có thanh điều hướng dưới. */
function Frame({ nav, children, k }: { nav: boolean; children: ReactNode; k: string }) {
  const [, force] = useState(0);
  useEffect(() => { window.scrollTo(0, 0); force((x) => x + 1); }, [k]);
  return <div className="zaui-page" style={{ minHeight: '100vh' }}>{nav ? <Shell>{children}</Shell> : children}</div>;
}
