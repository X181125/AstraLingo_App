# Sprint 2 – Business Logic Refactoring

[Milestone 2](https://github.com/X181125/AstraLingo_App/milestone/2) · [WBS 1.2](../WBS.md) · [Hồ sơ theo từng AC](../docs/sprints/sprint-02.md) · [Kết quả kiểm thử](../docs/testing/TEST_REPORT.md)

## 1. Cam kết và thực tế

US-05 đến US-10. Bảo toàn lộ trình, học liệu, bài nộp, chấm điểm, thi và ôn tập.

| WBS | Story | Sản phẩm dự kiến | Đối chiếu trên nhánh PR |
|---|---|---|---|
| 1.2.1 | [US-05 · #15](https://github.com/X181125/AstraLingo_App/issues/15) | Xếp lớp, Home và quy tắc mở chặng | Chấm từng bậc A1–B2 liên tiếp. Bài đầu vào tách khỏi mức tự chọn. Kiểm tra điều kiện mở chặng và chuyển cấp. |
| 1.2.2 | [US-06 · #16](https://github.com/X181125/AstraLingo_App/issues/16) | Học liệu, chú thích và điểm Đọc, Nghe | Chấm theo đề đã giao, kiểm tra cách ly ghi chú và mốc phát audio. Loại bài riêng tư khỏi gợi ý. |
| 1.2.3 | [US-07 · #17](https://github.com/X181125/AstraLingo_App/issues/17) | Nộp Viết, Nói và xử lý khi AI lỗi | Tách tải bản ghi và nộp. Lỗi AI giữ bài gốc. Chrome dùng micro giả, còn cần video từ điện thoại. |
| 1.2.4 | [US-08 · #18](https://github.com/X181125/AstraLingo_App/issues/18) | Phiếu chấm, quyền nghe và công bố | Phiếu nháp 78 ẩn với học viên. Kết quả 82 đã công bố hiển thị đúng lượt. Lưu phiên bản cũ trả 409. |
| 1.2.5 | [US-09 · #19](https://github.com/X181125/AstraLingo_App/issues/19) | SAT và Mini Quiz theo đề đã giao | Đề SAT có hai module. Mini Quiz thử lỗi nguồn, dự phòng cùng chủ đề và cả hai nguồn đều thiếu. |
| 1.2.6 | [US-10 · #20](https://github.com/X181125/AstraLingo_App/issues/20) | Từ điển và lịch ôn theo học viên | Explorer có kết quả khi truy vấn rỗng. Ở hộp 1, lịch thử trong UTC lần lượt là 0, 1, 4, 12 ngày. |

Phạm vi có **6 story, 24 tiêu chí**, gồm 3 P0 và 3 P1. Tại lần lập báo cáo, cả 6 issue còn mở. Các số đo kỹ thuật thuộc bản tích hợp chung trong [PR #24](https://github.com/X181125/AstraLingo_App/pull/24). Chưa có bản phát hành riêng cho sprint này.

## 2. Sáu con số

| Chỉ số theo mẫu SE358 | Dữ liệu xác minh được | Cách bổ sung |
|---|---|---|
| Velocity | 0/6 issue đã đóng trên GitHub | Chốt story đã được duyệt ở cuối sprint. Chưa có ước lượng giờ hoặc điểm story |
| Cycle time trung bình | Chưa có thời điểm kết thúc | Lấy thời gian vào trạng thái làm đến khi được chấp nhận của từng story |
| Sai số ước lượng | Thiếu giờ dự kiến và giờ thực tế | So chênh lệch với dự kiến theo từng mã WBS |
| Tỷ lệ PR được chấp nhận lần đầu | PR #24 gộp nhiều story và đang mở | Ghi kết quả vòng review đầu tiên cho từng PR đủ điều kiện |
| Tỷ trọng thẩm định | Chưa có nhật ký giờ review | Chia tổng giờ thẩm định cho tổng giờ thực hiện |
| Chi phí token | Chưa có dữ liệu tính phí theo sprint | Đối soát thống kê sử dụng theo kỳ với các gói việc |

Sprint này có thêm hai story và tám tiêu chí so với Sprint 1. Chưa có số giờ để suy ra thay đổi năng suất.

## 3. Quyết định và sự cố

Bấm phát rồi dừng nhanh trên web có thể làm gián đoạn lần phát đang chờ. Commit [18cce84](https://github.com/X181125/AstraLingo_App/commit/18cce84) tách nghe thử theo nền tảng. Khi rời màn, cần kiểm tra player cũ đã dừng.

Giữ bản chụp đề thi và kiểm tra phiên bản trước khi ghi đáp án hoặc công bố điểm. Tách bài học viên khỏi phân tích AI nội bộ và phiếu công bố. [ADR 02](../docs/architecture/ADR/002-submissions.md) giải thích cách xử lý hai lượt lưu cạnh tranh.

## 4. Retro ba dòng

- Giữ bài kiểm tra xuyên hai vai trò để phát hiện rò rỉ điểm nháp.
- Dừng dùng điểm hiển thị ở portal làm bằng chứng học viên đã nhận kết quả.
- Ghi hình trên thiết bị thật và đối chiếu mã lượt cùng audio ở hai giao diện.

## Phần bổ sung về lịch biểu và đường găng

Các issue #15–#20 dựa trên #11. Nên chạy kiểm tra #17 và #18 liền nhau vì cùng một lượt nộp đi qua hai cổng. Đây là cách tổ chức kiểm thử, không thêm phụ thuộc mới trên GitHub. Milestone chưa đặt hạn. Chỉ có thể xác định thứ tự phụ thuộc, chưa đủ thời lượng từng gói để tính ngày kết thúc hay độ trễ cho phép.
