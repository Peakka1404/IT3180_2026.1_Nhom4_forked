// Định dạng hiển thị cho người dùng Việt Nam: ngày dd/MM/yyyy, giờ 24h, tiền 1.200.000.

const pad = (n) => String(n).padStart(2, '0');

const toDate = (value) => {
  if (value === null || value === undefined || value === '') return null;
  // Chuỗi "yyyy-MM-dd" (không có giờ) đọc theo giờ địa phương để không lệch ngày
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

/** 2026-12-31 -> 31/12/2026 */
export const formatDate = (value) => {
  const d = toDate(value);
  if (!d) return value ?? '';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

/** 2026-12-21T13:28:49 -> 21/12/2026 13:28 */
export const formatDateTime = (value) => {
  const d = toDate(value);
  if (!d) return value ?? '';
  return `${formatDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** 1200000 -> 1.200.000 */
export const formatMoney = (value) => {
  const n = Number(value);
  if (value === null || value === undefined || value === '' || Number.isNaN(n)) return value ?? '';
  return Math.round(n).toLocaleString('vi-VN');
};
