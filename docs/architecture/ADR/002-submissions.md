# Tách bài nộp, gợi ý và điểm chính thức

[Nhật ký quyết định](../../../nhat-ky-quyet-dinh.md) · Áp dụng trên nhánh PR #24, đang chờ duyệt.

## Bối cảnh

Giáo viên có thể nhờ AI gợi ý trước khi chấm, mở cùng bài ở hai cửa sổ hoặc sửa nháp nhiều lần. Học viên chỉ nên thấy kết quả giáo viên đã gửi.

## Quyết định

Dùng StudyAttempt cho bài gốc, AdminAiReview cho phân tích nội bộ và TeacherReview cho phiếu chính thức. Khi tạo, gửi revision 0. Các lần sau so phiên bản và điều kiện chưa công bố trong cùng giao dịch. Kết quả học viên lọc theo chủ bài và publishedAt.

## Đánh đổi và kiểm chứng

Ghi đè điểm ngay khi AI trả dữ liệu có thể lộ nhận xét nội bộ và tính sai tiến độ. Quy trình đã chọn cần thêm thao tác công bố. Khi gặp 409 phải tải lại. Kiểm tra [luồng giáo viên](../../api-contracts/admin.md) và [hai vai trò](../../../scripts/review-regression.mjs).
