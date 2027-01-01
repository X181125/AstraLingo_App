# Kết quả kiểm thử · Nhánh PR #24

[Kế hoạch và lệnh](TEST_PLAN.md) · [Đối chiếu theo từng AC](../requirements/TRACEABILITY_MATRIX.md) · [Kiểm tra GitHub trên PR](https://github.com/X181125/AstraLingo_App/pull/24/checks)

## 1. Mốc đối chiếu

Mốc gốc là `f1cdfca53e2ad1d9e07dd524e51a75c8d48d420d` với [CI gốc](https://github.com/X181125/AstraLingo_App/actions/runs/52317807300). [CI tại 18cce84](https://github.com/X181125/AstraLingo_App/actions/runs/53091310345) ghi nhận bản refactor trước khi bổ sung danh mục hợp đồng. Xem mục Checks của PR để tra lần chạy tương ứng với SHA mới nhất.

| Phép đo | Mốc gốc | 18cce84 | Bản bổ sung tài liệu và test |
|---|---:|---:|---:|
| Backend | 28 | 35 | 38 đạt, 0 lỗi, 0 bỏ qua |
| Mobile | 6 | 8 | 8 đạt, 0 lỗi, 0 bỏ qua |
| Thao tác OpenAPI | 40 | 75 | 345 |
| Cặp mobile khớp tài liệu | Chưa đo | 42/309 | 309/309 |
| Cặp mobile thiếu mô tả | Chưa đo | 267 | 0 |

## 2. Kết quả chạy cục bộ sau khi bổ sung hợp đồng

Chạy trên Windows, Node 24.14.0 và Docker Desktop với PostgreSQL 17 Bookworm tách riêng qua loopback. Container thử được dừng sau khi chạy. CI dùng Node 22. Bảng sau ghi kết quả cho mã trong đợt này.

| Kiểm tra | Kết quả | Phạm vi |
|---|---|---|
| `npm run check` | Đạt | TypeScript của backend và mobile |
| `npm --prefix backend run build` | Đạt | Biên dịch mã API, scripts và tests |
| `npm test` | 46/46 | 38 backend và 8 mobile, bao gồm nâng cấp dữ liệu |
| `npm --prefix backend run contracts --silent` | 309/309 | 0 cặp mobile còn thiếu |
| `npm --prefix backend run docs:api -- --check` | Đạt | So khớp từng dòng sau khi chuẩn hóa xuống dòng |
| OpenAPI 3.1 | Hợp lệ | Kiểm tra độc lập bằng openapi-spec-validator 0.9.0 trên JSON xuất từ backend |
| Phản hồi HTTP | Đạt trên các mẫu có test | [Ajv](../../backend/test/contract-assertions.ts) kiểm tra cấu trúc, kiểu và trường bắt buộc, có mẫu 403. Không kiểm tra định dạng ngày hoặc dữ liệu nhị phân bằng Ajv |

Từ 75 thao tác, bổ sung 267 mô tả cho danh sách mobile và ba thao tác AI riêng của quản trị. Tổng 345 thao tác tương ứng 373 cặp phương thức và đường dẫn sau khi tách enum. Có 51 schema có tên. Bộ test đối chiếu các đường dẫn với Express và kiểm tra phản hồi mẫu ở phiên, từ điển, thẻ, Reading, bài nộp, bài thi và cổng giáo viên. Độ phủ 309/309 chưa chứng minh mọi tổ hợp request, quyền và lỗi đều được gọi qua mạng.

## 3. Bằng chứng giao diện và triển khai

[Biên bản refactor trước khi mở rộng hợp đồng](../REFACTOR.md) ghi nhận các lần chạy sau. Kiểm tra của PR chạy lại Compose, smoke và hai giao diện trên từng lần push. Kịch bản hai phiên cần tài khoản thử riêng.

| Môi trường | Kết quả đã ghi nhận | Giới hạn |
|---|---|---|
| Compose có restart | Health, điểm, ngày ôn, JWT và audio được kiểm tra | Database trong Docker, không dùng dữ liệu thật |
| Web học viên | 8/8 kịch bản | Chromium, micro mô phỏng |
| Portal | 1/1 kịch bản | API mô phỏng cho giao diện |
| Hai phiên trên Compose | 2/2 luồng Speaking và Writing | Thử cục bộ với tài khoản giáo viên. Điểm 78 ẩn, công bố 82 hiển thị đúng lượt |
| Android | APK x86_64 mở đến màn đăng nhập trên máy ảo API 37 | Chưa thử điện thoại thật hoặc bản ký phát hành |

## 4. Điều kiện còn mở

- **US-07 và US-08** cần đối chiếu ghi âm và điểm đã công bố trên thiết bị đích. Mô phỏng Chrome không kiểm tra hành vi quyền của hệ điều hành điện thoại.
- **US-10 và US-11** cần dịch vụ thật cho tra ảnh, chấm Nói và Viết, SMTP, OAuth và Supabase Storage. Test hiện có dùng mô phỏng cho các tích hợp này.
- **US-13** cần người duyệt đánh giá hồ sơ, diff và các giới hạn trên [phiếu review](../../bao-cao/review-cheo.md). Số ca đạt không tự đóng issue hay phê duyệt PR.
