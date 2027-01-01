# Thiết kế và luồng xử lý

[Kiến trúc tổng thể](../../ARCHITECTURE.md) · [Dữ liệu](DATABASE.md) · [Hợp đồng](../../API_CONTRACT.md) · [Quyết định](../../nhat-ky-quyet-dinh.md)

## 1. Ranh giới trước và sau refactor

| Điểm vào vẫn dùng | Trách nhiệm được tách | Cách kiểm tra |
|---|---|---|
| [app.ts](../../backend/src/app.ts) | [routes](../../backend/src/routes.ts), [errors](../../backend/src/errors.ts), [credentials](../../backend/src/account/credentials.ts), [OTP](../../backend/src/account/password-reset.ts) | So route đã mount, đăng nhập, OTP hết hạn và JWT sau đổi mật khẩu |
| [PracticeScreen](../../mobile/src/features/practice/PracticeScreen.tsx) | [Phiên luyện](../../mobile/src/features/practice/usePracticeSession.ts), [trình soạn](../../mobile/src/features/practice/SubmissionEditor.tsx), [lịch sử](../../mobile/src/features/practice/AttemptHistory.tsx) | Rời màn khi đang tải, quay về và kiểm tra đúng lượt |
| [AssessmentSetsScreen](../../mobile/src/features/practice/AssessmentSetsScreen.tsx) | [Điều phối lượt](../../mobile/src/features/practice/useAssessmentRun.ts), [soạn đề](../../mobile/src/features/practice/AssessmentEditor.tsx), [làm bài](../../mobile/src/features/practice/AssessmentAttempt.tsx) | Sửa học liệu sau khi giao và chấm theo bản chụp |
| [PracticeAudio](../../mobile/src/ui/PracticeAudio.tsx) | [Phát trên native](../../mobile/src/core/useRecordingPreview.ts), [phát trên web](../../mobile/src/core/useRecordingPreview.web.ts) | Thu, nghe, dừng nhanh và thu lại |
| [portal.js](../../admin-portal/public/portal.js) | [Gọi API](../../admin-portal/public/api.js), [phiếu chấm](../../admin-portal/public/review.js), [phát audio](../../admin-portal/public/player.js) | Chuyển học viên, thử gửi hai lần từ cùng revision |

## 2. Đăng nhập, xếp lớp và Home

1. Học viên gửi email, mật khẩu và khả năng làm mới phiên. Backend trả JWT, thông tin tài khoản và thông tin đổi phiên. Khi gặp 401, [API client](../../mobile/src/core/api-client.ts) giới hạn lần thử lại. [Hướng dẫn phiên](../api-contracts/auth.md) mô tả cách đổi token.
2. Nếu kiểm tra đầu vào, app lấy phiên bản đề rồi gửi đáp án cùng bài viết và bản ghi nếu có. [Bộ chấm](../../backend/src/progress/placement-bank.ts) duyệt A1 đến B2 theo thứ tự với ngưỡng 2/3 cho từng kỹ năng Đọc và Nghe. Dừng ở bậc đầu tiên chưa đạt. Cờ belowA1 phân biệt trường hợp chưa đạt A1.
3. [Xếp lớp](../../backend/src/progress/placement.ts) chọn bậc thấp nhất trong các kết quả đã có. Khi giáo viên công bố thêm bài Nói hoặc Viết, phiếu có thể cập nhật. Lựa chọn mức cá nhân đã tách khỏi phiếu được giữ lại.
4. Home dùng nhóm `/api/me` và `/api/journey`. [Journey](../../backend/src/progress/journey.ts) truy vấn bài công khai thuộc chương trình, lượt đạt và bài chờ chấm. [Milestones](../../backend/src/progress/milestones.ts) mở chặng sau nếu cả bốn kỹ năng đạt ít nhất 70. Điểm Nói và Viết lấy từ phiếu giáo viên đã công bố.

## 3. Nộp bài và trả điểm

```mermaid
sequenceDiagram
  participant L as Học viên
  participant A as Express
  participant D as PostgreSQL
  participant T as Cổng giáo viên
  opt Speaking
    L->>A: POST /api/study/audio
    A->>D: Ghi StudyMedia kèm chủ sở hữu
    A-->>L: audioId từ data.id
  end
  L->>A: POST /api/study/lessons/:id/submission
  A->>D: Tạo hoặc cập nhật DRAFT
  L->>A: Gửi attemptId, nội dung và submit=true
  A->>D: Chuyển SUBMITTED và lưu thời điểm
  T->>A: Đọc bài theo attemptId, kiểm tra ADMIN
  opt Giáo viên yêu cầu AI
    A->>D: Lưu AdminAiReview riêng
  end
  T->>A: PUT review, revision=0, publish=false
  A->>D: Lưu TeacherReview chưa công bố
  T->>A: PUT review, revision mới, publish=true
  alt Phiếu chưa thay đổi
    A->>D: Ghi publishedAt và tăng revision
    L->>A: GET /api/writing/results hoặc /api/speaking/results
    A-->>L: Điểm và nhận xét đã công bố
  else Đã gửi hoặc revision cũ
    A-->>T: 409, tải lại bài
  end
```

Nháp là tùy chọn. Nếu gửi ngay, API có thể tạo trực tiếp lượt đã nộp. Khi dùng Storage, dữ liệu nhị phân nằm ở bucket riêng và cơ sở dữ liệu chỉ giữ thông tin tham chiếu. Cần kiểm tra chủ sở hữu khi gắn audio vào bài, kể cả khi client đã tải file lên thành công.

## 4. Đề thi, học liệu và ôn tập

- Reading và Listening giữ `AssessmentRun.snapshot`. Khi nộp, backend chỉ ghi lượt hoàn tất một lần và tạo kết quả học tập. Xem [luồng kỹ năng](../api-contracts/study.md).
- SAT và Mini Quiz dùng `ExamAttempt`. Máy chủ giữ hạn nộp, phiên bản, đáp án và bản chụp. Đọc lượt quá hạn có thể hoàn thành lượt đó. [Luồng thi](../api-contracts/exams.md) phân biệt lưu sai phiên bản với lỗi chấm bài.
- Khi ôn, [review.ts](../../backend/src/vocabulary/review.ts) khóa thẻ đúng chủ, kiểm tra hạn và cập nhật lịch theo cặp người học và thẻ. [Từ điển và thẻ](../api-contracts/vocabulary.md) nêu hai định dạng yêu cầu.

## 5. Cách ly lỗi

Mã nghiệp vụ kiểm tra quyền kể cả khi request đến từ portal. Không đưa khóa dịch vụ vào cấu hình Expo. Phản hồi AI sai định dạng hoặc lỗi nhà cung cấp không được biến thành điểm công bố. Nhật ký `AiRequest` dùng để theo dõi mô hình, tính năng, kết quả xử lý và thời gian. Xem [phạm vi mô phỏng](../testing/TEST_REPORT.md).
