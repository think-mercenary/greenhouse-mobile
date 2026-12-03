import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import isoWeek from 'dayjs/plugin/isoWeek';
import relativeTime from 'dayjs/plugin/relativeTime';
dayjs.extend(isoWeek); dayjs.extend(relativeTime); dayjs.locale('vi');
export { dayjs };
const nf = (d: number, min = 0) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: d, minimumFractionDigits: min });
export const num = (n?: number | null, d = 3) => (n === null || n === undefined || Number.isNaN(n) ? '—' : nf(d).format(n));
export const vnd = (n?: number | null) => num(n, 0);
export const money = (n?: number | null) => (n === null || n === undefined ? '—' : `${nf(0).format(n)} đ`);
/** Rút gọn: 352,6 tr · 1,35 tỷ */
export const short = (n = 0) => { const a = Math.abs(n); return a >= 1e9 ? `${nf(2).format(n / 1e9)} tỷ` : a >= 1e6 ? `${nf(1).format(n / 1e6)} tr` : nf(0).format(n); };
export const ton = (kg?: number | null, d = 1) => (kg === null || kg === undefined ? '—' : nf(d, d).format(kg / 1000));
export const date = (d?: string | Date | null) => (d ? dayjs(d).format('DD/MM/YYYY') : '—');
export const dm = (d?: string | Date | null) => (d ? dayjs(d).format('DD/MM') : '—');
export const dt = (d?: string | Date | null) => (d ? dayjs(d).format('HH:mm · DD/MM') : '—');
export const ago = (d?: string | Date | null) => (d ? dayjs(d).fromNow() : '—');
export const iso = (d: dayjs.ConfigType = undefined) => dayjs(d).format('YYYY-MM-DD');
export const initials = (n = '') => n.split(' ').filter(Boolean).slice(-2).map((x) => x[0]).join('').toUpperCase();
/** Nhập số tiền có dấu chấm ngăn cách. */
export const parseNum = (s: string) => Number(s.replace(/[^\d]/g, '')) || 0;
