# Sprint 3 – Infrastructure & Delivery

[Milestone 3](https://github.com/X181125/AstraLingo_App/milestone/3) · [WBS 1.3](../WBS.md) · [Hồ sơ theo từng AC](../docs/sprints/sprint-03.md) · [Kết quả kiểm thử](../docs/testing/TEST_REPORT.md)

## 1. Cam kết và thực tế

US-11 đến US-13. Rà tích hợp, bảo toàn dữ liệu, kiểm thử hồi quy và bàn giao.

| WBS | Story | Sản phẩm dự kiến | Đối chiếu trên nhánh PR |
|---|---|---|---|
| 1.3.1 | [US-11 · #21](https://github.com/X181125/AstraLingo_App/issues/21) | Cấu hình và kiểm soát dịch vụ ngoài | Kiểm tra chọn AI, timeout, OAuth, SMTP và bucket bằng mô phỏng. Chưa đo với dịch vụ thật. |
| 1.3.2 | [US-12 · #22](https://github.com/X181125/AstraLingo_App/issues/22) | Kiểm chứng migration và bảo toàn dữ liệu | Thử đường nâng cấp 11 + 3 migration bằng dữ liệu tổng hợp và seed lặp. Đối chiếu theo ID sau kết nối lại. |
| 1.3.3 | [US-13 · #23](https://github.com/X181125/AstraLingo_App/issues/23) | Hợp đồng, CI và hồ sơ bàn giao | Bổ sung 267 thao tác vào OpenAPI. Đối chiếu 309/309 cặp mobile, kiểm tra tài liệu tự sinh trong CI và bổ sung hồ sơ nghiệm thu. |

Phạm vi có **3 story, 12 tiêu chí**, gồm 2 P0 và 1 P1. Tại lần lập báo cáo, cả 3 issue còn mở. Các số đo kỹ thuật thuộc bản tích hợp chung trong [PR #24](https://github.com/X181125/AstraLingo_App/pull/24). Chưa có bản phát hành riêng cho sprint này.

## 2. Sáu con số

| Chỉ số theo mẫu SE358 | Dữ liệu xác minh được | Cách bổ sung |
|---|---|---|
| Velocity | 0/3 issue đã đóng trên GitHub | Chốt story đã được duyệt ở cuối sprint. Chưa có ước lượng giờ hoặc điểm story |
| Cycle time trung bình | Chưa có thời điểm kết thúc | Lấy thời gian vào trạng thái làm đến khi được chấp nhận của từng story |
| Sai số ước lượng | Thiếu giờ dự kiến và giờ thực tế | So chênh lệch với dự kiến theo từng mã WBS |
| Tỷ lệ PR được chấp nhận lần đầu | PR #24 gộp nhiều story và đang mở | Ghi kết quả vòng review đầu tiên cho từng PR đủ điều kiện |
| Tỷ trọng thẩm định | Chưa có nhật ký giờ review | Chia tổng giờ thẩm định cho tổng giờ thực hiện |
| Chi phí token | Chưa có dữ liệu tính phí theo sprint | Đối soát thống kê sử dụng theo kỳ với các gói việc |

Sprint này có ít hơn Sprint 2 ba story. Riêng #23 cần bằng chứng của cả ba sprint nên số story chưa phản ánh khối lượng review.

## 3. Quyết định và sự cố

Bản trước đã có handler cho 309 cặp mobile nhưng chỉ 42 cặp khớp tài liệu OpenAPI. Mở rộng 267 mô tả và dùng một nguồn để tạo danh mục, so khớp cả đường dẫn có tham số enum.

Giữ schema và migration hiện có. Dùng dữ liệu tổng hợp để thử nâng cấp và kiểm tra lịch ôn, điểm A1, âm thanh sau khởi động lại. [ADR 03](../docs/architecture/ADR/003-contracts.md) nêu phạm vi kiểm tra hợp đồng.

## 4. Retro ba dòng

- Giữ kiểm tra tự động cho manifest và tài liệu trong cùng workflow.
- Dừng suy ra toàn bộ quyền và payload đều đúng chỉ từ số đường dẫn khớp.
- Thử SMTP, OAuth, AI và bucket riêng trên môi trường tích hợp. Gắn kết quả đã che thông tin nhạy cảm vào PR.

## Phần bổ sung về lịch biểu và đường găng

#21 và #22 cùng cần #11. #23 nhận đầu vào từ tất cả issue #12–#22. Review hồ sơ và quyết định đóng issue là bước của nhóm sau khi đã xem bằng chứng. Milestone chưa đặt hạn. Chỉ có thể xác định thứ tự phụ thuộc, chưa đủ thời lượng từng gói để tính ngày kết thúc hay độ trễ cho phép.
