import { notificationText } from './notificationText';

describe('notificationText', () => {
  const legacy = 'Hóa đơn FIXED_COST mới cho căn hộ A0045. Số tiền: 385.000 VNĐ. Hạn thanh toán: 31/12/2026';

  test('replaces raw bill type codes in Vietnamese', () => {
    expect(notificationText(legacy, 'vi')).toBe(
      'Khoản thu mới (phí cố định) cho căn hộ A0045. Số tiền: 385.000 VNĐ. Hạn thanh toán: 31/12/2026'
    );
  });

  test('translates bill notifications to English', () => {
    expect(notificationText(legacy, 'en')).toBe(
      'New fixed cost charge for apartment A0045. Amount: 385.000 VND. Due date: 31/12/2026'
    );
    expect(notificationText('Khoản thu mới (tiền điện) cho căn hộ A0012. Số tiền: 1.000 VNĐ. Hạn thanh toán: 01/01/2027', 'en'))
      .toBe('New electricity charge for apartment A0012. Amount: 1.000 VND. Due date: 01/01/2027');
  });

  test('fixes old reminder, payment and complaint texts', () => {
    expect(notificationText('Thanh toán thành công! Hóa đơn SERVICE_COST cho căn hộ A0012 đã được thanh toán. Số tiền: 500.000 VNĐ.', 'vi'))
      .toBe('Thanh toán thành công! Khoản thu (phí dịch vụ) cho căn hộ A0012 đã được thanh toán. Số tiền: 500.000 VNĐ.');
    expect(notificationText('Hoá đơn mới: Tiền điện tháng 12 - 385000.0 VND', 'vi'))
      .toBe('Khoản thu mới: Tiền điện tháng 12. Số tiền: 385.000 VNĐ.');
    expect(notificationText('Có khiếu nại mới từ Lê Văn A [phòng số [A0012]]: Ồn ào', 'vi'))
      .toBe('Có phản ánh mới từ Lê Văn A (căn hộ A0012): Ồn ào');
    expect(notificationText('Có phản ánh mới từ Lê Văn A (căn hộ A0012): Ồn ào', 'en'))
      .toBe('New complaint from Lê Văn A (apartment A0012): Ồn ào');
    expect(notificationText('Khiếu nại của bạn Đã giải quyết ', 'en')).toBe('Your complaint is now: Resolved');
  });

  test('leaves manual announcements unchanged', () => {
    expect(notificationText('Lịch cắt nước ngày 25/12', 'en')).toBe('Lịch cắt nước ngày 25/12');
  });
  test('translates parking fee notifications', () => {
    expect(notificationText('Phí gửi xe mới cho căn hộ 0601: chỗ A12 (ô tô) từ 21/12/2026 đến 20/03/2027. Số tiền: 3.600.000 VNĐ. Hạn thanh toán: 28/12/2026', 'en'))
      .toBe('New parking fee for apartment 0601: spot A12 (car) from 21/12/2026 to 20/03/2027. Amount: 3.600.000 VND. Due date: 28/12/2026');
  });
});
