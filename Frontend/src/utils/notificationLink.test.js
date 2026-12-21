import { notificationTarget } from './notificationLink';

describe('notificationTarget', () => {
  test('opens the payment window of the bill for residents', () => {
    expect(notificationTarget('/bills/143/payment', 'ROLE_USER')).toBe('/user/payment?billId=143');
  });

  test('opens the invoice QR for residents', () => {
    expect(notificationTarget('/invoices/7', 'ROLE_USER')).toBe('/user/invoice?invoiceId=7');
  });

  test('maps complaint and account links to existing pages', () => {
    expect(notificationTarget('/admin/complaints/', 'ROLE_ADMIN')).toBe('/admin/complaint');
    expect(notificationTarget('/users/my-complaints/', 'ROLE_USER')).toBe('/user/complaint');
    expect(notificationTarget('/admin/resident', 'ROLE_ADMIN')).toBe('/admin/resident');
  });

  test('returns null when there is nowhere to go', () => {
    expect(notificationTarget(null, 'ROLE_USER')).toBeNull();
    expect(notificationTarget('/something/else', 'ROLE_USER')).toBeNull();
  });
});
