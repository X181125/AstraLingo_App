# Giữ điểm vào và tách mã theo chức năng

[Nhật ký quyết định](../../../nhat-ky-quyet-dinh.md) · Áp dụng trên nhánh PR #24, đang chờ duyệt.

## Bối cảnh

Đường dẫn Expo phụ thuộc tên tệp. Học viên và giáo viên cần hai giao diện với hai cách giữ phiên, nhưng cùng xử lý một bài nộp.

## Quyết định

Giữ 82 tệp route Expo khi refactor. Chuyển điều phối phiên luyện tập sang hook và phần hiển thị sang thành phần nhỏ. Portal chạy thành dịch vụ Node riêng chỉ chuyển tiếp các thao tác được phép. Express kiểm tra vai trò và xử lý nghiệp vụ chung.

## Đánh đổi và kiểm chứng

Đổi tên route hàng loạt sẽ đòi chuyển hướng cho liên kết đã phát hành. Tách thêm một API và database cho giáo viên sẽ cần cơ chế đồng bộ lượt nộp. Kiến trúc hiện tại vẫn phụ thuộc vào khả năng phục vụ của API chung. Kiểm tra [điều hướng](../../../scripts/web-regression.mjs) và [quyền cấp phiên](../../../admin-portal/server.mjs) khi thay đổi.
