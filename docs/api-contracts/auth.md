# Phiên, tài khoản và quyền truy cập

[Tra cứu API Auth](../../API_CONTRACT.md#api-auth) · [Mã xử lý](../../backend/src/account/credentials.ts) · [Kiểm thử phiên trên app](../../mobile/test/session-refresh.test.ts)

## Tạo tài khoản và đăng nhập

Gửi `POST /api/auth/register` với tên, email và mật khẩu. API chấp nhận `name` hoặc `fullName`. Tên sau khi bỏ khoảng trắng dài 2–60 ký tự, mật khẩu ít nhất 8 ký tự và tối đa 72 byte UTF-8. Khi thành công trả 201. Email đã có trả 409.

Với `POST /api/auth/login`, gửi JSON theo mẫu sau. Các giá trị trong ngoặc nhọn là chỗ thay bằng dữ liệu thử.

```json
{"email":"student@example.test","password":"<mật khẩu thử>","supportsRefresh":true}
```

Ví dụ rút gọn phản hồi 200 cho ứng dụng hỗ trợ đổi phiên.

```json
{
  "success": true,
  "data": {
    "user": {"id":"user_A","role":"LEARNER","level":"A1"},
    "token":"<JWT>",
    "refreshToken":"<mã đổi phiên>",
    "expiresAt":1800000000000
  }
}
```

`expiresAt` dùng mili giây Unix. Mật khẩu sai hoặc email chưa đăng ký cùng trả 401. Dùng `Authorization: Bearer <JWT>` cho `GET /api/auth/me`. `GET /api/users/me` trả DTO hồ sơ tương thích với ứng dụng, trong đó tên nằm ở `fullName`.

## Gia hạn và đăng xuất

1. Gọi `POST /api/auth/refresh` với `{"refreshToken":"<mã đang giữ>"}`. Server kiểm tra phiên, thu hồi mã đã dùng và cấp cặp mới.
2. Lưu cả hai giá trị mới trước khi thử lại yêu cầu gốc. Nếu tiếp tục nhận 401, dừng thử lại và quay về đăng nhập.
3. Gọi `POST /api/auth/logout` với mã làm mới gần nhất. `data.signedOut` xác nhận việc xử lý thu hồi phiên làm mới. JWT đã phát có thời hạn riêng.

## Quên mật khẩu và phân quyền

- `POST /api/auth/forgot-password` nhận `{"email":"student@example.test"}`. Phản hồi chung tránh xác nhận email có tồn tại. Ở môi trường phát triển xem [cấu hình hộp thư](../../README.md#kết-nối-dịch-vụ).
- `POST /api/auth/reset-password` nhận email, `code` gồm sáu chữ số dạng chuỗi và `password` mới. Mã đã dùng hoặc hết hạn không đổi mật khẩu lần nữa. Phiên cũ bị thu hồi sau khi đặt lại thành công.
- `GET /api/auth/social/providers` liệt kê nhà cung cấp đã bật. Xem [cấu hình OAuth](../../README.md#kết-nối-dịch-vụ) trước khi thử callback thật.
- Tài khoản học viên gọi API quản trị nhận 403. Lọc theo chủ sở hữu có thể trả 404 cho bản ghi của tài khoản khác. Cổng giáo viên có [quy trình phiên riêng](admin.md).
