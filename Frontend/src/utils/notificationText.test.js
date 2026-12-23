import { notificationText } from './notificationText';

describe('notificationText', () => {
  const legacy = 'Hóa đơn FIXED_COST mới cho căn hộ A0045. Số tiền: 385.000 VNĐ. Hạn thanh toán: 31/12/2026';

  test('replaces raw bill type codes in Vietnamese', () => {
    expect(notificationText(legacy, 'vi')).toBe(
      'Khoản thu phí cố định mới cho căn hộ A0045. Số tiền: 385.000 VNĐ. Hạn thanh toán: 31/12/2026'
    );
  });

  test('translates bill notifications to English', () => {
    expect(notificationText(legacy, 'en')).toBe(
      'New fixed cost charge for apartment A0045. Amount: 385.000 VND. Due date: 31/12/2026'
    );
    expect(notificationText('Khoản thu mới (tiền điện) cho căn hộ A0012. Số tiền: 1.000 VNĐ. Hạn thanh toán: 01/01/2027', 'en'))
      .toBe('New electricity charge for apartment A0012. Amount: 1.000 VND. Due date: 01/01/2027');
  });

  test('puts the charge type right after "Khoản thu", without brackets', () => {
    const tail = 'cho căn hộ 1003. Số tiền: 824.000 VNĐ. Hạn thanh toán: 01/01/2027';
    [
      ['phí cố định', 'phí cố định', 'fixed cost'],
      ['phí dịch vụ', 'phí dịch vụ', 'service fee'],
      ['khoản đóng góp', 'đóng góp', 'contribution'],
      ['tiền điện', 'tiền điện', 'electricity'],
      ['tiền nước', 'tiền nước', 'water'],
      ['khoản thu khác', 'khác', 'other'],
    ].forEach(([old, label, english]) => {
      const current = `Khoản thu ${label} mới ${tail}`;
      expect(notificationText(`Khoản thu mới (${old}) ${tail}`, 'vi')).toBe(current);
      expect(notificationText(current, 'vi')).toBe(current);
      expect(notificationText(current, 'en'))
        .toBe(`New ${english} charge for apartment 1003. Amount: 824.000 VND. Due date: 01/01/2027`);
    });
    expect(notificationText(`Khoản thu mới (khoản thu) ${tail}`, 'vi')).toBe(`Khoản thu mới ${tail}`);
  });

  test('rewrites reminder, payment and utility notifications', () => {
    const cases = [
      ['NHẮC NHỞ THANH TOÁN: Khoản thu (phí cố định) cho căn hộ 1003 sắp đến hạn. Số tiền: 1.000 VNĐ. Hạn thanh toán: 01/01/2027. Vui lòng thanh toán đúng hạn!',
        'NHẮC NHỞ THANH TOÁN: Khoản thu phí cố định cho căn hộ 1003 sắp đến hạn. Số tiền: 1.000 VNĐ. Hạn thanh toán: 01/01/2027. Vui lòng thanh toán đúng hạn!',
        'PAYMENT REMINDER: fixed cost charge for apartment 1003 is almost due. Amount: 1.000 VND. Due date: 01/01/2027. Please pay on time!'],
      ['Thanh toán thành công! Khoản thu (phí cố định) cho căn hộ 1003 đã được thanh toán. Số tiền: 1.000 VNĐ.',
        'Thanh toán thành công! Khoản thu phí cố định cho căn hộ 1003 đã được thanh toán. Số tiền: 1.000 VNĐ.',
        'Payment successful! The fixed cost charge for apartment 1003 has been paid. Amount: 1.000 VND.'],
      ['CHƯA THANH TOÁN ĐỦ: Khoản thu (tiền điện) căn hộ 1003 nhận được 900 VNĐ, số phải nộp là 1.000 VNĐ (thiếu 100 VNĐ). Mã giao dịch FT1. Vui lòng liên hệ Ban quản lý để được hoàn tiền hoặc nộp bù.',
        'CHƯA THANH TOÁN ĐỦ: Khoản thu tiền điện căn hộ 1003 nhận được 900 VNĐ, số phải nộp là 1.000 VNĐ, thiếu 100 VNĐ. Mã giao dịch FT1. Vui lòng liên hệ Ban quản lý để được hoàn tiền hoặc nộp bù.',
        'INCORRECT PAYMENT: electricity charge for apartment 1003 received 900 VND, amount due 1.000 VND, short by 100 VND. Transaction FT1. Please contact the management board for a refund or to pay the difference.'],
      ['CHƯA THANH TOÁN ĐỦ: Hóa đơn tổng hợp INV-1 căn hộ 1003 nhận được 1.200 VNĐ, số phải nộp là 1.000 VNĐ (thừa 200 VNĐ). Mã giao dịch không rõ. Vui lòng liên hệ Ban quản lý để được hoàn tiền hoặc nộp bù.',
        'CHƯA THANH TOÁN ĐỦ: Hóa đơn tổng hợp INV-1 căn hộ 1003 nhận được 1.200 VNĐ, số phải nộp là 1.000 VNĐ, thừa 200 VNĐ. Mã giao dịch không rõ. Vui lòng liên hệ Ban quản lý để được hoàn tiền hoặc nộp bù.',
        'INCORRECT PAYMENT: invoice INV-1 for apartment 1003 received 1.200 VND, amount due 1.000 VND, over by 200 VND. Transaction unknown. Please contact the management board for a refund or to pay the difference.'],
      ['Khoản thu mới: Tiền điện tháng 12/2026 căn A0012 (120 kWh). Số tiền: 456.000 VNĐ.',
        'Khoản thu tiền điện tháng 12/2026 căn A0012 (120 kWh). Số tiền: 456.000 VNĐ.',
        null],
    ];
    cases.forEach(([old, vi, en]) => {
      expect(notificationText(old, 'vi')).toBe(vi);
      expect(notificationText(vi, 'vi')).toBe(vi);
      if (en) {
        expect(notificationText(old, 'en')).toBe(en);
        expect(notificationText(vi, 'en')).toBe(en);
      }
    });
  });

  test('keeps the brackets of parking, account and complaint notifications', () => {
    [
      'Phí gửi xe mới cho căn hộ 0601: chỗ A12 (ô tô) từ 21/12/2026 đến 20/03/2027. Số tiền: 1.000 VNĐ. Hạn thanh toán: 28/12/2026',
      'Tài khoản mới chờ duyệt: Lê Văn A (levana), căn hộ A0012. Vào Quản lý tài khoản để kích hoạt.',
      'Có phản ánh mới từ Lê Văn A (căn hộ A0012): Ồn ào',
    ].forEach((text) => expect(notificationText(text, 'vi')).toBe(text));
  });

  test('fixes old reminder, payment and complaint texts', () => {
    expect(notificationText('Thanh toán thành công! Hóa đơn SERVICE_COST cho căn hộ A0012 đã được thanh toán. Số tiền: 500.000 VNĐ.', 'vi'))
      .toBe('Thanh toán thành công! Khoản thu phí dịch vụ cho căn hộ A0012 đã được thanh toán. Số tiền: 500.000 VNĐ.');
    expect(notificationText('Hoá đơn mới: Tiền điện tháng 12 - 385000.0 VND', 'vi'))
      .toBe('Khoản thu tiền điện tháng 12. Số tiền: 385.000 VNĐ.');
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
