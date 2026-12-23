# Báo cáo kiểm thử – BlueMoon ver2 (Sprint 2)

| Mục | Nội dung |
|---|---|
| Phiên bản | ver2 (Sprint 2), nhánh `main` |
| Ngày kiểm thử | 22–23/12/2026 |
| Phạm vi | 11 User Story Sprint 2: US04, US09, US10, US11, US13, US14, US16, US17, US18, US19, US20; kiểm tra lại 5 lỗi chuyển từ Sprint 1; yêu cầu phi chức năng NFR-001…NFR-008 |
| Môi trường | Backend H2 có dữ liệu mẫu (test tự động, không đụng dữ liệu thật); bản chạy thật `https://bluemoon-se04.vercel.app` + `https://bluemoon-se04-backend.onrender.com` (PostgreSQL trên Aiven) để đo thời gian phản hồi |
| Căn cứ | Tiêu chí chấp nhận trong Product Backlog, Epics, Traceability Matrix và NFR (thư mục W02) |

## 1. Kết luận

Cả 11 User Story Sprint 2 đạt tiêu chí chấp nhận. Năm lỗi chuyển từ Sprint 1 (LOI-08, 09, 10, 11, 13) đã sửa xong, xem [báo cáo lỗi](bao-cao-loi.md). Còn hai điểm chưa đạt hoàn toàn, không chặn bàn giao:

- **NFR-008 (vận hành 24/7):** Render gói miễn phí tự tạm dừng khi không có truy cập; lần gọi đầu mất khoảng một phút. SePay đã bật tự gửi lại webhook nên giao dịch không bị mất, nhưng muốn chạy 24/7 thật cần gói trả phí.
- **NFR-007 (PDF tiếng Việt):** file PDF hóa đơn tổng hợp tải về đúng định dạng; cần người kiểm thử mở bằng mắt một lần để xác nhận phông chữ tiếng Việt.

## 2. Kết quả theo User Story

| US | Nội dung | Kết quả | Bằng chứng chính |
|---|---|:---:|---|
| US04 | Xuất Excel cư dân, căn hộ | Đạt | File `.xlsx` có đủ cột, có Tình trạng cư trú, tiếng Việt đúng |
| US09 | Gộp khoản chưa thanh toán thành hóa đơn tổng hợp, tải Word/PDF | Đạt | Tổng tiền khớp; khoản đã gộp hoặc của căn hộ khác bị từ chối (403) |
| US10 | Thanh toán bằng mã QR SePay | Đạt | QR có số tiền và mã `RF…`/`INV…`; tạo lại mã được |
| US11 | Đối soát tự động qua webhook | Đạt | `SepayWebhookTest` (4 test): sai khóa 401, bỏ qua tiền ra, lệch tiền giữ nguyên, không ghi trùng |
| US13 | Xuất Excel khoản thu, hóa đơn tổng hợp | Đạt | Có căn hộ, số tiền, hạn đóng, trạng thái thanh toán |
| US14 | Xem chỗ trống, thuê chỗ đỗ | Đạt | Nhập ngày bắt đầu (không trước hôm nay) và ngày kết thúc (sau ngày bắt đầu); tự tạo khoản phí gửi xe; `ParkingAndPaymentNoticeTest`, `ParkingFeeTest` |
| US16 | Cư dân đăng ký đóng góp, xem lịch sử | Đạt | Đăng ký 50.000 đ, lịch sử có trạng thái thanh toán |
| US17 | Gửi thông báo cho cư dân được chọn hoặc toàn bộ | Đạt | Gửi được, lịch sử ở `/api/admin/notifications/manual` |
| US18 | Thông báo tự động, đánh dấu đã đọc/xóa | Đạt | Có thông báo khi có phí mới, thanh toán thành công (cả SePay lẫn tiền mặt), thuê chỗ đỗ, phản ánh được cập nhật; `ParkingAndPaymentNoticeTest` |
| US19 | Cư dân gửi, theo dõi phản ánh | Đạt | Lưu "Chờ xử lý"; chỉ xóa được khi còn "Chờ xử lý"; không xóa được của người khác |
| US20 | BQL xử lý phản ánh | Đạt | Chuyển được 4 trạng thái; người gửi nhận thông báo |

## 3. Yêu cầu phi chức năng

| Mã | Yêu cầu | Kết quả |
|---|---|---|
| NFR-001 | Danh sách, lọc ≤ 3 giây với 10.000 bản ghi | Đạt. `ListPerformanceTest` với 10.000 tài khoản và 10.000 căn hộ: danh sách tài khoản 0,25 giây, căn hộ 0,27 giây, lọc căn hộ 0,34 giây (H2). Bản thật: tài khoản 0,2–0,4 giây, căn hộ 0,2–0,3 giây, khoản thu khoảng 0,7 giây |
| NFR-002 | BCrypt, JWT cho mọi API trừ đăng ký, đăng nhập, OTP, webhook | Đạt (`JwtServiceTest`, `AccessControlTest`) |
| NFR-003 | Phân quyền ADMIN/RESIDENT | Đạt (`AccessControlTest`, `AuthGuard.test.js`) |
| NFR-004 | OTP hết hạn 5 phút, hủy sau 3 lần sai, gửi lại được | Đạt (`OTPServiceTest`) |
| NFR-005 | Webhook xác thực, chỉ tiền vào, khớp mã và số tiền, không ghi trùng | Đạt (`SepayWebhookTest`) |
| NFR-006 | Lưu dữ liệu thu phí ≥ 5 năm | Dữ liệu nằm trên PostgreSQL Aiven có sao lưu tự động của nhà cung cấp |
| NFR-007 | Excel, Word/PDF đúng tiếng Việt | Excel đạt; PDF cần xem bằng mắt một lần |
| NFR-008 | Vận hành 24/7 | Chưa đạt hoàn toàn (Render gói miễn phí tự tạm dừng) |

## 4. Kiểm thử tự động

- **Backend** (`./mvnw test`): toàn bộ test đạt, kể cả khi chạy với ngôn ngữ máy tiếng Anh như máy CI. Gồm các bộ mới của Sprint 2: `SepayWebhookTest`, `ParkingAndPaymentNoticeTest`, `ParkingFeeTest`, `ListPerformanceTest`, `GoogleTokenVerifierTest`.
- **Frontend** (`npm test`): `AuthGuard`, `apiConfig`, `eventService`, `notificationLink`, `notificationText`, `vnFormat` đều đạt.
- **CI GitHub Actions:** test backend, smoke test API trên PostgreSQL, lint và build frontend, quét Docker image (Trivy) và CodeQL chạy ở mỗi lần push lên `main`.

## 5. Thay đổi so với tài liệu yêu cầu ban đầu

Các điểm dưới đây đã được cập nhật vào tài liệu W02 và Quản lý dự án:

- CSDL dùng PostgreSQL trên Aiven thay cho MySQL; không dùng Redis (OTP lưu bằng bộ nhớ đệm trong backend); triển khai Render (backend) và Vercel (frontend).
- Email OTP gửi qua Gmail API vì Render chặn cổng SMTP.
- US21: tài khoản tự đăng ký phải được Ban quản lý duyệt (kích hoạt) mới đăng nhập được.
- US22: đăng nhập được bằng tài khoản Google có cùng email với tài khoản đã có.
- Thuật ngữ trên giao diện và file Excel thống nhất: Bill là **khoản thu**, Invoice là **hóa đơn tổng hợp**, Complaint là **phản ánh**.
