// Hiển thị nội dung thông báo theo ngôn ngữ đang chọn.
// Backend lưu thông báo bằng tiếng Việt; hàm này:
//  - viết lại các thông báo cũ còn ghi mã kỹ thuật (VD "Hóa đơn FIXED_COST mới ...")
//    hoặc ghi loại phí trong ngoặc (VD "Khoản thu mới (phí cố định) ...") theo mẫu hiện tại
//  - dịch các mẫu thông báo tự động sang tiếng Anh khi giao diện ở chế độ English.

const BILL_TYPES = {
  FIXED_COST: ['phí cố định', 'fixed cost'],
  SERVICE_COST: ['phí dịch vụ', 'service fee'],
  CONTRIBUTION: ['đóng góp', 'contribution'],
  ELECTRICITY: ['tiền điện', 'electricity'],
  WATER: ['tiền nước', 'water'],
  OTHER: ['khác', 'other'],
};

// Nhãn trong thông báo cũ -> mã loại; "khoản thu" là khoản không có loại
const OLD_LABELS = { 'khoản đóng góp': 'CONTRIBUTION', 'khoản thu khác': 'OTHER' };

const TYPE = Object.values(BILL_TYPES).map(([vi]) => vi).join('|');

const typeFromVi = (label) => {
  const key = label.trim().toLowerCase();
  return BILL_TYPES[OLD_LABELS[key]] || Object.values(BILL_TYPES).find(([vi]) => vi === key);
};

// "FIXED_COST" hoặc "phí cố định" -> nhãn theo ngôn ngữ
const billType = (raw, en) => {
  const byCode = BILL_TYPES[raw];
  const pair = byCode || typeFromVi(raw);
  if (!pair) return raw;
  return en ? pair[1] : pair[0];
};

const hasType = (raw) => Boolean(raw) && raw.trim().toLowerCase() !== 'khoản thu';

// "Khoản thu phí cố định" / "fixed cost charge"
const billName = (raw) => (hasType(raw) ? `Khoản thu ${billType(raw, false)}` : 'Khoản thu');
const billNameEn = (raw) => (hasType(raw) ? `${billType(raw, true)} charge` : 'charge');

const lowerFirst = (text) => text.charAt(0).toLowerCase() + text.slice(1);

const COMPLAINT_STATUS_EN = {
  'Đang chờ xử lý': 'Pending',
  'Đang xử lý': 'In progress',
  'Đã giải quyết': 'Resolved',
  'Đã từ chối': 'Rejected',
};

// Mô tả khoản thu do hệ thống tự sinh
const describe = (text, en) => {
  if (!en) return text;
  return text
    .replace(/^Phí thuê căn hộ\s*/i, 'Apartment rent ')
    .replace(/^Phí dịch vụ căn hộ\s*/i, 'Apartment service fee ')
    .replace(/^Phí quản lý căn hộ\s*/i, 'Apartment management fee ')
    .replace(/^Phí gửi xe ô tô chỗ\s*/i, 'Car parking fee, spot ')
    .replace(/^Phí gửi xe xe máy chỗ\s*/i, 'Motorbike parking fee, spot ')
    .replace(/^Tiền điện\s*/i, 'Electricity ')
    .replace(/^Tiền nước\s*/i, 'Water ')
    .replace(/tháng/gi, 'month');
};

const RULES = [
  {
    re: /^Phí gửi xe mới cho căn hộ (\S+): chỗ (\S+) \((ô tô|xe máy)\) từ (\S+) đến (\S+)\. Số tiền: (.+?) VNĐ\. Hạn thanh toán: (.+)$/,
    en: (m) => `New parking fee for apartment ${m[1]}: spot ${m[2]} (${m[3] === 'ô tô' ? 'car' : 'motorbike'}) from ${m[4]} to ${m[5]}. Amount: ${m[6]} VND. Due date: ${m[7]}`,
  },
  {
    re: /^Tài khoản mới chờ duyệt: (.+) \((.+?)\), căn hộ (.+)\. Vào Quản lý tài khoản để kích hoạt\.$/,
    en: (m) => `New account awaiting approval: ${m[1]} (${m[2]}), apartment ${m[3] === 'chưa chọn căn hộ' ? 'not selected' : m[3]}. Open Account management to activate it.`,
  },
  // Khoản thu mới theo loại (mẫu hiện tại, mẫu cũ có ngoặc và mẫu cũ còn mã kỹ thuật)
  {
    re: new RegExp(`^(?:Khoản thu(?: (${TYPE}))? mới|Khoản thu mới \\((.+?)\\)|(?:Hóa|Hoá) đơn ([A-Z_]+) mới) cho căn hộ (\\S+)\\. Số tiền: (.+?) VNĐ\\. Hạn thanh toán: (.+)$`),
    vi: (m) => `${billName(m[1] || m[2] || m[3])} mới cho căn hộ ${m[4]}. Số tiền: ${m[5]} VNĐ. Hạn thanh toán: ${m[6]}`,
    en: (m) => `New ${billNameEn(m[1] || m[2] || m[3])} for apartment ${m[4]}. Amount: ${m[5]} VND. Due date: ${m[6]}`,
  },
  // Khoản thu điện/nước tạo hàng loạt
  {
    re: /^(?:Khoản thu (?:mới: )?(.+?)\. Số tiền: ([\d.,]+) VNĐ\.|(?:Hóa|Hoá) đơn mới: (.+) - (.+?) VND)$/,
    vi: (m) => `Khoản thu ${lowerFirst(m[1] || m[3])}. Số tiền: ${m[2] || Number(m[4]).toLocaleString('vi-VN')} VNĐ.`,
    en: (m) => `New charge: ${describe(m[1] || m[3], true)}. Amount: ${m[2] || Number(m[4]).toLocaleString('vi-VN')} VND.`,
  },
  // Nhắc hạn thanh toán khoản thu / hóa đơn tổng hợp
  {
    re: /^NHẮC NHỞ THANH TOÁN: (?:Khoản thu(?: \(?(.+?)\)?)?|Hóa đơn tổng hợp (\S+)|Hóa đơn ([A-Z_]+)) cho căn hộ (\S+) sắp đến hạn\. Số tiền: (.+?) VNĐ\. Hạn thanh toán: (.+?)\. Vui lòng thanh toán đúng hạn!$/,
    vi: (m) => m[2]
      ? `NHẮC NHỞ THANH TOÁN: Hóa đơn tổng hợp ${m[2]} cho căn hộ ${m[4]} sắp đến hạn. Số tiền: ${m[5]} VNĐ. Hạn thanh toán: ${m[6]}. Vui lòng thanh toán đúng hạn!`
      : `NHẮC NHỞ THANH TOÁN: ${billName(m[1] || m[3])} cho căn hộ ${m[4]} sắp đến hạn. Số tiền: ${m[5]} VNĐ. Hạn thanh toán: ${m[6]}. Vui lòng thanh toán đúng hạn!`,
    en: (m) => `PAYMENT REMINDER: ${m[2] ? `invoice ${m[2]}` : billNameEn(m[1] || m[3])} for apartment ${m[4]} is almost due. Amount: ${m[5]} VND. Due date: ${m[6]}. Please pay on time!`,
  },
  // Thanh toán thành công
  {
    re: /^Thanh toán thành công! (?:Khoản thu(?: \(?(.+?)\)?)?|Hóa đơn tổng hợp (\S+)|Hóa đơn ([A-Z_]+)) cho căn hộ (\S+) đã được thanh toán\. Số tiền: (.+?) VNĐ\.$/,
    vi: (m) => m[2]
      ? `Thanh toán thành công! Hóa đơn tổng hợp ${m[2]} cho căn hộ ${m[4]} đã được thanh toán. Số tiền: ${m[5]} VNĐ.`
      : `Thanh toán thành công! ${billName(m[1] || m[3])} cho căn hộ ${m[4]} đã được thanh toán. Số tiền: ${m[5]} VNĐ.`,
    en: (m) => `Payment successful! ${m[2] ? `Invoice ${m[2]}` : `The ${billNameEn(m[1] || m[3])}`} for apartment ${m[4]} has been paid. Amount: ${m[5]} VND.`,
  },
  // Chuyển khoản thiếu hoặc thừa
  {
    re: /^CHƯA THANH TOÁN ĐỦ: (?:Khoản thu(?: \(?(.+?)\)?)?|Hóa đơn tổng hợp (\S+)) căn hộ (\S+) nhận được (.+?) VNĐ, số phải nộp là (.+?) VNĐ(?:, | \()(thiếu|thừa) (.+?) VNĐ\)?\. Mã giao dịch (.+)\. Vui lòng liên hệ Ban quản lý để được hoàn tiền hoặc nộp bù\.$/,
    vi: (m) => `CHƯA THANH TOÁN ĐỦ: ${m[2] ? `Hóa đơn tổng hợp ${m[2]}` : billName(m[1])} căn hộ ${m[3]} nhận được ${m[4]} VNĐ, số phải nộp là ${m[5]} VNĐ, ${m[6]} ${m[7]} VNĐ. Mã giao dịch ${m[8]}. Vui lòng liên hệ Ban quản lý để được hoàn tiền hoặc nộp bù.`,
    en: (m) => `INCORRECT PAYMENT: ${m[2] ? `invoice ${m[2]}` : billNameEn(m[1])} for apartment ${m[3]} received ${m[4]} VND, amount due ${m[5]} VND, ${m[6] === 'thiếu' ? 'short by' : 'over by'} ${m[7]} VND. Transaction ${m[8] === 'không rõ' ? 'unknown' : m[8]}. Please contact the management board for a refund or to pay the difference.`,
  },
  {
    re: /^Hóa đơn tổng hợp mới cho căn hộ (\S+)\. Số tiền: (.+?) VNĐ\. Vui lòng thanh toán\.$/,
    en: (m) => `New invoice for apartment ${m[1]}. Amount: ${m[2]} VND. Please make the payment.`,
  },
  {
    re: /^Khoản đóng góp mới: (.+) với số tiền (.+?) VNĐ đã được tạo cho căn hộ của bạn\.$/,
    en: (m) => `New contribution: ${m[1]}, amount ${m[2]} VND, has been created for your apartment.`,
  },
  {
    re: /^Khoản đóng góp mới: (.+) đã được tạo\. Vui lòng xem chi tiết trong mục Đóng góp\.$/,
    en: (m) => `New contribution campaign: ${m[1]}. See the Contributions page for details.`,
  },
  {
    re: /^Bạn đã thuê thành công bãi đậu xe (\S+) cho xe (.+?), ngày kết thúc: (.+)$/,
    en: (m) => `You have rented parking spot ${m[1]} for a ${m[2] === 'Ô tô' ? 'car' : m[2] === 'Xe máy' ? 'motorbike' : m[2]}, ending on ${m[3]}`,
  },
  {
    re: /^Có (?:khiếu nại|phản ánh) mới từ (.+?) (?:\(căn hộ (.+?)\)|\[phòng số \[?(.*?)\]?\]): (.+)$/,
    vi: (m) => `Có phản ánh mới từ ${m[1]} (căn hộ ${m[2] || m[3] || 'chưa gắn căn hộ'}): ${m[4]}`,
    en: (m) => `New complaint from ${m[1]} (apartment ${(m[2] || m[3] || 'none').replace('chưa gắn căn hộ', 'none')}): ${m[4]}`,
  },
  {
    re: /^(?:Khiếu nại|Phản ánh) (?:"(.+)" )?của bạn (?:đã chuyển sang trạng thái: )?(.+?)\s*$/,
    vi: (m) => m[1]
      ? `Phản ánh "${m[1]}" của bạn đã chuyển sang trạng thái: ${m[2]}`
      : `Phản ánh của bạn đã chuyển sang trạng thái: ${m[2]}`,
    en: (m) => `Your complaint${m[1] ? ` "${m[1]}"` : ''} is now: ${COMPLAINT_STATUS_EN[m[2]] || m[2]}`,
  },
];

export const notificationText = (message, language) => {
  if (!message) return message;
  const text = String(message).trim();
  const en = language === 'en';
  for (const rule of RULES) {
    const m = text.match(rule.re);
    if (m) {
      if (en) return rule.en(m);
      return rule.vi ? rule.vi(m) : text;
    }
  }
  return text;
};

export default notificationText;
