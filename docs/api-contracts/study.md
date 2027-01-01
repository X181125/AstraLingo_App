# Xếp lớp, lộ trình và bốn kỹ năng

[Placement](../../API_CONTRACT.md#api-placement) · [Journey](../../API_CONTRACT.md#api-journey) · [Study](../../API_CONTRACT.md#api-study) · [Thiết kế theo luồng](../architecture/SYSTEM_DESIGN.md)

## Từ đề đầu vào đến Home

| Bước | Thao tác | Điều app dùng tiếp |
|---|---|---|
| 1 | `GET /api/placement` | `version`, câu hỏi kèm mức, đề Viết, đề Nói và kết quả cũ nếu có |
| 2 | `POST /api/placement/submit` | Gửi cùng phiên bản đề, `answers` ánh xạ ID câu sang chỉ số lựa chọn từ 0, `writingText` 10–5000 ký tự và `audioId` nếu đã thu. Đọc `level` và trạng thái từng kỹ năng |
| 3 | `POST /api/placement/speaking` | Gửi `audioId` của chính học viên để bổ sung phần nói. Kiểm tra `speaking.attemptId` |
| 4 | `GET /api/me/courses` và `GET /api/journey` | Đọc `milestones`, `nextLesson`, `canAdvance` và `masteryScore` |
| 5 | `POST /api/journey/advance` | Gửi mức hiện tại, ví dụ `{"level":"A1"}`. Tải lại lộ trình nếu có 409 |

## Reading và Listening

Lấy `id` số của học liệu từ `GET /api/content-items/explore`. Với ví dụ Reading, giả sử bài có ID 12 và bộ câu hỏi ID 44.

1. `GET /api/reading-passages/12/assessments` trả các bộ được phép xem. Gửi `POST /api/reading-passages/12/attempts` cùng `{"assessmentId":44}`. Phản hồi 201 có `data.id` của lượt và câu hỏi đã bỏ đáp án đúng.
2. Giả sử lượt có ID 76, gửi `PATCH /api/reading-attempts/76/answers` với `{"answers":[{"questionId":1,"selectedOptionId":2}]}`. Dùng ID thật từ câu hỏi và lựa chọn, không dùng vị trí trong mảng.
3. `PATCH /api/reading-attempts/76/submit` dùng cùng cấu trúc hoặc đáp án đã lưu. Đọc `data.result.score`, `correctCount` và phản hồi từng câu. Đọc lại bằng `GET /api/reading-attempts/76`.
4. Với Listening, thay hai tài nguyên bằng `listening-audios` và `listening-attempts`. Lấy [bài liên quan](../../API_CONTRACT.md#api-listening-audios) theo mã audio và [phân tích điểm yếu](../../API_CONTRACT.md#api-listening-attempts) theo mã lượt.

## Nộp Writing và Speaking

Hai cách gọi sau cùng lưu về `StudyAttempt`. Chọn một cách để tạo lượt. Dùng hai lệnh tạo cho một bài có thể sinh hai nháp.

| Hành động | Nhóm tài nguyên tương thích | Nhóm Study |
|---|---|---|
| Mở nháp | `POST /api/writing-prompts/12/submissions` với `{"originalText":"My draft."}` | `POST /api/study/lessons/english-first-steps-4/submission` với `{"text":"My draft.","submit":false}` |
| Đọc mã trả về | Ví dụ `data.id=61`, `data.attemptId="attempt_A"` | Ví dụ `data.id="attempt_A"`, `data.publicId=61` |
| Sửa hoặc nộp | `PATCH /api/writing-submissions/61` rồi `PATCH /api/writing-submissions/61/submit` | Gửi lại vào URL của bài, kèm `{"attemptId":"attempt_A","text":"My final draft.","submit":true}` |
| Nhận điểm | Dùng mã chuỗi `attempt_A` ở `GET /api/writing/results/attempt_A` sau công bố | Cùng mã lượt được dùng trong [cổng giáo viên](admin.md) |

Với Speaking, gửi `POST /api/study/audio` trước với `mimeType` và `data` dạng base64. Chuyển `data.id` nhận về thành trường `audioId` trong bài nộp. Chỉ tải âm thanh lên chưa đưa bài vào hàng chấm. Nếu đã nộp mà còn sửa nháp, tải lại sau 409. Phản hồi AI của học viên và phiếu giáo viên là hai nguồn riêng.

[Xem test học liệu, nộp bài và phân quyền](../../backend/test/api.test.ts).
