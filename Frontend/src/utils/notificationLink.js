// Đổi đường dẫn backend gắn trong thông báo (linkAPI) thành trang giao diện tương ứng,
// kèm tham số để trang tự mở đúng khoản cần xử lý.

export const notificationTarget = (linkAPI, role) => {
  if (!linkAPI) return null;
  const isAdmin = role === 'ROLE_ADMIN';
  const link = String(linkAPI).trim();
  let m;

  // Khoản thu: mở thẳng cửa sổ thanh toán của khoản đó
  if ((m = link.match(/^\/bills\/(\d+)(?:\/payment)?\/?$/))) {
    return isAdmin ? `/admin/bill?billId=${m[1]}` : `/user/payment?billId=${m[1]}`;
  }
  // Hóa đơn tổng hợp: mở mã QR (chưa trả) hoặc chi tiết (đã trả)
  if ((m = link.match(/^\/invoices\/(\d+)\/?$/))) {
    return isAdmin ? '/admin/invoices' : `/user/invoice?invoiceId=${m[1]}`;
  }
  // Đóng góp
  if (/^\/contributions\/user\/\d+/.test(link) || /^\/users\/\d+\/contribute/.test(link)) {
    return isAdmin ? '/admin/contributions' : '/user/contribution';
  }
  // Phản ánh / khiếu nại
  if (link.startsWith('/admin/complaints')) return '/admin/complaint';
  if (link.startsWith('/users/my-complaints')) return '/user/complaint';
  // Thanh toán xong, thuê chỗ đỗ cũ
  if (link.startsWith('/user/apartment-detail')) return isAdmin ? '/admin/bill' : '/user/payment';
  // Đường dẫn đã là trang giao diện (VD /admin/resident)
  if (/^\/(admin|user)\//.test(link)) return link;
  return null;
};

export default notificationTarget;
