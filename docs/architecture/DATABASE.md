# PostgreSQL và Prisma

[Schema Prisma](../../backend/prisma/schema.prisma) là nguồn đối chiếu kiểu, khóa ngoại, chỉ mục và hành vi khi xóa. Tại lần rà soát có 29 model và [14 migration](../../backend/prisma/migrations). Bảng dưới liệt kê khóa chính và ràng buộc duy nhất bổ sung. Dấu gạch ngang nghĩa là không có unique bổ sung.

## Quan hệ chính

```mermaid
erDiagram
  User ||--o{ Enrollment : joins
  Course ||--o{ Enrollment : includes
  Course ||--o{ ContentItem : groups
  ContentItem ||--o{ StudyAttempt : receives
  User ||--o{ StudyAttempt : submits
  StudyAttempt ||--o| TeacherReview : graded
  StudyAttempt ||--o| AdminAiReview : analyzed
  ContentItem ||--o{ LessonAssessment : tests
  LessonAssessment ||--o{ AssessmentRun : snapshots
  User ||--o{ ExamAttempt : takes
  User ||--o{ Deck : owns
  Deck ||--o{ Card : contains
  Card ||--o{ CardReview : scheduled
  User ||--o{ CardReview : studies
  StudyAttempt ||--o{ SpeechClip : links
  StudyMedia o|--o{ SpeechClip : provides
```

## Từ điển bảng

| Model | Khóa chính | Duy nhất bổ sung | Vai trò |
|---|---|---|---|
| `User` | `id` | `email` | Hồ sơ, vai trò, mức học và phiên bản JWT |
| `PasswordReset` | `id` | `userId` | Mã đặt lại mật khẩu và số lần thử |
| `Category` | `id` | `publicId` | Danh mục nội dung |
| `Course` | `id` | — | Thông tin khóa học tiếng Anh |
| `ContentItem` | `id` | `publicId` | Bài học và dữ liệu luyện tập |
| `Enrollment` | `userId, courseId` | — | Ghi danh duy nhất theo tài khoản và khóa |
| `StudyAttempt` | `id` | `publicId` | Lượt học, bài nộp, trạng thái, phản hồi và điểm |
| `AdminAiReview` | `attemptId` | — | Phân tích dành riêng cho giáo viên |
| `TeacherReview` | `attemptId` | — | Phiếu chấm kèm phiên bản và thời điểm công bố |
| `PlacementResult` | `userId` | `writingAttemptId`, `speakingAttemptId` | Kết quả đầu vào theo học viên và mã hai lượt Nói, Viết |
| `Annotation` | `id` | `publicId` | Chú thích cá nhân trên học liệu |
| `SavedWord` | `userId, word` | — | Từ đã lưu của tài khoản |
| `ContentReport` | `userId, lessonId` | — | Báo cáo học liệu |
| `Deck` | `id` | `publicId` | Bộ thẻ và chủ sở hữu |
| `Card` | `id` | `publicId` | Thẻ thuộc một bộ |
| `CardReview` | `userId, cardId` | — | Lịch ôn từng thẻ theo người dùng |
| `StudyDay` | `userId, day` | — | Ngày có hoạt động học |
| `QuizAttempt` | `id` | — | Lượt quiz gắn với luyện tập |
| `StudyMedia` | `id` | — | Siêu dữ liệu, byte hoặc khóa đối tượng của audio |
| `RefreshSession` | `digest` | — | Phiên đổi JWT được định danh bằng digest |
| `SocialIdentity` | `provider, subject` | — | Liên kết danh tính ngoài với tài khoản |
| `SocialFlow` | `id` | — | Trạng thái trao đổi OAuth |
| `ExamAttempt` | `id` | `openKey` | Đề đã giao, hạn, câu trả lời và phiên bản |
| `LessonAssessment` | `id` | — | Bộ câu hỏi gắn bài |
| `AssessmentRun` | `id` | — | Lượt làm theo bộ đề và bản chụp |
| `PassageWord` | `id` | `(userId,lessonId,word)` | Từ trong ngữ cảnh của bài |
| `SpeechClip` | `id` | `(attemptId,mediaId)` | Bản ghi liên kết với lượt nói |
| `SpeechSegment` | `id` | — | Phân đoạn transcript hoặc nhận xét |
| `AiRequest` | `id` | — | Thông tin vận hành của yêu cầu AI |

## Các ràng buộc cần giữ

- API tương thích có thể đưa `publicId` ra ngoài dưới tên `id`. Luồng Study và giáo viên dùng ID chuỗi. Với bài nộp, lấy `attemptId` trên DTO để nối hai nhóm. [Ví dụ](../api-contracts/study.md).
- Một lượt có tối đa một phiếu giáo viên. Điều kiện ghi kiểm tra cả `revision` và `publishedAt`. Lấy lại phiên bản mới khi có 409. Báo cáo AI nội bộ và phiếu chấm là hai bản ghi khác nhau.
- Khóa `openKey` định danh lượt thi còn mở. Khi nộp, transaction ghi kết quả, giải phóng khóa và ghi nhận hoạt động. Truy vấn muộn phải dùng bản chụp của lượt.
- Mã bài A1 cũ tiếp tục tham gia lộ trình. Không đổi ID khóa, bài, tài khoản hoặc lịch ôn khi chạy seed lặp.

## Nâng cấp và hoàn tác

Job `migrate` chạy `prisma migrate deploy` rồi seed trước khi backend sẵn sàng. [Test nâng cấp](../../backend/test/upgrade.test.ts) dựng dữ liệu V2.0 tổng hợp từ 11 migration, áp dụng ba migration còn lại và so theo khóa. [Biên bản dữ liệu](../REFACTOR.md#quyết-định-về-mã-và-dữ-liệu) ghi các giá trị đối chiếu. Đợt refactor này giữ nguyên schema. Có thể trở lại image của SHA gốc và giữ nguyên volume, không cần reset dữ liệu.
