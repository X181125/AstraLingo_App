# Sprint 1 – Foundation & Cleanup

[Milestone 1](https://github.com/X181125/AstraLingo_App/milestone/1) · [WBS 1.1](../WBS.md) · [Hồ sơ theo từng AC](../docs/sprints/sprint-01.md) · [Kết quả kiểm thử](../docs/testing/TEST_REPORT.md)

## 1. Cam kết và thực tế

US-01 đến US-04. Đo phiên bản gốc, dọn mã thừa, tách backend và tổ chức lại màn hình Expo.

| WBS | Story | Sản phẩm dự kiến | Đối chiếu trên nhánh PR |
|---|---|---|---|
| 1.1.1 | [US-01 · #11](https://github.com/X181125/AstraLingo_App/issues/11) | Mốc so sánh và quy trình dựng sạch | Chốt mốc f1cdfca và quy trình dựng riêng. Mốc gốc có 28 test backend và 6 test mobile. |
| 1.1.2 | [US-02 · #12](https://github.com/X181125/AstraLingo_App/issues/12) | Biên bản dọn mã, bằng chứng Android | Xác định khung Android cũ đã được gỡ trước mốc đo. Giữ 82 tệp route Expo cùng cấu hình sinh Android. |
| 1.1.3 | [US-03 · #13](https://github.com/X181125/AstraLingo_App/issues/13) | Phiên, OTP, phân quyền và API tương thích | Tách middleware xác thực, mã OTP và ghi danh. Kiểm thử đổi phiên một lần và giới hạn quyền. |
| 1.1.4 | [US-04 · #14](https://github.com/X181125/AstraLingo_App/issues/14) | Điều hướng Expo, hook và thành phần UI | Tách màn luyện tập thành hook, trình soạn và lịch sử. Web kiểm tra 390 và 1280 px, sáng và tối. |

Phạm vi có **4 story, 16 tiêu chí**, gồm 3 P0 và 1 P1. Tại lần lập báo cáo, cả 4 issue còn mở. Các số đo kỹ thuật thuộc bản tích hợp chung trong [PR #24](https://github.com/X181125/AstraLingo_App/pull/24). Chưa có bản phát hành riêng cho sprint này.

## 2. Sáu con số

| Chỉ số theo mẫu SE358 | Dữ liệu xác minh được | Cách bổ sung |
|---|---|---|
| Velocity | 0/4 issue đã đóng trên GitHub | Chốt story đã được duyệt ở cuối sprint. Chưa có ước lượng giờ hoặc điểm story |
| Cycle time trung bình | Chưa có thời điểm kết thúc | Lấy thời gian vào trạng thái làm đến khi được chấp nhận của từng story |
| Sai số ước lượng | Thiếu giờ dự kiến và giờ thực tế | So chênh lệch với dự kiến theo từng mã WBS |
| Tỷ lệ PR được chấp nhận lần đầu | PR #24 gộp nhiều story và đang mở | Ghi kết quả vòng review đầu tiên cho từng PR đủ điều kiện |
| Tỷ trọng thẩm định | Chưa có nhật ký giờ review | Chia tổng giờ thẩm định cho tổng giờ thực hiện |
| Chi phí token | Chưa có dữ liệu tính phí theo sprint | Đối soát thống kê sử dụng theo kỳ với các gói việc |

Sprint đầu cung cấp mốc so sánh. Số bài test và số issue đã đóng đo hai khía cạnh khác nhau.

## 3. Quyết định và sự cố

Khung Gradle ở gốc đã được dọn trong lịch sử trước lần đo. Nếu tính lại như việc vừa xóa, nhóm sẽ đánh giá sai phạm vi của PR. Biên bản tách phần đã có và phần thay đổi từ `f1cdfca`.

Giữ tệp route Expo tại chỗ để liên kết cũ tiếp tục hoạt động. Tách xử lý đăng nhập, phiên và lỗi ở API, giữ giao diện gọi từ client. [ADR 01](../docs/architecture/ADR/001-boundaries.md) mô tả giới hạn này.

## 4. Retro ba dòng

- Giữ một mốc Git cùng lệnh dựng và dữ liệu thử để so sánh được.
- Dừng suy luận tệp thừa chỉ từ kết quả tìm import.
- Kiểm tra sâu từng luồng trên cùng cặp tài khoản và cùng bộ học liệu.

## Phần bổ sung về lịch biểu và đường găng

#11 mở đường cho #12, #13 và #14. Cả ba đều nằm trên các nhánh dẫn tới #23. Các story của Sprint 2 cũng có thể bắt đầu khi có mốc #11. Milestone chưa đặt hạn. Chỉ có thể xác định thứ tự phụ thuộc, chưa đủ thời lượng từng gói để tính ngày kết thúc hay độ trễ cho phép.
