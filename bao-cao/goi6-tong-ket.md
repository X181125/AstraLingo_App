# Tổng kết kỹ thuật trước khi duyệt PR #24

## 1. Kết quả và bài học

[WBS](../WBS.md) ánh xạ 13 story và 52 AC vào ba sprint. [Báo cáo kiểm thử](../docs/testing/TEST_REPORT.md) tách kết quả backend, mobile, web và thiết bị. Bộ OpenAPI đã bổ sung 267 thao tác và bao phủ 309 cặp mobile. [API contract](../API_CONTRACT.md) còn phân biệt các thao tác riêng của AstraLingo. Phản hồi mẫu được đối chiếu bằng schema và test nghiệp vụ.

Các giới hạn chính là chưa có kiểm chứng micro trên máy thật, chưa có đo đạc với tài khoản dịch vụ thật và chưa có quyết định nghiệm thu 13 issue. Báo cáo này ghi nhận trạng thái nhánh đang duyệt.

## 2. So sánh cách làm tuần tự và thích ứng

Các bước dựng, migration và seed cần thứ tự ổn định để so dữ liệu. Việc chia UI, nghiệp vụ và tích hợp có thể triển khai song song sau mốc gốc. Ca phát rồi dừng trên web cho thấy cần kiểm tra lại sau khi tách trình phát. Nếu đợi đến cuối để chạy xuyên hai vai trò, nhóm khó khoanh vùng lỗi theo mã lượt.

## 3. Cách dùng trợ lý lập trình

Trợ lý đối chiếu issue, đọc handler và kiểm thử, viết mô tả schema và sinh tài liệu. Việc kiểm chứng dùng danh sách route, phản hồi JSON thực trên PostgreSQL thử và CI. Các quyết định về tiêu chí cần người dùng, khóa thật hoặc thiết bị đích vẫn cần người có trách nhiệm xác nhận. Không suy ra chi phí hoặc thời lượng từ số dòng thay đổi.

## 4. Review chéo

Dùng [phiếu review](review-cheo.md) cho một người khác chạy từ bản clone sạch. Ghi mã AC, SHA, kết quả và đường dẫn bằng chứng vào PR. Phiếu chưa có chữ ký nghiệm thu. Điểm dễ bỏ sót nhất là dùng nhầm ID số và chuỗi, nhận điểm nháp khi tải lại và đồng nhất số đường dẫn với độ phủ hành vi.

## 5. Phân công và truyền thông

Ma trận sau là đề xuất phân vai để duyệt, chưa gán tên cá nhân. R thực hiện, A quyết định, C được tham vấn và I nhận thông tin.

| Công việc | R | A | C | I |
|---|---|---|---|---|
| Đối chiếu API và dữ liệu | Người phụ trách backend | Người duyệt kỹ thuật | Người phụ trách mobile | Nhóm học liệu |
| Kiểm chứng hai cổng và thiết bị | Người kiểm thử | Người duyệt sản phẩm | Giáo viên, học viên thử | Nhóm phát triển |
| Xác nhận bàn giao | Người tổng hợp hồ sơ | Chủ repo | Người review chéo | Nhóm dự án |

Dùng issue để theo dõi AC và [PR #24](https://github.com/X181125/AstraLingo_App/pull/24) để chốt phiên bản. Báo cáo [Sprint 1](goi3-sprint1.md), [Sprint 2](goi4-sprint2.md) và [Sprint 3](goi5-sprint3.md) lưu các bài học kỹ thuật. Thành viên tự bổ sung phản tỉnh cá nhân khi có bằng chứng và phân công thực tế.
