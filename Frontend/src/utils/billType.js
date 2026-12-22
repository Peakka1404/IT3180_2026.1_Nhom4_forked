// Tên hiển thị của loại khoản thu (khớp enum BillType ở backend)
const BILL_TYPE_LABELS = {
  FIXED_COST: ['Phí cố định', 'Fixed cost'],
  SERVICE_COST: ['Phí dịch vụ', 'Service cost'],
  CONTRIBUTION: ['Khoản đóng góp', 'Contribution'],
  ELECTRICITY: ['Tiền điện', 'Electricity'],
  WATER: ['Tiền nước', 'Water'],
  OTHER: ['Khoản thu khác', 'Other'],
};

/** Đổi mã loại khoản thu (VD: FIXED_COST) thành tên theo ngôn ngữ đang chọn. */
export const billTypeLabel = (value, tr) => {
  if (!value) return value;
  const labels = BILL_TYPE_LABELS[value];
  if (labels) return tr(labels[0], labels[1]);
  return String(value)
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

// Tên hiển thị của loại căn hộ (khớp enum ApartmentType ở backend)
const APARTMENT_TYPE_LABELS = {
  STANDARD: ['Căn hộ tiêu chuẩn', 'Standard'],
  KIOT: ['Ki-ốt', 'Kiosk'],
  PENHOUSE: ['Penthouse', 'Penthouse'],
};

export const apartmentTypeLabel = (value, tr) => {
  if (!value) return value;
  const labels = APARTMENT_TYPE_LABELS[value];
  return labels ? tr(labels[0], labels[1]) : value;
};
