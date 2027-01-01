# Cổng giáo viên và phiếu chấm

[Tra cứu API quản trị](../../API_CONTRACT.md#api-admin) · [Máy chủ portal](../../admin-portal/server.mjs) · [Xử lý phiếu](../../backend/src/admin/writing-reviews.ts) · [Kiểm thử hai vai](../../scripts/review-regression.mjs)

## Đường đi của yêu cầu

Cổng mặc định `http://127.0.0.1:18089` dùng `POST /portal-api/session/login`. Máy chủ portal xin phiên từ Express, kiểm tra ADMIN và đặt cookie HttpOnly theo đường dẫn `/portal-api`. Trình duyệt gọi `/portal-api/admin/...`. Portal chỉ chuyển tiếp các tuyến được phép tới `/api/admin/...` kèm JWT. Các ví dụ tiếp theo ghi đường dẫn của Express. Khi thử trực tiếp bằng Postman, dùng JWT của tài khoản ADMIN.

1. `GET /api/admin/learners?skill=SPEAKING&page=1` tìm học viên. `GET /api/admin/learners/user_A?skill=SPEAKING` trả hồ sơ, khóa học, số lượng và các lượt theo kỹ năng. Chọn `items[].id` của lượt, không dùng mã học viên để chấm.
2. Hoặc đọc hàng chấm `GET /api/admin/writing?status=pending`. Chọn `status=published` để xem bài đã trả. Đọc `GET /api/admin/writing/attempt_A` hoặc `GET /api/admin/speaking/attempt_A` trước khi sửa.
3. Với bài nói đã nộp, `GET /api/admin/speaking/attempt_A/audio` trả byte audio. `POST /api/admin/speaking/attempt_A/transcript` trả văn bản và các đoạn có mốc thời gian. `POST /api/admin/speaking/attempt_A/ai-feedback` và `POST /api/admin/writing/attempt_A/ai-feedback` trả gợi ý nội bộ. Kết quả có thể được lấy từ phân tích đã lưu.

## Hai lần lưu cho một bài Writing thông thường

`PUT /api/admin/writing/attempt_A/review` với `revision=0` tạo phiếu đầu tiên.

```json
{"score":78,"comment":"Bổ sung một ví dụ cụ thể.","revision":0,"publish":false}
```

Lúc này `data.publishedAt` bằng null. Dùng phiên bản trả về để công bố. Ví dụ nếu backend vừa trả `revision=1`, gửi lại cùng URL.

```json
{"score":82,"comment":"Ví dụ rõ. Xem lại thì quá khứ ở câu cuối.","revision":1,"publish":true}
```

Điểm chính thức có `publishedAt`. Học viên đọc `GET /api/writing/results/attempt_A` để nhận `review.score` và nhận xét. Tương tự, Speaking dùng `/api/admin/speaking/:id/review` và `/api/speaking/results/:id`. Với bài đầu vào, phải thêm `placementBand` từ A1 đến B2 khi công bố. Bài luyện thường phải bỏ trường này.

- **403** xuất hiện khi tài khoản thiếu quyền quản trị.
- **404** có thể do nhầm lượt hoặc bài chưa nộp, hay học viên chưa có phiếu công bố.
- **409** nghĩa là phiếu đã thay đổi hoặc được gửi. Tải lại phiếu và đối chiếu trước khi sửa tiếp.
- **429, 502 hoặc 503** ở bước gọi AI cần kiểm tra giới hạn, phản hồi và cấu hình dịch vụ. Phân tích AI không tự công bố kết quả.
