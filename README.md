# BlueMoon

Ứng dụng web quản lý cư dân, căn hộ và thu phí chung cư cho ban quản lý, kế toán và cư dân. Backend dùng Spring Boot (thư mục `Backend`), giao diện dùng React và Chakra UI (thư mục `Frontend`).

## Chức năng

- Cư dân tự đăng ký tài khoản và xác minh email bằng OTP; đăng nhập bằng JWT, đổi mật khẩu, quên mật khẩu thì đặt lại bằng OTP gửi tới email đã đăng ký.
- Quản trị tài khoản: thêm, sửa, đổi vai trò, kích hoạt hoặc vô hiệu hóa từng tài khoản hoặc hàng loạt, xóa và xuất Excel.
- Quản lý căn hộ (số căn hộ, số phòng, tầng, diện tích, loại, trạng thái), cập nhật trạng thái hàng loạt, lọc theo nhiều tiêu chí và xem cư dân trong từng căn hộ; hồ sơ cư dân gắn với một hoặc nhiều căn hộ.
- Thiết lập đơn giá: phí căn hộ và phí dịch vụ theo m², điện theo kWh, nước theo m³, gửi xe theo tháng và theo giờ.
- Tạo, sửa, xóa và tìm khoản thu theo căn hộ; tạo khoản thu điện, nước hàng loạt từ lượng tiêu thụ; xác nhận thanh toán tiền mặt. Cư dân chỉ xem được khoản thu của căn hộ mình.
- Trang chủ hiển thị lịch sự kiện cộng đồng sắp tới (họp cư dân, dọn dẹp, ngày hội, họp ban quản trị), tính theo ngày hiện tại.
- Quản lý loại và đợt đóng góp (mục tiêu số tiền, thời gian), đóng, hủy, mở lại đợt, tạo khoản đóng góp cho toàn bộ căn hộ và xuất Excel; cư dân xem và đăng ký đóng góp.
- Gộp khoản chưa thanh toán thành hóa đơn tổng hợp, tải Word/PDF; thanh toán bằng mã QR SePay và đối soát tự động qua webhook.
- Cư dân thuê chỗ đỗ xe (chọn chỗ, biển số, ngày bắt đầu, ngày kết thúc); hệ thống tự tạo khoản phí gửi xe theo đơn giá tháng và gửi thông báo kèm liên kết thanh toán.
- Thông báo cho cư dân (gửi tay hoặc tự động khi có khoản thu, thanh toán thành công kể cả khi kế toán xác nhận tiền mặt, thuê chỗ đỗ, phản ánh được xử lý); bấm vào thông báo mở đúng khoản cần xử lý.
- Cư dân gửi và theo dõi phản ánh; ban quản lý cập nhật trạng thái xử lý.
- Đăng nhập bằng Google; tài khoản cư dân tự đăng ký phải được ban quản lý duyệt trước khi dùng. Giao diện có tiếng Việt và tiếng Anh.

## Cấu trúc thư mục

| Thư mục | Nội dung |
|---|---|
| `Backend/` | Spring Boot (Java 17): `controller`, `service`, `repository`, `entity`, `dto`, `security`, `config`; test trong `src/test` |
| `Backend/scripts/` | Công cụ chạy thử cục bộ (SMTP giả để nhận OTP) |
| `Frontend/` | React + Chakra UI: trang trong `src/views` (`admin`, `user`, `auth`), thành phần dùng chung trong `src/components`, tiện ích trong `src/utils`, bản dịch trong `src/i18n` |
| `docs/diagram/` | Sơ đồ UML và ERD (PlantUML) |
| `docs/qa/` | Kế hoạch, test case, kết quả và báo cáo kiểm thử |
| `render.yaml`, `Frontend/vercel.json` | Cấu hình triển khai backend (Render) và frontend (Vercel) |

## Cài đặt và chạy

Cần **JDK 17**, **Node.js 18** trở lên kèm npm, Git, Docker Desktop đang chạy và một tài khoản Gmail có **App Password** để gửi OTP. Backend dùng Maven Wrapper, không cần cài Maven riêng. Lần chạy đầu cần mạng để tải thư viện.

Chạy backend trong một cửa sổ PowerShell. Các biến môi trường phải được đặt trong cùng cửa sổ trước khi chạy Docker Compose và backend (giải thích ở mục [Cấu hình kết nối](#cấu-hình-kết-nối)):

```powershell
git clone https://github.com/khanhngcbn/IT3180_2026.1_Nhom4.git
Set-Location IT3180_2026.1_Nhom4\Backend
$env:DB_PASSWORD = 'mat-khau-cua-ban'
$env:MAIL_USERNAME = 'ban@gmail.com'
$env:MAIL_PASSWORD = 'app-password-gmail'
$env:JWT_SECRET = [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }) -as [byte[]])
docker compose up -d
docker compose ps
```

Chờ dịch vụ `db` (PostgreSQL 16) hiện trạng thái `Up` trong `docker compose ps`, rồi chạy backend tại `http://localhost:9090`:

```powershell
.\mvnw.cmd spring-boot:run
```

Docker Compose chỉ chạy PostgreSQL; backend chạy bằng Java trên máy.

Chạy giao diện trong một cửa sổ PowerShell khác, từ thư mục gốc của repo:

```powershell
Set-Location Frontend
Set-Content .env 'REACT_APP_API_BASE_URL=http://localhost:9090'
npm install --legacy-peer-deps --ignore-scripts
npm start
```

Giao diện mở tại `http://localhost:3000`. `--legacy-peer-deps` tránh lỗi xung đột phiên bản thư viện; `--ignore-scripts` bỏ qua bước `preinstall` (`npx npm-force-resolutions`).

### Tài khoản mẫu

Các tài khoản dưới đây đăng nhập được cả trên trang đang chạy (https://bluemoon-se04.vercel.app) lẫn khi chạy trên máy với database mới. Chỉ căn hộ của cư dân là khác nhau, vì hai nơi dùng dữ liệu căn hộ khác nhau.

| Vai trò | Tên đăng nhập | Mật khẩu | Họ tên | Căn hộ trên trang đang chạy | Căn hộ khi chạy trên máy | Ghi chú |
|---|---|---|---|---|---|---|
| Ban quản lý (`ADMIN`) | `admin` | `1234567890` | Quản trị viên | – | – | Super admin, khóa được cả tài khoản `ADMIN` khác |
| Kế toán (`ADMIN`) | `ketoan` | `Ketoan@123` | Lương Thị Hồng Nhung | – | – | Quyền quản trị, không khóa được tài khoản `ADMIN` khác |
| Cư dân (`USER`) | `cudan01` | `Cudan@123` | Trần Quốc Bảo | `0601` | `A0012` | |
| Cư dân (`USER`) | `cudan02` | `Cudan@123` | Lê Thị Thu Hằng | `0603` | `A0023`, `A0024` | Trên máy: cư dân ở hai căn hộ |
| Cư dân bị khóa (`USER`) | `cudan09` | `Cudan@123` | Đặng Quang Huy | `2302` | – | Đã vô hiệu hóa, dùng để kiểm thử đăng nhập bị từ chối |

Trang đang chạy còn có các cư dân sau, đều dùng mật khẩu `Cudan@123`:

| Tên đăng nhập | Họ tên | Căn hộ |
|---|---|---|
| `cudan03` | Phạm Minh Tuấn | `0804` |
| `cudan04` | Đỗ Ngọc Ánh | `1002` |
| `cudan05` | Vũ Đức Thắng | `1201`, `1202` |
| `cudan06` | Hoàng Thị Mai Lan | `1503` |
| `cudan07` | Bùi Văn Hùng | `1704` |
| `cudan08` | Ngô Thanh Hương | `2001` |
| `cudan10` | Phan Thị Kim Oanh | `2604` |
| `cudan11` | Trịnh Văn Long | `2903` |
| `cudan12` | Lý Hoàng Nam | `3001` |
| `cudan13` | Mai Thị Thanh Tâm | `K103` |
| `cudan14` | Cao Văn Phúc | `K105` |

Khi chạy trên máy, backend tự tạo các tài khoản ở bảng đầu trong lần chạy đầu tiên; tài khoản nào đã có thì giữ nguyên, kể cả họ tên và mật khẩu. Nếu database trên máy được tạo từ phiên bản cũ, hãy [khởi tạo lại dữ liệu](#khởi-tạo-lại-dữ-liệu) để có đúng danh sách này. Trang đang chạy đặt `SEED_DEMO_ACCOUNTS=false` nên không tự tạo thêm tài khoản.

Email của các tài khoản mẫu dùng tên miền `bluemoon.test`, nên OTP của chúng không tới hộp thư thật nào. Khi gắn cư dân vào căn hộ, hệ thống chuyển căn hộ sang trạng thái `RENT` và tạo sẵn các khoản phí căn hộ, dịch vụ, quản lý, nên cư dân mẫu đăng nhập vào là có khoản thu để xem.

Ngoài các tài khoản mẫu, cư dân tự đăng ký ở màn hình **Đăng ký** (liên kết **Tạo tài khoản mới** ở màn hình đăng nhập), nhập OTP gửi về email rồi chờ Ban quản lý duyệt; hoặc Ban quản lý thêm tài khoản ở màn hình **Quản lý cư dân**. Khi đăng ký cần tên đăng nhập chưa dùng, họ tên, tuổi (1–120), số điện thoại 10 chữ số, email chưa dùng và căn hộ đang ở (chọn trong danh sách). Mật khẩu dài 8–16 ký tự, có chữ hoa, chữ thường, chữ số, ký tự đặc biệt và không chứa khoảng trắng. Phiên đăng ký hết hạn sau 5 phút nên cần nhập OTP trong thời gian này.

Màn hình đăng nhập nhận **tên đăng nhập** và mật khẩu (không đăng nhập bằng email hay số điện thoại). Ban quản lý được chuyển tới trang quản trị, cư dân tới trang cá nhân. Phiên đăng nhập (JWT) hết hạn sau 1 giờ. Người dùng có thể chọn **Quên mật khẩu?** ở màn hình đăng nhập để nhập tên đăng nhập; OTP được gửi tới email đã đăng ký của tài khoản đó, và ở bước đặt lại phải nhập đúng email này. OTP có hiệu lực 5 phút, chỉ dùng được một lần và bị hủy sau 3 lần nhập sai; mỗi email được yêu cầu tối đa 3 OTP trong 15 phút. Khi đã đăng nhập, thao tác **Đổi mật khẩu** ở trang cá nhân yêu cầu mật khẩu hiện tại.

## Khởi tạo lại dữ liệu

Backend dùng Hibernate với `ddl-auto=update`: mỗi lần khởi động tự tạo bảng và thêm cột mới nếu thiếu, nhưng không xóa hay đổi tên cột cũ. Khi khởi động, backend tạo 50 căn hộ mẫu nếu bảng căn hộ đang trống: `A0001`–`A0050`, 10 tầng, mỗi tầng 5 căn; tầng 1 là `KIOT`, các tầng còn lại là `STANDARD`; tất cả ở trạng thái trống (`VACANT`) với diện tích ngẫu nhiên. Sau đó backend tạo các [tài khoản mẫu](#tài-khoản-mẫu) còn thiếu.

Dữ liệu PostgreSQL nằm trong volume Docker `bluemoon_pgdata`. Để làm lại từ database trống, sao lưu dữ liệu cần giữ rồi chạy trong thư mục `Backend`, với `DB_PASSWORD` đã đặt:

```powershell
docker compose down -v
docker compose up -d
```

Lệnh `down -v` xóa toàn bộ dữ liệu trong volume. Lần chạy backend tiếp theo sẽ tạo lại bảng, 50 căn hộ mẫu và các tài khoản mẫu.

## Triển khai

- **Frontend:** Vercel, project `bluemoon-se04` (thư mục gốc `Frontend`, cấu hình trong `Frontend/vercel.json`) – https://bluemoon-se04.vercel.app
- **Backend:** Render, dịch vụ `bluemoon-se04-backend` tạo từ `render.yaml` (Docker, thư mục `Backend`) – https://bluemoon-se04-backend.onrender.com
- **Database:** PostgreSQL trên Aiven.

Cả hai tự deploy lại mỗi khi có commit mới trên nhánh đang theo dõi. Biến môi trường:

| Nơi | Biến | Ghi chú |
|---|---|---|
| Vercel | `REACT_APP_API_BASE_URL` | Địa chỉ backend trên Render |
| Render | `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Kết nối Aiven; mật khẩu chỉ nhập trên Render |
| Render | `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME` | Gửi OTP qua Gmail API (Render chặn cổng SMTP), xem [Gửi email](#gửi-otp-bằng-gmail) |
| Render | `DB_POOL_SIZE` | Số kết nối database tối đa của backend, mặc định 5 (gói Aiven miễn phí cho ít kết nối) |
| Render | `GOOGLE_CLIENT_ID` | Đăng nhập Google; thêm địa chỉ Vercel vào Authorized JavaScript origins |
| Render | `CORS_ALLOWED_ORIGINS` | Các địa chỉ frontend được gọi API, cách nhau bởi dấu phẩy |
| Render | `JWT_SECRET`, `SEED_DEMO_ACCOUNTS=false` | `JWT_SECRET` do Render tự sinh |
| Render | `SEPAY_API_TOKEN`, `SEPAY_ACCOUNT_NUMBER`, `SEPAY_ACCOUNT_NAME`, `SEPAY_ACCOUNT_BANK` | Tài khoản nhận tiền và khóa xác thực webhook SePay |

**Thanh toán SePay:** trong trang quản trị SePay, mục Webhooks, thêm webhook với địa chỉ `https://bluemoon-se04-backend.onrender.com/api/webhook/sepay`, kiểu chứng thực **API Key** và dùng đúng giá trị `SEPAY_API_TOKEN`. Khi cư dân chuyển khoản bằng mã QR (nội dung có mã `RF…` hoặc `INV…`), SePay gọi webhook; backend chỉ ghi nhận khi khớp mã và số tiền, giao dịch gửi lại không bị ghi trùng.

Gói miễn phí của Render tạm dừng dịch vụ khi không dùng, nên lần truy cập đầu tiên có thể mất khoảng một phút.

## Cấu hình kết nối

Backend đọc cấu hình từ biến môi trường, mặc định trỏ tới PostgreSQL trong Docker tại `localhost:5432`, database `chungcu_db`.

| Biến | Bắt buộc | Mặc định | Ý nghĩa |
|---|:---:|---|---|
| `DB_URL` | | `jdbc:postgresql://localhost:5432/chungcu_db` | Địa chỉ database |
| `DB_USERNAME` | | `postgres` | Tài khoản database |
| `DB_PASSWORD` | ✅ | – | Mật khẩu database; Docker Compose cũng dùng biến này để tạo PostgreSQL |
| `MAIL_USERNAME` | ✅ | – | Địa chỉ Gmail gửi OTP |
| `MAIL_PASSWORD` | ✅ | – | App Password của Gmail (không dùng mật khẩu Gmail thường) |
| `JWT_SECRET` | ✅ | – | Chuỗi Base64 dài ít nhất 32 byte, dùng để ký JWT |
| `SEED_DEMO_ACCOUNTS` | | `true` | `false` để không tạo [tài khoản mẫu](#tài-khoản-mẫu) khi khởi động |
| `MAIL_FROM_NAME` | | `BlueMoon SE04` | Tên người gửi hiển thị trong hộp thư người nhận (địa chỉ gửi vẫn là `MAIL_USERNAME`) |
| `GOOGLE_CLIENT_ID` | | – | OAuth Client ID của Google để bật nút **Đăng nhập với Google**; để trống thì nút bị vô hiệu hóa |
| `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN` | | – | Đủ cả ba thì gửi email qua Gmail API (HTTPS) thay cho SMTP |
| `MAIL_FROM_ADDRESS` | | `MAIL_USERNAME` | Địa chỉ gửi hiển thị khi dùng Gmail API |
| `CORS_ALLOWED_ORIGINS` | | `http://localhost:3000` và các địa chỉ Vercel của nhóm | Các địa chỉ frontend được gọi API, cách nhau bởi dấu phẩy |
| `DB_POOL_SIZE` | | `5` | Số kết nối database tối đa |
| `SEPAY_API_TOKEN`, `SEPAY_ACCOUNT_NUMBER`, `SEPAY_ACCOUNT_NAME`, `SEPAY_ACCOUNT_BANK` | | – | Khóa webhook và tài khoản nhận tiền SePay |

```powershell
$env:DB_URL = 'jdbc:postgresql://localhost:5432/chungcu_db'
$env:DB_USERNAME = 'postgres'
$env:DB_PASSWORD = 'mat-khau-cua-ban'
```

### Gửi OTP bằng Gmail

OTP và các email khác hiển thị tên người gửi **BlueMoon SE04** và tiêu đề dạng "[BlueMoon SE04] Mã xác minh OTP". Có hai cách gửi:

- **Gmail API (bản chạy thật trên Render):** đặt đủ `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN` (OAuth client của Google Cloud có quyền `gmail.send`). Backend gửi qua HTTPS, không cần cổng SMTP mà Render chặn.
- **Gmail SMTP (chạy cục bộ):** khi không có ba biến trên, backend gửi qua SMTP từ địa chỉ `MAIL_USERNAME` bằng App Password như các bước dưới đây.

1. Bật **Xác minh 2 bước** cho tài khoản Gmail dùng để gửi.
2. Vào https://myaccount.google.com/apppasswords, tạo App Password (đặt tên ví dụ `BlueMoon SE04`), nhận chuỗi 16 ký tự.
3. Đặt `MAIL_USERNAME` là địa chỉ Gmail đó và `MAIL_PASSWORD` là App Password vừa tạo (không dùng mật khẩu Gmail thường). Đổi tên người gửi bằng `MAIL_FROM_NAME` nếu cần.

### Đăng nhập bằng Google

Nút **Đăng nhập với Google** đăng nhập vào tài khoản BlueMoon **đã có** và có cùng email với tài khoản Google; hệ thống không tự tạo tài khoản mới. Ở màn Đăng ký, nút Google chỉ điền sẵn email và họ tên.

1. Vào https://console.cloud.google.com, tạo project (ví dụ `BlueMoon SE04`).
2. **APIs & Services → OAuth consent screen**: chọn External, đặt tên ứng dụng `BlueMoon SE04`, thêm email của nhóm vào **Test users**.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**, loại **Web application**; ở **Authorized JavaScript origins** thêm `http://localhost:3000` (và địa chỉ frontend khi triển khai thật).
4. Đặt `GOOGLE_CLIENT_ID` bằng Client ID vừa tạo rồi khởi động lại backend. Frontend tự lấy Client ID từ backend, không cần cấu hình thêm.

Khi chạy từ thư mục `Backend`, backend tự đọc file `Backend/.env` (đã được `.gitignore`; biến môi trường cùng tên được ưu tiên). Sao chép `Backend/.env.example` thành `Backend/.env` rồi điền giá trị thật; cũng có thể giữ cấu hình trong `Backend/src/main/resources/application-local.properties` (đã được `.gitignore`) và chạy `.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=local"`. Đổi `JWT_SECRET` làm mọi phiên đăng nhập hiện có mất hiệu lực.

Để dùng PostgreSQL riêng thay cho Docker, tạo database `chungcu_db` trước, sau đó đặt `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` trong cùng cửa sổ PowerShell chạy backend. Backend chạy ở cổng `9090` (`server.port` trong `application.properties`).

Giao diện đọc địa chỉ backend từ `REACT_APP_API_BASE_URL` trong `Frontend/.env`. Biến này chỉ được đọc khi khởi động, nên sau khi sửa cần dừng và chạy lại `npm start`; khi build bản chạy thật (`npm run build`) cũng phải đặt đúng biến này. Backend chỉ nhận request từ các địa chỉ trong biến `CORS_ALLOWED_ORIGINS` (mặc định đã có `http://localhost:3000`); nếu chạy giao diện ở địa chỉ hoặc cổng khác, thêm địa chỉ đó vào biến này, cách nhau bởi dấu phẩy, rồi chạy lại backend.
