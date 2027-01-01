# Kế hoạch kiểm thử

[Ma trận 52 tiêu chí](../requirements/TRACEABILITY_MATRIX.md) · [Báo cáo thực chạy](TEST_REPORT.md) · [CI](../../.github/workflows/checks.yml)

## Chuẩn bị

Dùng bản clone sạch, Node từ 22.12, Docker Compose và Chromium do Playwright cài. Tách project và cổng khỏi môi trường đang sử dụng. Dùng dữ liệu giả của hai học viên và một giáo viên thử. Chỉ cấp `TEST_DATABASE_URL` trỏ PostgreSQL thử riêng. Kiểm tra phần [thiết lập](../../README.md#chạy-từ-bản-clone-mới) trước khi chạy.

```sh
npm ci
npm run setup
npm run check
npm --prefix backend run build
npm --prefix backend run contracts --silent
npm --prefix backend run docs:api -- --check
npm test
```

## Các lớp kiểm tra

| Lớp | Tình huống | Điều kiện đạt |
|---|---|---|
| Hợp đồng | So cặp method và path, bung enum, kiểm tra tham chiếu schema, route Express, JSON mẫu và file sinh | Không trùng, thiếu hoặc lệch file. Mẫu sai trường phải bị phát hiện |
| Tài khoản | Đăng ký đồng thời, refresh, OTP hết hạn và đã sử dụng, đổi mật khẩu | Không tạo trùng, phiên cũ bị từ chối, client thử lại tối đa một lần |
| Tiến độ và học liệu | Học viên A2, bốn kỹ năng, bài chưa công bố, đề sửa giữa lượt | Home đúng mức, không vượt chặng, chấm theo đề được giao |
| Hai vai trò | Ghi âm, nghe lại, nộp, lưu 78, công bố 82 và thử ghi đè | Đúng chủ bài, điểm nháp ẩn, điểm chính thức ổn định sau 409 |
| Thi và từ vựng | Lưu muộn, đề dự phòng, tìm rỗng, sao chép bộ thẻ, lịch UTC | Không ghi đè phiên mới, không nhân đôi thẻ, điểm và lịch đúng |
| Dữ liệu | Deploy từ phiên bản cũ, seed lặp, restart trên cùng volume | ID, điểm, ngày ôn và audio giữ nguyên |
| Ngoại lệ | Nhà cung cấp tắt, 429, timeout, JSON không hợp lệ | Có thông báo, không phát sinh điểm giả, bài vẫn đọc được |

## Compose và trình duyệt

Tại thư mục thử riêng, chạy các lệnh sau. Smoke sẽ tạo dữ liệu thử và khởi động lại dịch vụ.

```sh
node scripts/docker-setup.mjs
docker compose up --build -d --wait
docker compose ps -a
node scripts/docker-smoke.mjs --restart
npx --no-install playwright install chromium
npm run test:web
node scripts/portal-regression.mjs
```

Portal regression dùng phản hồi mô phỏng. Để thử hai phiên thật với API của Compose, làm theo [hướng dẫn cấp quyền giáo viên](../../README.md#chấm-bài-writing), đặt `TEST_TEACHER_EMAIL` và `TEST_TEACHER_PASSWORD` của tài khoản thử rồi chạy lại `npm run test:web`. Dùng `CAPTURE_LAYOUT=1` nếu cần ảnh để review. Đặt `TEST_BASE_URL` và `TEST_PORTAL_URL` nếu đổi cổng.

## Kiểm chứng trước phát hành

1. Trên điện thoại thật, từ chối rồi cấp lại quyền micro, nghe lại, ghi lại, gửi và đối chiếu audio bên giáo viên. Thử cả bàn phím ảo trên màn Viết.
2. Trên môi trường tích hợp, xác nhận OTP tới hộp thư, callback OAuth, điểm AI với bài tổng hợp và phát lại từ bucket riêng. Không đưa token hoặc bản ghi riêng của người học vào báo cáo.
3. Lưu SHA, điều kiện chạy, số ca đạt, lỗi, bỏ qua, bước tái hiện và mã AC. Nếu bất kỳ lớp tự động nào thất bại, sửa và chạy lại trên SHA mới. Giữ mục cần kiểm tra thủ công mở cho đến khi có bằng chứng.
