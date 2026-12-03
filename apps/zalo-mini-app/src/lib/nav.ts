import type { IconName } from './icons';

export type Tab = [path: string, icon: IconName, label: string, badge?: 'cart' | 'approvals' | 'payments' | 'noti'];
/** Thanh điều hướng dưới theo vai trò (theo thiết kế M-DL, M-BOD, M-ACC, M-SAL, M-FAC, M-INV). Tối đa 5 mục để không rối. */
export const TABS: Record<string, Tab[]> = {
  DEALER: [['/', 'home', 'Trang chủ'], ['/catalog', 'grid', 'Sản phẩm'], ['/orders', 'orders', 'Đơn hàng'], ['/debts', 'wallet', 'Công nợ'], ['/account', 'user', 'Tài khoản']],
  BOD_OPS: [['/', 'pie', 'Tổng quan'], ['/approvals', 'stamp', 'Phê duyệt', 'approvals'], ['/orders', 'orders', 'Đơn hàng'], ['/factory', 'factory', 'Nhà máy'], ['/account', 'user', 'Tài khoản']],
  ACC_OFFICE: [['/', 'pie', 'Tổng quan'], ['/payments', 'receipt', 'Thanh toán', 'payments'], ['/debts', 'wallet', 'Công nợ'], ['/orders', 'orders', 'Duyệt đơn'], ['/account', 'user', 'Tài khoản']],
  SALES: [['/', 'target', 'KPI'], ['/dealers', 'store', 'Đại lý'], ['/leads', 'userPlus', 'Khách hàng'], ['/orders', 'orders', 'Đơn hàng'], ['/account', 'user', 'Tài khoản']],
  FACTORY: [['/', 'factory', 'Nhà máy'], ['/production', 'clipboard', 'Lệnh SX'], ['/stock', 'warehouse', 'Vật tư'], ['/orders', 'orders', 'Đơn hàng'], ['/account', 'user', 'Tài khoản']],
  ACC_WH: [['/', 'warehouse', 'Kho'], ['/orders', 'truck', 'Xuất giao'], ['/production', 'clipboard', 'Lệnh SX'], ['/stock', 'box', 'Tồn kho'], ['/account', 'user', 'Tài khoản']],
  LAB: [['/', 'shield', 'KCS'], ['/production', 'clipboard', 'Lệnh SX'], ['/approvals', 'stamp', 'Yêu cầu', 'approvals'], ['/account', 'user', 'Tài khoản']],
  ADMIN: [['/', 'settings', 'Hệ thống'], ['/approvals', 'stamp', 'Phê duyệt'], ['/account', 'user', 'Tài khoản']],
};
TABS.BOD_SALES = TABS.BOD_OPS;
export const tabsOf = (roles: string[]) => TABS[roles[0]] ?? TABS.ADMIN;
