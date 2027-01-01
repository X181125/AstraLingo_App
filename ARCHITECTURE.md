# AstraLingo · Kiến trúc hệ thống

AstraLingo có hai giao diện dùng chung API nghiệp vụ. Học viên dùng Expo trên điện thoại hoặc web. Giáo viên dùng cổng web riêng. Hai bên cùng đọc một lượt nộp trong PostgreSQL, nên có thể đối chiếu mã bài, nội dung và thời điểm công bố.

```mermaid
flowchart TD
  Device["Ứng dụng Expo trên điện thoại"] -->|HTTPS /api| API
  Web["Web học viên"] -->|8080| Nginx["frontend · Nginx"]
  Nginx -->|/api| API["backend · Express 5 · 4000"]
  Teacher["Trình duyệt giáo viên"] -->|18089| Portal["admin-portal · Node · 4100"]
  Portal -->|JWT, tuyến được phép| API
  API --> Prisma["Prisma Client"]
  Prisma --> PG[("PostgreSQL 17")]
  Init["migrate · deploy và seed"] --> PG
  API --> Providers["OpenAI hoặc Gemini, SMTP, OAuth, Storage"]
```

Cổng ở hình là mặc định trong [Compose](compose.yaml). Trên máy thật, ứng dụng cần địa chỉ API truy cập được từ thiết bị. Xem [hướng dẫn cấu hình](README.md#kết-nối-dịch-vụ). Cổng giáo viên mặc định chỉ bind vào loopback.

## Các tầng trong mã nguồn

| Tầng | Đường dẫn | Trách nhiệm |
|---|---|---|
| Giao diện học viên | [Expo Router](mobile/app), [features](mobile/src/features), [UI](mobile/src/ui) | Nhận tham số, hiển thị trạng thái, thu âm và thao tác học |
| Giao tiếp của app | [core](mobile/src/core) | Gắn token, xử lý lỗi HTTP, làm mới phiên và hủy yêu cầu |
| Giao diện giáo viên | [portal](admin-portal/public), [máy chủ](admin-portal/server.mjs) | Giữ phiên qua cookie, giới hạn route chuyển tiếp, hiển thị phiếu chấm |
| HTTP | [app](backend/src/app.ts), [routes](backend/src/routes.ts), [errors](backend/src/errors.ts) | Lắp middleware, định tuyến, giới hạn kích thước body, chuẩn hóa lỗi |
| Nghiệp vụ | [tài khoản](backend/src/account), [khóa học](backend/src/courses), [tiến độ](backend/src/progress), [luyện tập](backend/src/study), [thi](backend/src/exams), [từ vựng](backend/src/vocabulary), [review](backend/src/admin) | Kiểm tra quyền, sở hữu, trạng thái, tính điểm và ghi nhận tiến độ |
| Dữ liệu và tích hợp | [Prisma](backend/prisma), [services](backend/src/services) | Giao dịch, truy vấn, thư điện tử qua [mail](backend/src/account/mail.ts), AI và bản ghi |

## Tìm đúng tài liệu

- Khi thay đổi route hoặc payload, bắt đầu ở [API_CONTRACT.md](API_CONTRACT.md), sau đó mở [nguồn OpenAPI](backend/src/openapi.ts) và [module theo tính năng](backend/src/contracts).
- Khi đổi hành vi, xem [thiết kế và luồng xử lý](docs/architecture/SYSTEM_DESIGN.md), [mô hình dữ liệu](docs/architecture/DATABASE.md) và [nhật ký quyết định](nhat-ky-quyet-dinh.md).
- Khi nghiệm thu, đi từ [WBS](WBS.md) đến [ma trận truy vết](docs/requirements/TRACEABILITY_MATRIX.md) và [kết quả kiểm thử](docs/testing/TEST_REPORT.md).
