# Online Exam và Mini Quiz

[Hợp đồng Exams](../../API_CONTRACT.md#api-exams) · [Handler](../../backend/src/exams/exams.ts) · [Nguồn đề](../../backend/src/exams/source.ts) · [Vòng đời](../../backend/src/exams/lifecycle.ts)

## Một lượt thi SAT

1. Đọc `GET /api/exams` và chọn `id` của đề. `GET /api/exams/sat-paper-9` cho biết thời lượng và số câu. Danh sách và chi tiết đề công khai, làm bài cần JWT.
2. Gửi `POST /api/exams/sat-paper-9/start`. Backend trả lượt đang mở nếu còn hạn. Lưu `data.id`, `revision`, `expiresAt`, `serverTime` và `answers`. Giá trị −1 biểu thị chưa trả lời. Đáp án đúng chưa xuất hiện.
3. Ví dụ với lượt `attempt_A`, gửi `PUT /api/exams/attempts/attempt_A/answers`. Dùng chỉ số câu và lựa chọn từ 0. Lấy revision từ phản hồi mới nhất.

```json
{"question":0,"choice":1,"revision":0}
```

4. Dùng bản trả về 200 để cập nhật client. Nếu phiên bản cũ, server giữ lựa chọn mới hơn và trả trạng thái hiện hành. Chỉ số ngoài phạm vi trả 400. `GET /api/exams/attempts/attempt_A` dùng khi mở lại.
5. `POST /api/exams/attempts/attempt_A/submit` chốt đáp án và trả `correct`, `submittedAt` cùng đáp án và giải thích từng câu. Chia số đúng cho số câu để trình bày kết quả thô. Đây chưa phải phép quy đổi điểm chuẩn SAT. `GET /api/exams/history` trả tối đa 100 lượt gần nhất.

## Các tình huống cần kiểm tra

- Server có thể tự chấm khi đọc lượt đã quá hạn. Một lần lưu sau hạn trả lượt đã chốt. Khi đã kết thúc, thao tác bắt đầu có thể tạo ID mới.
- Mini Quiz ưu tiên nguồn trực tuyến. Lỗi nguồn dùng bộ dự phòng cùng ID và bật `savedSet`. Thiếu cả hai nguồn trả 503. Xem [ca nguồn đề](../../backend/test/rules.test.ts).
- Tài khoản khác đọc lượt nhận 404. Mỗi lượt giữ đề tại lúc tạo. Đáp án nguồn thay đổi sau đó không làm thay đổi đề đã giao.
