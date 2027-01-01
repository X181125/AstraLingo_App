# AstraLingo · API contract

> Sinh từ [OpenAPI](backend/src/openapi.ts) và [các module hợp đồng](backend/src/contracts). Chạy `npm --prefix backend run docs:api` sau khi sửa nguồn. CI kiểm tra bằng `npm --prefix backend run docs:api -- --check`.

**345 thao tác OpenAPI** tạo ra **373 cặp phương thức và đường dẫn** sau khi tách các giá trị enum cố định. **309/309** cặp có ký hiệu **M** thuộc [danh sách tương thích mobile](backend/test/mobile-routes.json). Số còn lại bao gồm các luồng bổ sung của AstraLingo. Độ phủ này đo phương thức và đường dẫn. [Báo cáo kiểm thử](docs/testing/TEST_REPORT.md) ghi phạm vi đã chạy thực tế.

## Cách đọc

- Mở `GET /api/openapi.json` để nhập OpenAPI 3.1 vào Postman. Ví dụ trên Docker dùng `http://localhost:8080` cộng đường dẫn trong bảng. Gửi JSON trừ khi bảng ghi kiểu nội dung khác.
- Dùng `Authorization: Bearer <access-token>` cho JWT. API quản trị kiểm tra thêm vai trò ADMIN. Cổng giáo viên quản lý phiên riêng, xem hướng dẫn bên dưới.
- Thay `:id` theo thứ tự tham số path. `publicId` là số. Các mã chuỗi như `attemptId` thuộc ngữ cảnh riêng. Không dùng mã bài thay mã lượt.
- `?` là tùy chọn. `[T]` là mảng. `a..b` là khoảng giá trị số, độ dài chuỗi hoặc số phần tử. `=` chỉ giá trị mặc định. `object` và `JSON` cho phép dữ liệu mở. Xem [mô hình dữ liệu](#models) cho kiểu có tên.
- Khi bảng ghi `data T`, phản hồi là `{"success":true,"data":T}`. Các dạng khác ghi nguyên cấu trúc trả về, kể cả phân trang và tệp.
- Lỗi JSON dùng `{"error":{"status":400,"message":"…"}}`. Mã thường gặp gồm 400 sai dữ liệu, 401 thiếu phiên, 403 thiếu quyền, 404 không tìm thấy, 409 xung đột, 413 vượt dung lượng, 429 quá hạn mức và 502/503 khi dịch vụ phụ thuộc gặp lỗi. Bảng ghi lỗi của từng thao tác. Lỗi hạ tầng có thể phát sinh trước handler.

## Hướng dẫn theo luồng

- [Phiên, tài khoản và phân quyền](docs/api-contracts/auth.md)
- [Xếp lớp, lộ trình và bốn kỹ năng](docs/api-contracts/study.md)
- [Online Exam và Mini Quiz](docs/api-contracts/exams.md)
- [Từ điển và ôn thẻ](docs/api-contracts/vocabulary.md)
- [Chấm và công bố điểm](docs/api-contracts/admin.md)

## Tra cứu theo tài nguyên

[account (1)](#api-account) · [admin (12)](#api-admin) · [ai (5)](#api-ai) · [auth (8)](#api-auth) · [categories (1)](#api-categories) · [content-categories (2)](#api-content-categories) · [content-items (13)](#api-content-items) · [courses (3)](#api-courses) · [exams (8)](#api-exams) · [flashcard-decks (9)](#api-flashcard-decks) · [flashcard-progress (2)](#api-flashcard-progress) · [flashcards (8)](#api-flashcards) · [health (1)](#api-health) · [journey (2)](#api-journey) · [learn (6)](#api-learn) · [listening-annotations (6)](#api-listening-annotations) · [listening-assessments (11)](#api-listening-assessments) · [listening-attempts (20)](#api-listening-attempts) · [listening-audios (51)](#api-listening-audios) · [listening-question-options (2)](#api-listening-question-options) · [listening-questions (4)](#api-listening-questions) · [me (3)](#api-me) · [placement (3)](#api-placement) · [reading-annotations (2)](#api-reading-annotations) · [reading-assessments (4)](#api-reading-assessments) · [reading-attempts (3)](#api-reading-attempts) · [reading-passages (10)](#api-reading-passages) · [reading-saved-words (2)](#api-reading-saved-words) · [speaking (2)](#api-speaking) · [speaking-assessments (10)](#api-speaking-assessments) · [speaking-attempts (28)](#api-speaking-attempts) · [speaking-feedback-segments (3)](#api-speaking-feedback-segments) · [speaking-prompts (21)](#api-speaking-prompts) · [speaking-questions (4)](#api-speaking-questions) · [speaking-recordings (9)](#api-speaking-recordings) · [speaking-submissions (15)](#api-speaking-submissions) · [speaking-transcript-segments (3)](#api-speaking-transcript-segments) · [study (8)](#api-study) · [user-levels (1)](#api-user-levels) · [users (2)](#api-users) · [words (2)](#api-words) · [writing (2)](#api-writing) · [writing-prompts (27)](#api-writing-prompts) · [writing-submissions (34)](#api-writing-submissions)

## API account

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/account/progress`<br>JWT | Xem tiến độ và chuỗi ngày học | — | 200 data `object`<br>Lỗi 400, 401 |

## API admin

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/admin/learners/:id`<br>JWT · ADMIN | Hồ sơ và các lượt đã nộp của học viên | path `id: string`<br>query `page?: integer 1..10000 = 1`<br>query `skill?: WRITING / SPEAKING` | 200 data `{user: {id: string, name: string, email: string, level: string, createdAt: string(date-time)}, hasMore: boolean, counts: {WRITING: integer, SPEAKING: integer}, enrollments: [{createdAt: string(date-time), id: string, title: string, level: string, skills: [WRITING / SPEAKING]}], items: [{id: string, submittedAt: string(date-time), lesson: {title: string}, score: number hoặc null, writingReview?: {score: integer 0..100, revision: integer, publishedAt: string(date-time) hoặc null} hoặc null, speakingReview?: {score: integer 0..100, revision: integer, publishedAt: string(date-time) hoặc null} hoặc null, aiScore?: number}]}`<br>Lỗi 400, 401, 403, 404 |
| `GET /api/admin/learners`<br>JWT · ADMIN | Giáo viên lọc học viên | query `q?: string 0..120`<br>query `page?: integer 1..10000 = 1`<br>query `skill?: WRITING / SPEAKING` | 200 data `{items: [{id: string, name: string, email: string, level: string, createdAt: string(date-time), writingCount: integer, speakingCount: integer}], total: integer, hasMore: boolean}`<br>Lỗi 400, 401, 403 |
| `GET /api/admin/speaking/:id/audio`<br>JWT · ADMIN | Giáo viên nghe bản ghi đã nộp | path `id: string` | 200 `audio/*` `string(binary)`<br>Lỗi 400, 401, 403, 404, 502, 503 |
| `GET /api/admin/speaking/:id`<br>JWT · ADMIN | Bài Speaking và đánh giá nội bộ | path `id: string` | 200 data `{id: string, userId: string, submittedAt: string(date-time), studentName: string, isPlacement: boolean, aiFeedback: SkillFeedback hoặc null, review: TeacherReview hoặc null, available: boolean, gemini: boolean, provider: string hoặc null, lessonTitle: string, hasAudio: boolean, transcript: Transcript, notes: [JSON], assignment?: string hoặc null}`<br>Lỗi 400, 401, 403, 404 |
| `GET /api/admin/speaking`<br>JWT · ADMIN | Hàng chấm Speaking | query `page?: integer 1..10000 = 1`<br>query `status?: pending / published` | 200 data `{items: [{id: string, publicId: integer 1..2147483647, lesson: {id: string, title: string}, submittedAt: string(date-time), userId: string, studentName: string, reviewState: PENDING / DRAFT / PUBLISHED}], hasMore: boolean}`<br>Lỗi 400, 401, 403 |
| `GET /api/admin/writing/:id`<br>JWT · ADMIN | Bài Writing và đánh giá nội bộ | path `id: string` | 200 data `{id: string, userId: string, submittedAt: string(date-time), studentName: string, isPlacement: boolean, aiFeedback: SkillFeedback hoặc null, review: TeacherReview hoặc null, available: boolean, gemini: boolean, provider: string hoặc null, publicId: integer 1..2147483647, lesson: {id: string, title: string}, text: string, assignment?: string}`<br>Lỗi 400, 401, 403, 404 |
| `GET /api/admin/writing`<br>JWT · ADMIN | Hàng chấm Writing | query `page?: integer 1..10000 = 1`<br>query `status?: pending / published` | 200 data `{items: [{id: string, publicId: integer 1..2147483647, lesson: {id: string, title: string}, submittedAt: string(date-time), userId: string, studentName: string, reviewState: PENDING / DRAFT / PUBLISHED}], hasMore: boolean}`<br>Lỗi 400, 401, 403 |
| `POST /api/admin/speaking/:id/ai-feedback`<br>JWT · ADMIN | Lấy nhận xét AI cho bài Speaking<br>Phân tích nội bộ. Trả lại bản đã có nếu đã xử lý. | path `id: string` | 200 data `{aiFeedback: SkillFeedback}`<br>Lỗi 400, 401, 403, 404, 429, 502, 503 |
| `POST /api/admin/speaking/:id/transcript`<br>JWT · ADMIN | Chuyển bài nói thành văn bản theo mốc thời gian<br>Phân tích nội bộ. Trả lại bản đã có nếu đã xử lý. | path `id: string` | 200 data `{transcript: Transcript}`<br>Lỗi 400, 401, 403, 404, 429, 502, 503 |
| `POST /api/admin/writing/:id/ai-feedback`<br>JWT · ADMIN | Lấy nhận xét AI cho bài Writing<br>Phân tích nội bộ. Trả lại bản đã có nếu đã xử lý. | path `id: string` | 200 data `{aiFeedback: SkillFeedback}`<br>Lỗi 400, 401, 403, 404, 429, 502, 503 |
| `PUT /api/admin/speaking/:id/review`<br>JWT · ADMIN | Lưu nháp hoặc công bố phiếu Speaking<br>Dùng revision 0 khi tạo. Chỉ bài đầu vào mới cho phép placementBand và bắt buộc chọn khi công bố. | path `id: string`<br>body `{score: integer 0..100, comment: string 1..4000, revision: integer 0..1000000000, criteria?: [{name: string 1..120, score: integer 0..100, comment: string 0..500}] ..8, suggestedText?: string 0..15000, placementBand?: A1 / A2 / B1 / B2, publish?: boolean = false}` | 200 data `TeacherReview`<br>Lỗi 400, 401, 403, 404, 409 |
| `PUT /api/admin/writing/:id/review`<br>JWT · ADMIN | Lưu nháp hoặc công bố phiếu Writing<br>Dùng revision 0 khi tạo. Chỉ bài đầu vào mới cho phép placementBand và bắt buộc chọn khi công bố. | path `id: string`<br>body `{score: integer 0..100, comment: string 1..4000, revision: integer 0..1000000000, criteria?: [{name: string 1..120, score: integer 0..100, comment: string 0..500}] ..8, suggestedText?: string 0..15000, placementBand?: A1 / A2 / B1 / B2, publish?: boolean = false}` | 200 data `TeacherReview`<br>Lỗi 400, 401, 403, 404, 409 |

## API ai

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `POST /api/ai/explain-sentence`<br>JWT · M | Giải thích câu bằng tiếng Việt<br>Gửi một trong ba trường. Thứ tự ưu tiên là word, sentence, text. | body `{word: string 1..1500} hoặc {sentence: string 1..1500} hoặc {text: string 1..1500}` | 200 data `TutorReply`<br>Lỗi 400, 401, 429, 502, 503 |
| `POST /api/ai/explain`<br>JWT · M | Tra nghĩa từ và ví dụ bằng AI<br>Gửi một trong ba trường. Thứ tự ưu tiên là word, sentence, text. | body `{word: string 1..1500} hoặc {sentence: string 1..1500} hoặc {text: string 1..1500}` | 200 data `{word: string, phonetic: string hoặc null, translation: string, definition: string, example: string}`<br>Lỗi 400, 401, 429, 502, 503 |
| `POST /api/ai/generate-flashcards`<br>JWT · M | Tạo và tùy chọn lưu thẻ từ văn bản hoặc chủ đề<br>text ưu tiên hơn topic. Chỉ lưu khi saveToDeck bật. Nếu gửi deckId, bộ thẻ phải thuộc tài khoản. | body `{text?: string 1..1500, topic?: string 1..1500, count?: integer 1..12 = 8, saveToDeck?: boolean = false, deckId?: integer 1..2147483647, deckTitle?: string 2..100, deckDescription?: string 0..500, deckIsPublic?: boolean = false, dedupeInDeck?: boolean = true} (cần text hoặc cần topic)` | 200 data `{deckId: integer 1..2147483647 hoặc null, created: integer, skipped: integer, skippedReasons: [{word: string, reason: string}], items: [{word: string, translation: string, definition: string}] ..12}`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/ai/translate`<br>JWT · M | Dịch sang tiếng Việt<br>Gửi một trong ba trường. Thứ tự ưu tiên là word, sentence, text. | body `{word: string 1..1500} hoặc {sentence: string 1..1500} hoặc {text: string 1..1500}` | 200 data `{original: string, translated: string, nativeLang: "vi"}`<br>Lỗi 400, 401, 429, 502, 503 |
| `POST /api/ai/visual-vocabulary`<br>JWT · M | Nhận dạng từ vựng trong ảnh JPEG | body `{image: string}` | 200 data `{items: [object]}`<br>Lỗi 400, 401, 429, 502, 503 |

## API auth

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/auth/me`<br>JWT | Hồ sơ của phiên đăng nhập hiện tại | — | 200 data `Account`<br>Lỗi 400, 401 |
| `GET /api/auth/social/providers`<br>Công khai | Các nhà cung cấp OAuth đang bật | — | 200 data `[string]`<br>Lỗi 400 |
| `POST /api/auth/forgot-password`<br>Công khai | Yêu cầu mã đặt lại mật khẩu | body `{email: string(email)}` | 200 data `{message: string}`<br>Lỗi 400, 429 |
| `POST /api/auth/login`<br>Công khai · M | Đăng nhập | body `{email: string(email), password: string(password), supportsRefresh?: boolean = false}` | 200 data `Session`<br>Lỗi 400, 401, 429 |
| `POST /api/auth/logout`<br>Công khai | Thu hồi phiên làm mới | body `{refreshToken: string}` | 200 data `{signedOut: true}`<br>Lỗi 400 |
| `POST /api/auth/refresh`<br>Công khai | Làm mới phiên và thay refresh token | body `{refreshToken: string}` | 200 data `Session`<br>Lỗi 400, 401, 429 |
| `POST /api/auth/register`<br>Công khai · M | Đăng ký<br>Tên lấy từ name hoặc fullName. Mật khẩu tối đa 72 byte UTF-8. | body `{email: string(email), password: string 8.., name?: string 2..60, fullName?: string 2..60, supportsRefresh?: boolean} (cần name hoặc cần fullName)` | 201 data `Session`<br>Lỗi 400, 409, 429 |
| `POST /api/auth/reset-password`<br>Công khai | Đặt lại mật khẩu bằng mã xác nhận | body `{email: string(email), code: string ~ ^[0-9]{6}$, password: string 8..}` | 200 data `{message: string}`<br>Lỗi 400, 429 |

## API categories

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/categories`<br>Công khai | Danh mục khóa học | — | 200 data `[object]`<br>Lỗi 400 |

## API content-categories

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/content-categories/:id`<br>Công khai · M | Đọc một chủ đề tiếng Anh | path `publicId: integer 1..2147483647` | 200 data `Topic`<br>Lỗi 400, 404 |
| `GET /api/content-categories`<br>Công khai · M | Liệt kê chủ đề có khóa tiếng Anh<br>Bỏ qua type hoặc gửi TOPIC. Loại khác trả danh sách rỗng. | query `type?: string` | 200 data `[Topic]`<br>Lỗi 400 |

## API content-items

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `DELETE /api/content-items/:id`<br>JWT · M | Lưu trữ bài bằng trạng thái ARCHIVED<br>Chỉ tác giả. Dùng ID số của học liệu. | path `publicId: integer 1..2147483647` | 200 data `ContentItem`<br>Lỗi 400, 401, 404 |
| `GET /api/content-items/:id`<br>JWT · M | Xem nội dung bài học<br>Bài của mình hoặc bài công khai. | path `publicId: integer 1..2147483647`<br>query `includeDetail?: boolean = true` | 200 data `ContentItem`<br>Lỗi 400, 401, 404 |
| `GET /api/content-items/explore`<br>Công khai · M | Khám phá học liệu đã công bố | query `page?: integer 1..100000 = 1`<br>query `limit?: integer 1..100 = 20`<br>query `contentType?: READING / LISTENING / SPEAKING / WRITING`<br>query `status?: DRAFT / PUBLISHED / ARCHIVED`<br>query `categoryId?: integer 1..2147483647`<br>query `levelId?: integer 1..6`<br>query `q?: string 0..120`<br>query `isPublic?: boolean`<br>query `includeDetail?: boolean` | 200 data `ContentPage`<br>Lỗi 400 |
| `GET /api/content-items/mine`<br>JWT · M | Lọc học liệu do mình tạo<br>Chỉ tác giả. Dùng ID số của học liệu. | query `page?: integer 1..100000 = 1`<br>query `limit?: integer 1..100 = 20`<br>query `contentType?: READING / LISTENING / SPEAKING / WRITING`<br>query `status?: DRAFT / PUBLISHED / ARCHIVED`<br>query `categoryId?: integer 1..2147483647`<br>query `levelId?: integer 1..6`<br>query `q?: string 0..120`<br>query `isPublic?: boolean`<br>query `includeDetail?: boolean` | 200 data `ContentPage`<br>Lỗi 400, 401 |
| `GET /api/content-items`<br>JWT · M | Lọc học liệu được phép xem<br>Bài của mình hoặc bài công khai. | query `page?: integer 1..100000 = 1`<br>query `limit?: integer 1..100 = 20`<br>query `contentType?: READING / LISTENING / SPEAKING / WRITING`<br>query `status?: DRAFT / PUBLISHED / ARCHIVED`<br>query `categoryId?: integer 1..2147483647`<br>query `levelId?: integer 1..6`<br>query `q?: string 0..120`<br>query `isPublic?: boolean`<br>query `includeDetail?: boolean` | 200 data `ContentPage`<br>Lỗi 400, 401 |
| `PATCH /api/content-items/:id/publish`<br>JWT · M | Công bố học liệu<br>Chỉ tác giả. Dùng ID số của học liệu. | path `publicId: integer 1..2147483647` | 200 data `ContentItem`<br>Lỗi 400, 401, 404 |
| `PATCH /api/content-items/:id/status`<br>JWT · M | Đặt trạng thái và chỉ công khai khi PUBLISHED<br>Chỉ tác giả. Dùng ID số của học liệu. | path `publicId: integer 1..2147483647`<br>body `{status: DRAFT / PUBLISHED / ARCHIVED}` | 200 data `ContentItem`<br>Lỗi 400, 401, 404 |
| `PATCH /api/content-items/:id/unpublish`<br>JWT · M | Chuyển bài về nháp<br>Chỉ tác giả. Dùng ID số của học liệu. | path `publicId: integer 1..2147483647` | 200 data `ContentItem`<br>Lỗi 400, 401, 404 |
| `POST /api/content-items/:id/duplicate`<br>JWT · M | Sao chép bài thành nháp riêng<br>Bài của mình hoặc bài công khai. | path `publicId: integer 1..2147483647` | 201 data `ContentItem`<br>Lỗi 400, 401, 404 |
| `POST /api/content-items/:id/report`<br>JWT · M | Gửi hoặc thay thế báo cáo vi phạm<br>Chỉ bài công khai của tác giả khác. | path `publicId: integer 1..2147483647`<br>body `{reason: string 2..100, description?: string 0..400}` | 200 data `{reported: true}`<br>Lỗi 400, 401, 404 |
| `POST /api/content-items/upload-audio`<br>JWT · M | Tải một tệp audio cho học liệu, tối đa 4 MiB | body `multipart/form-data` `{file: string(binary)}` | 201 data `{id: string, path: string, audioUrl: string, mimeType: audio/mp4 / audio/m4a / audio/x-m4a / audio/mpeg / audio/wav / audio/webm / audio/ogg, size: integer, originalName: string}`<br>Lỗi 400, 401, 413, 429, 502, 503 |
| `POST /api/content-items`<br>JWT · M | Tạo học liệu tiếng Anh<br>Trong detail, gửi plainText cho Đọc, transcript cho Nghe hoặc promptText cho Nói và Viết. Audio cần HTTPS hoặc đường dẫn bản ghi của mình. | body `{title: string 2..120, categoryId: integer 1..2147483647, levelId: integer 1..6, detail: ContentDetail, contentType: READING / LISTENING / SPEAKING / WRITING, description?: string 0..10000 hoặc null, estimatedCefr?: A1 / A2 / B1 / B2 / C1 / C2 hoặc null, difficultyScore?: number hoặc null, sourceLang?: en / vi, targetLang?: "en", status?: DRAFT / PUBLISHED / ARCHIVED, isPublic?: boolean}` | 201 data `ContentItem`<br>Lỗi 400, 401 |
| `PUT /api/content-items/:id`<br>JWT · M | Sửa một phần nội dung, giữ nguyên loại bài<br>Chỉ tác giả. Dùng ID số của học liệu. | path `publicId: integer 1..2147483647`<br>body `{title?: string 2..120, categoryId?: integer 1..2147483647, levelId?: integer 1..6, detail?: ContentDetail, description?: string 0..10000 hoặc null, estimatedCefr?: A1 / A2 / B1 / B2 / C1 / C2 hoặc null, difficultyScore?: number hoặc null, sourceLang?: en / vi, targetLang?: "en", status?: DRAFT / PUBLISHED / ARCHIVED, isPublic?: boolean}` | 200 data `ContentItem`<br>Lỗi 400, 401, 404 |

## API courses

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/courses/:id`<br>Công khai | Chi tiết khóa học | path `id: string` | 200 data `object`<br>Lỗi 400, 404 |
| `GET /api/courses`<br>Công khai | Tìm khóa học tiếng Anh | query `page?: integer 1.. = 1`<br>query `q?: string ..100`<br>query `category?: string`<br>query `level?: A1 / A2 / B1 / B2` | 200 data `{items: [object], total: integer, page: integer, hasMore: boolean}`<br>Lỗi 400 |
| `POST /api/courses/:id/enroll`<br>JWT | Ghi danh khóa học | path `id: string` | 200 data `object`<br>Lỗi 400, 401, 404 |

## API exams

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/exams/:id`<br>Công khai · M | Thông tin đề trước khi làm | path `id: string` | 200 data `ExamSummary`<br>Lỗi 400, 404 |
| `GET /api/exams/attempts/:id`<br>JWT · M | Tiếp tục lượt thi và chấm khi quá hạn | path `id: string` | 200 data `ExamAttempt`<br>Lỗi 400, 401, 404 |
| `GET /api/exams/audio/:id`<br>Công khai · M | Phát âm thanh của câu hỏi, dùng WAV cục bộ nếu nguồn MP3 lỗi<br>Dùng khóa từ recording.audio của câu hỏi. Khóa lạ trả 404 dạng văn bản. | path `id: string` | 200 `audio/mpeg` `string(binary)`<br>`audio/wav` `string(binary)`<br>Lỗi 400, 404 `text/plain` `string` |
| `GET /api/exams/history`<br>JWT · M | Lịch sử đề thi và Mini Quiz | — | 200 data `[{id: string, examId: string, title: string, correct: integer hoặc null, total: integer, startedAt: string(date-time)}]`<br>Lỗi 400, 401 |
| `GET /api/exams`<br>Công khai · M | Danh sách đề thi và quiz | — | 200 data `[ExamSummary]`<br>Lỗi 400 |
| `POST /api/exams/:id/start`<br>JWT · M | Bắt đầu hoặc mở lại lượt thi | path `id: string` | 200 data `ExamAttempt`<br>Lỗi 400, 401, 404, 503 |
| `POST /api/exams/attempts/:id/submit`<br>JWT · M | Nộp đề và nhận điểm | path `id: string` | 200 data `ExamAttempt`<br>Lỗi 400, 401, 404 |
| `PUT /api/exams/attempts/:id/answers`<br>JWT · M | Lưu đáp án. Nếu revision đã cũ, trả lại lượt hiện tại<br>Chỉ số câu hỏi và lựa chọn bắt đầu từ 0. Lấy revision từ lượt gần nhất. | path `id: string`<br>body `{question: integer, choice: integer, revision: integer}` | 200 data `ExamAttempt`<br>Lỗi 400, 401, 404 |

## API flashcard-decks

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `DELETE /api/flashcard-decks/:id`<br>JWT · M | Xóa bộ thẻ của mình<br>Chỉ chủ bộ thẻ. Sao chép bộ công khai trước khi sửa hoặc ôn. | path `publicId: integer 1..2147483647` | 200 data `{deleted: true}`<br>Lỗi 400, 401, 404 |
| `GET /api/flashcard-decks/:id`<br>JWT · M | Đọc thông tin bộ thẻ<br>Chỉ chủ bộ thẻ. Sao chép bộ công khai trước khi sửa hoặc ôn. | path `publicId: integer 1..2147483647` | 200 data `VocabularyDeck`<br>Lỗi 400, 401, 404 |
| `GET /api/flashcard-decks/explore/:id`<br>Công khai · M | Xem bộ công khai và toàn bộ thẻ | path `publicId: integer 1..2147483647` | 200 data `VocabularyDeck & {flashcardsCount: integer, flashcards: [VocabularyCard]}`<br>Lỗi 400, 404 |
| `GET /api/flashcard-decks/explore`<br>JWT · M | Tìm bộ thẻ công khai theo tiêu đề | query `page?: integer 1..100000 = 1`<br>query `limit?: integer 1..100 = 24`<br>query `q?: string 0..100` | 200 `{success: true, count: integer, page: integer, limit: integer, data: [VocabularyDeck & {flashcardsCount: integer, author: {id: string, fullName: string, avatarUrl: string hoặc null}}]}`<br>Lỗi 400, 401 |
| `GET /api/flashcard-decks`<br>JWT · M | Liệt kê bộ thẻ của mình | — | 200 `{success: true, count: integer, data: [VocabularyDeck]}`<br>Lỗi 400, 401 |
| `POST /api/flashcard-decks/:id/clone`<br>JWT · M | Chép thẻ công khai, tạo lịch ôn riêng | path `publicId: integer 1..2147483647`<br>body? `{title?: string 1..100, description?: string 0..500 hoặc null, makePrivate?: boolean = true}` | 201 data `{newDeck: VocabularyDeck, clonedCardCount: integer}`<br>Lỗi 400, 401, 404 |
| `POST /api/flashcard-decks`<br>JWT · M | Tạo bộ thẻ có ít nhất một ngôn ngữ tiếng Anh | body `{title: string 2..100, description?: string 0..500 hoặc null, sourceLang?: en / vi, targetLang?: en / vi, isPublic?: boolean}` | 201 data `VocabularyDeck`<br>Lỗi 400, 401 |
| `PUT /api/flashcard-decks/:id/public`<br>JWT · M | Đặt chế độ công khai của bộ thẻ<br>Chỉ chủ bộ thẻ. Sao chép bộ công khai trước khi sửa hoặc ôn. | path `publicId: integer 1..2147483647`<br>body `{isPublic: boolean}` | 200 data `VocabularyDeck`<br>Lỗi 400, 401, 404 |
| `PUT /api/flashcard-decks/:id`<br>JWT · M | Sửa bộ thẻ, giữ ít nhất một ngôn ngữ tiếng Anh<br>Chỉ chủ bộ thẻ. Sao chép bộ công khai trước khi sửa hoặc ôn. | path `publicId: integer 1..2147483647`<br>body `{description?: string 0..500 hoặc null, sourceLang?: en / vi, targetLang?: en / vi, isPublic?: boolean, title?: string 2..100}` | 200 data `VocabularyDeck`<br>Lỗi 400, 401, 404 |

## API flashcard-progress

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/flashcard-progress/deck/:id`<br>JWT · M | Lấy thẻ mới và thẻ đến hạn<br>Chỉ chủ bộ thẻ. Sao chép bộ công khai trước khi sửa hoặc ôn. | path `publicId: integer 1..2147483647` | 200 data `[{id: integer 1..2147483647, deckId: integer 1..2147483647, front: string, back: string, imageUrl: string hoặc null, example: string hoặc null, deck: {sourceLang: en / vi, targetLang: en / vi}, progress: [CardProgress]}]`<br>Lỗi 400, 401, 404 |
| `POST /api/flashcard-progress/answer`<br>JWT · M | Ghi nhận mức nhớ và tính lần ôn tới<br>Chỉ chủ bộ thẻ. Sao chép bộ công khai trước khi sửa hoặc ôn. Trả 409 nếu chưa đến hạn. | body `{cardId: integer 1..2147483647, quality: again / hard / good / easy}` | 200 data `CardProgress`<br>Lỗi 400, 401, 404, 409 |

## API flashcards

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `DELETE /api/flashcards/:id`<br>JWT · M | Xóa thẻ khỏi bộ<br>Chỉ chủ bộ thẻ. Sao chép bộ công khai trước khi sửa hoặc ôn. | path `publicId: integer 1..2147483647` | 200 data `{deleted: true}`<br>Lỗi 400, 401, 404 |
| `GET /api/flashcards/deck/:id/stats`<br>JWT · M | Thống kê tiến độ trong bộ đã chọn<br>Chỉ chủ bộ thẻ. Sao chép bộ công khai trước khi sửa hoặc ôn. | path `publicId: integer 1..2147483647` | 200 data `CardStats`<br>Lỗi 400, 401, 404 |
| `GET /api/flashcards/deck/:id`<br>JWT · M | Liệt kê thẻ trong bộ đã chọn<br>Chỉ chủ bộ thẻ. Sao chép bộ công khai trước khi sửa hoặc ôn. | path `publicId: integer 1..2147483647` | 200 `{success: true, count: integer, data: [VocabularyCard], sourceLang?: en / vi}`<br>Lỗi 400, 401, 404 |
| `GET /api/flashcards/stats`<br>JWT · M | Thống kê tiến độ của tài khoản<br>Chỉ chủ bộ thẻ. Sao chép bộ công khai trước khi sửa hoặc ôn. | — | 200 data `CardStats`<br>Lỗi 400, 401 |
| `GET /api/flashcards`<br>JWT · M | Liệt kê thẻ của tài khoản<br>Chỉ chủ bộ thẻ. Sao chép bộ công khai trước khi sửa hoặc ôn. | — | 200 `{success: true, count: integer, data: [VocabularyCard], sourceLang?: en / vi}`<br>Lỗi 400, 401 |
| `POST /api/flashcards/bulk`<br>JWT · M | Thêm một lần từ 1 đến 40 thẻ<br>Chỉ chủ bộ thẻ. Sao chép bộ công khai trước khi sửa hoặc ôn. Mỗi thẻ cần translation hoặc definition. Tối đa 300 thẻ mỗi bộ. | body `{deckId: integer 1..2147483647, items: [NewCard] 1..40}` | 201 data `{created: integer, items: [VocabularyCard]}`<br>Lỗi 400, 401, 404 |
| `POST /api/flashcards`<br>JWT · M | Thêm một thẻ<br>Chỉ chủ bộ thẻ. Sao chép bộ công khai trước khi sửa hoặc ôn. Mỗi thẻ cần translation hoặc definition. Tối đa 300 thẻ mỗi bộ. | body `{deckId: integer 1..2147483647} & NewCard` | 201 data `VocabularyCard`<br>Lỗi 400, 401, 404 |
| `PUT /api/flashcards/:id`<br>JWT · M | Cập nhật nội dung thẻ<br>Chỉ chủ bộ thẻ. Sao chép bộ công khai trước khi sửa hoặc ôn. | path `publicId: integer 1..2147483647`<br>body `{translation?: string 1..500, definition?: string 0..500 hoặc null, phonetic?: string 0..500 hoặc null, pos?: string 0..500 hoặc null, exampleSentence?: string 0..500 hoặc null, imageUrl?: string ~ ^https:// hoặc null, audioUrl?: string ~ ^https:// hoặc null, word?: string 1..180}` | 200 data `VocabularyCard`<br>Lỗi 400, 401, 404 |

## API health

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/health`<br>Công khai | Kiểm tra kết nối cơ sở dữ liệu | — | 200 data `{status: string, app: string, database: string}`<br>Lỗi 400 |

## API journey

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/journey`<br>JWT | Lộ trình và tiến độ theo trình độ hiện tại | — | 200 data `{level: A1 / A2 / B1 / B2 / C1 / C2, nextLevel: A1 / A2 / B1 / B2 / C1 / C2 hoặc null, canAdvance: boolean, masteryScore: integer, nextLesson: {id: string, title: string, skill: reading / listening / speaking / writing, minutes: integer, status: locked / available / completed / in_review} hoặc null, milestones: [{id: string, title: string, description: string, status: locked / current / completed, lessons: [{id: string, title: string, skill: reading / listening / speaking / writing, minutes: integer, status: locked / available / completed / in_review}]}]}`<br>Lỗi 400, 401 |
| `POST /api/journey/advance`<br>JWT | Mở trình độ kế tiếp sau khi đạt tất cả các chặng | body `{level: A1 / A2 / B1 / B2 / C1 / C2}` | 200 data `{level: A1 / A2 / B1 / B2 / C1 / C2, nextLevel: A1 / A2 / B1 / B2 / C1 / C2 hoặc null, canAdvance: boolean, masteryScore: integer, nextLesson: {id: string, title: string, skill: reading / listening / speaking / writing, minutes: integer, status: locked / available / completed / in_review} hoặc null, milestones: [{id: string, title: string, description: string, status: locked / current / completed, lessons: [{id: string, title: string, skill: reading / listening / speaking / writing, minutes: integer, status: locked / available / completed / in_review}]}]}`<br>Lỗi 400, 401, 409 |

## API learn

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/learn/ai/capabilities`<br>JWT | Trạng thái cấu hình dịch vụ AI | — | 200 data `{available: boolean, provider: openai / gemini / null, gemini: boolean}`<br>Lỗi 400, 401 |
| `GET /api/learn/decks/:id`<br>JWT | Thẻ và lịch ôn của tài khoản hiện tại | path `id: string` | 200 data `object`<br>Lỗi 400, 401, 404 |
| `GET /api/learn/decks`<br>JWT | Danh sách bộ thẻ | query `page?: integer 1.. = 1`<br>query `q?: string ..100`<br>query `view?: mine / explore` | 200 data `Page`<br>Lỗi 400, 401 |
| `GET /api/learn/dictionary`<br>JWT | Tra từ tiếng Anh. Khi có page, trả về danh sách phân trang. | query `q?: string ..100`<br>query `page?: integer 1.. = 1` | 200 data `[Word] hoặc {items: [Word], total: integer, hasMore: boolean}`<br>Lỗi 400, 401 |
| `POST /api/learn/cards/:id/review`<br>JWT | Lưu kết quả ôn thẻ | path `id: string`<br>body `{answer: again / hard / good / easy}` | 200 data `object`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/learn/decks/:id/clone`<br>JWT | Sao chép thẻ sang bộ riêng, không sao chép lịch ôn | path `id: string` | 201 data `object`<br>Lỗi 400, 401, 404 |

## API listening-annotations

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `DELETE /api/listening-annotations/:id`<br>JWT · M | Xóa ghi chú của mình<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `{deleted: true}`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-annotations/:id`<br>JWT · M | Mở ghi chú nghe của mình<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `PersonalAnnotation`<br>Lỗi 400, 401, 404 |
| `PATCH /api/listening-annotations/:id`<br>JWT · M | Đổi vị trí hoặc nội dung ghi chú<br>Ghi chú của phiên hiện tại. Hai biên phải nằm trong nội dung, đầu nhỏ hơn cuối, tối đa 500 ký tự. | path `publicId: integer 1..2147483647`<br>body `{rangeStart?: integer 0.., rangeEnd?: integer 0.., sentenceId?: string 0..80 hoặc integer hoặc null, noteText?: string 0..1000 hoặc null}` | 200 data `PersonalAnnotation`<br>Lỗi 400, 401, 404 |
| `POST /api/listening-annotations/:id/archive`<br>JWT · M | Lưu trữ ghi chú nghe của mình<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `PersonalAnnotation`<br>Lỗi 400, 401, 404 |
| `POST /api/listening-annotations/:id/pin`<br>JWT · M | Ghim ghi chú nghe của mình<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `PersonalAnnotation`<br>Lỗi 400, 401, 404 |
| `POST /api/listening-annotations/:id/unpin`<br>JWT · M | Bỏ ghim ghi chú nghe của mình<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `PersonalAnnotation`<br>Lỗi 400, 401, 404 |

## API listening-assessments

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `DELETE /api/listening-assessments/:id`<br>JWT · M | Xóa bộ chưa có lịch sử làm bài<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647` | 200 data `{deleted: boolean, assessmentId: integer 1..2147483647}`<br>Lỗi 400, 401, 404, 409 |
| `GET /api/listening-assessments/:id/answer-key`<br>JWT · M | Xem đáp án của bộ do mình soạn<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647` | 200 data `AssessmentDetail`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-assessments/:id/questions`<br>JWT · M | Đọc danh sách câu hỏi theo quyền | path `publicId: integer 1..2147483647` | 200 data `[BankQuestion]`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-assessments/:id/review-data`<br>JWT · M | Xem dữ liệu ôn tập<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647` | 200 data `AssessmentDetail`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-assessments/:id`<br>JWT · M | Xem bộ câu hỏi, chỉ tác giả thấy đáp án | path `publicId: integer 1..2147483647` | 200 data `AssessmentDetail`<br>Lỗi 400, 401, 404 |
| `PATCH /api/listening-assessments/:id/activate`<br>JWT · M | Kích hoạt bộ và tắt bộ khác cùng bài<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647` | 200 data `AssessmentSummary`<br>Lỗi 400, 401, 404 |
| `PATCH /api/listening-assessments/:id/deactivate`<br>JWT · M | Tắt bộ câu hỏi<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647` | 200 data `AssessmentSummary`<br>Lỗi 400, 401, 404 |
| `PATCH /api/listening-assessments/:id`<br>JWT · M | Sửa tiêu đề hoặc thay bộ câu hỏi<br>Chỉ tác giả học liệu. MCQ và TF có đúng một đáp án đúng. Dạng khác cần answerText hoặc một lựa chọn đúng. | path `publicId: integer 1..2147483647`<br>body `{title?: string 1..120, questions?: [AuthoredQuestion] 1..40}` | 200 data `AssessmentDetail`<br>Lỗi 400, 401, 404 |
| `POST /api/listening-assessments/:id/duplicate`<br>JWT · M | Nhân bản bộ câu hỏi ở trạng thái tắt<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647` | 201 data `AssessmentSummary`<br>Lỗi 400, 401, 404 |
| `POST /api/listening-assessments/:id/questions/regenerate`<br>JWT · M | AI thay toàn bộ câu hỏi nghe<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647` | 200 data `[BankQuestion]`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/listening-assessments/:id/questions`<br>JWT · M | Thêm câu hỏi, tối đa 40 câu trong bộ<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647`<br>body `{questionText: string 1..1000, prepTimeSec?: integer 1..9007199254740991 hoặc null, timeLimitSec?: integer 1..9007199254740991 hoặc null, questionType?: string 0..60, explanation?: string 0..1000 hoặc null, sampleAnswer?: string 0..3000 hoặc null, expectedAnswerJson?: JSON, hintsJson?: JSON, orderNo?: integer 1..9007199254740991, options?: [{optionText: string 1..1000, isCorrect?: boolean}] ..8}` | 201 data `BankQuestion`<br>Lỗi 400, 401, 404, 409 |

## API listening-attempts

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/listening-attempts/:id/feedback`<br>JWT · M | Xem phản hồi sau khi nộp<br>Chỉ chủ lượt làm. Sử dụng mã lượt, không dùng mã bài hoặc mã bộ câu hỏi. | path `publicId: integer 1..2147483647` | 200 data `AssessmentScore`<br>Lỗi 400, 401, 404, 409 |
| `GET /api/listening-attempts/:id/result`<br>JWT · M | Tra cứu lượt và điểm nghe<br>Chỉ chủ lượt làm. Sử dụng mã lượt, không dùng mã bài hoặc mã bộ câu hỏi. | path `publicId: integer 1..2147483647` | 200 data `AssessmentResult`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-attempts/:id/resume-check`<br>JWT · M | Kiểm tra khả năng tiếp tục<br>Chỉ chủ lượt làm. Sử dụng mã lượt, không dùng mã bài hoặc mã bộ câu hỏi. | path `publicId: integer 1..2147483647` | 200 data `{attemptId: integer 1..2147483647, canResume: boolean}`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-attempts/:id/review`<br>JWT · M | Mở lại đề và kết quả nếu đã chấm<br>Chỉ chủ lượt làm. Sử dụng mã lượt, không dùng mã bài hoặc mã bộ câu hỏi. | path `publicId: integer 1..2147483647` | 200 data `AssessmentResult`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-attempts/:id/score-breakdown`<br>JWT · M | Xem điểm từng câu<br>Chỉ chủ lượt làm. Sử dụng mã lượt, không dùng mã bài hoặc mã bộ câu hỏi. | path `publicId: integer 1..2147483647` | 200 data `AssessmentScore`<br>Lỗi 400, 401, 404, 409 |
| `GET /api/listening-attempts/:id`<br>JWT · M | Đọc lượt làm listening của người đăng nhập | path `publicId: integer 1..2147483647` | 200 data `AssessmentResult`<br>Lỗi 400, 401, 404 |
| `PATCH /api/listening-attempts/:id/answers`<br>JWT · M | Lưu lựa chọn listening | path `publicId: integer 1..2147483647`<br>body? `AssessmentAnswers` | 200 data `AssessmentAttempt hoặc AssessmentResult`<br>Lỗi 400, 401, 404, 409 |
| `PATCH /api/listening-attempts/:id/progress`<br>JWT · M | Lưu tiến độ, trả kết quả nếu đã kết thúc<br>Chỉ chủ lượt làm. Sử dụng mã lượt, không dùng mã bài hoặc mã bộ câu hỏi. | path `publicId: integer 1..2147483647`<br>body? `AssessmentAnswers` | 200 data `AssessmentAttempt hoặc AssessmentResult`<br>Lỗi 400, 401, 404, 409 |
| `PATCH /api/listening-attempts/:id/submit`<br>JWT | Nộp và chấm theo bản chụp listening | path `publicId: integer 1..2147483647`<br>body? `AssessmentAnswers` | 200 data `AssessmentResult`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/listening-attempts/:id/abandon`<br>JWT · M | Dừng lượt chưa nộp<br>Chỉ chủ lượt làm. Sử dụng mã lượt, không dùng mã bài hoặc mã bộ câu hỏi. | path `publicId: integer 1..2147483647` | 200 data `{attemptId: integer 1..2147483647, status: "ABANDONED"}`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/listening-attempts/:id/feedback/generate`<br>JWT · M | Nhờ AI phân tích câu trả lời sai<br>Chỉ chủ lượt làm. Sử dụng mã lượt, không dùng mã bài hoặc mã bộ câu hỏi. | path `publicId: integer 1..2147483647` | 200 data `{attemptId: integer 1..2147483647, text: string}`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |
| `POST /api/listening-attempts/:id/finish`<br>JWT · M | Nộp và chấm đáp án theo đề đã nhận<br>Chỉ chủ lượt làm. Sử dụng mã lượt, không dùng mã bài hoặc mã bộ câu hỏi. | path `publicId: integer 1..2147483647`<br>body? `AssessmentAnswers` | 200 data `AssessmentResult`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/listening-attempts/:id/recommend-next`<br>JWT · M | Gợi ý tối đa ba bài khác cùng mức<br>Chỉ chủ lượt làm. Sử dụng mã lượt, không dùng mã bài hoặc mã bộ câu hỏi. | path `publicId: integer 1..2147483647` | 200 data `{attemptId: integer 1..2147483647, recommendations: [{publicId: integer 1..2147483647, title: string, preview: string}] ..3}`<br>Lỗi 400, 401, 404, 409, 429 |
| `POST /api/listening-attempts/:id/replay`<br>JWT · M | Tạo lượt mới từ bản đề cũ<br>Chỉ chủ lượt làm. Sử dụng mã lượt, không dùng mã bài hoặc mã bộ câu hỏi. | path `publicId: integer 1..2147483647` | 201 data `AssessmentAttempt`<br>Lỗi 400, 401, 404 |
| `POST /api/listening-attempts/:id/resume`<br>JWT · M | Tiếp tục lượt còn mở<br>Chỉ chủ lượt làm. Sử dụng mã lượt, không dùng mã bài hoặc mã bộ câu hỏi. | path `publicId: integer 1..2147483647` | 200 data `AssessmentAttempt`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/listening-attempts/:id/retry`<br>JWT · M | Tạo lượt mới từ bản đề cũ<br>Chỉ chủ lượt làm. Sử dụng mã lượt, không dùng mã bài hoặc mã bộ câu hỏi. | path `publicId: integer 1..2147483647` | 201 data `AssessmentAttempt`<br>Lỗi 400, 401, 404 |
| `POST /api/listening-attempts/:id/review/generate`<br>JWT · M | Đọc đáp án đã chấm theo từng câu<br>Chỉ chủ lượt làm. Sử dụng mã lượt, không dùng mã bài hoặc mã bộ câu hỏi. | path `publicId: integer 1..2147483647` | 200 data `AssessmentScore`<br>Lỗi 400, 401, 404, 409, 429 |
| `POST /api/listening-attempts/:id/score/generate`<br>JWT · M | Đọc điểm đã lưu sau khi nộp<br>Chỉ chủ lượt làm. Sử dụng mã lượt, không dùng mã bài hoặc mã bộ câu hỏi. | path `publicId: integer 1..2147483647` | 200 data `AssessmentScore`<br>Lỗi 400, 401, 404, 409, 429 |
| `POST /api/listening-attempts/:id/submit`<br>JWT · M | Nộp và chấm đáp án theo đề đã nhận<br>Chỉ chủ lượt làm. Sử dụng mã lượt, không dùng mã bài hoặc mã bộ câu hỏi. | path `publicId: integer 1..2147483647`<br>body? `AssessmentAnswers` | 200 data `AssessmentResult`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/listening-attempts/:id/weakness-analysis`<br>JWT · M | Phân tích lỗi sau khi nộp bài nghe | path `publicId: integer 1..2147483647` | 200 data `{attemptId: integer 1..2147483647, text: string}`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |

## API listening-audios

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/listening-audios/:id/access-check`<br>JWT · M | Kiểm tra quyền xem bài nghe<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `{audioId: integer 1..2147483647, promptId: integer 1..2147483647, contentItemId: integer 1..2147483647, canAccess: boolean, isOwner: boolean, isPublic: boolean, status: string, reason: null}`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/annotations/mine`<br>JWT · M | Liệt kê ghi chú chưa lưu trữ, ghim trước<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `[PersonalAnnotation]`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/annotations`<br>JWT · M | Toàn bộ ghi chú đang dùng<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `[PersonalAnnotation]`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/assessment-active`<br>JWT · M | Bộ câu hỏi nghe đang bật theo ID bài | path `publicId: integer 1..2147483647` | 200 data `AssessmentDetail hoặc null`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/assessments/active`<br>JWT · M | Đọc bộ đang bật, trả null nếu chưa có | path `publicId: integer 1..2147483647` | 200 data `AssessmentDetail hoặc null`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/assessments/latest`<br>JWT · M | Bộ câu hỏi nghe mới nhất | path `publicId: integer 1..2147483647` | 200 data `AssessmentDetail hoặc null`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/assessments`<br>JWT · M | Danh sách bộ câu hỏi listening | path `publicId: integer 1..2147483647` | 200 data `[AssessmentSummary]`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/attempts/mine`<br>JWT · M | Lịch sử lượt làm listening | path `publicId: integer 1..2147483647`<br>query `limit?: integer 1..100 = 30` | 200 data `[AssessmentAttempt]`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/bookmarks/mine`<br>JWT · M | Các dấu trang<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `[PersonalAnnotation]`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/can-review-check`<br>JWT · M | Kiểm tra đã có lượt nộp hoặc hoàn thành<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `{audioId: integer 1..2147483647, promptId: integer 1..2147483647, contentItemId: integer 1..2147483647, canReview: boolean}`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/can-submit-check`<br>JWT · M | Kiểm tra trạng thái công bố trước khi nộp<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `LessonState`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/detail`<br>JWT · M | Đọc nội dung và các đoạn theo thời gian<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `LessonDetail`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/has-unfinished-attempt`<br>JWT · M | Tìm nháp đang làm<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `{audioId: integer 1..2147483647, promptId: integer 1..2147483647, contentItemId: integer 1..2147483647, attempt: {id: integer 1..2147483647, status: string, score: number hoặc null, startedAt: string(date-time), finishedAt: string(date-time) hoặc null} hoặc null, hasUnfinishedAttempt: boolean}`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/highlights/mine`<br>JWT · M | Các đoạn đã tô sáng<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `[PersonalAnnotation]`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/my-annotations-summary`<br>JWT · M | Đếm ghi chú, đánh dấu và đoạn tô sáng<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `LessonState`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/my-best-attempt`<br>JWT · M | Lấy lượt có điểm cao nhất<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `{audioId: integer 1..2147483647, promptId: integer 1..2147483647, contentItemId: integer 1..2147483647, attempt: {id: integer 1..2147483647, status: string, score: number hoặc null, startedAt: string(date-time), finishedAt: string(date-time) hoặc null} hoặc null}`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/my-latest-attempt`<br>JWT · M | Lấy lượt cập nhật gần nhất<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `{audioId: integer 1..2147483647, promptId: integer 1..2147483647, contentItemId: integer 1..2147483647, attempt: {id: integer 1..2147483647, status: string, score: number hoặc null, startedAt: string(date-time), finishedAt: string(date-time) hoặc null} hoặc null}`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/my-learning-state`<br>JWT · M | Xem lượt đang học<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `LessonState`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/my-progress-summary`<br>JWT · M | Tổng hợp kết quả của mình<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `LessonStats`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/notes/mine`<br>JWT · M | Các ghi chép<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `[PersonalAnnotation]`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/player-data`<br>JWT · M | Dữ liệu phát bài nghe<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `LessonDetail`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/preview`<br>JWT · M | Xem trước bài nghe<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `LessonDetail`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/recommended`<br>JWT · M | Gợi ý bài nghe đã công bố, ưu tiên cùng khóa rồi cùng mức<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647`<br>query `limit?: integer 1..30 = 5` | 200 data `{items: [LessonDetail], basePrompt: LessonDetail}`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/related`<br>JWT · M | Gợi ý bài nghe đã xuất bản theo khóa học và trình độ | path `publicId: integer 1..2147483647`<br>query `limit?: integer 1..30 = 5` | 200 data `{items: [{id: integer 1..2147483647, reason: SAME_COURSE / SAME_LEVEL / MORE_LISTENING, contentItem: {title: string, description: string}}], basePrompt: object}`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/replay-policy`<br>JWT · M | Xem giới hạn nghe lại<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `LessonState`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/stats`<br>JWT · M | Xem số lượt và điểm trung bình bài nghe<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `LessonStats`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/transcript-visibility`<br>JWT · M | Kiểm tra transcript có hiển thị<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `LessonState`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/transcript/timed`<br>JWT · M | Đọc transcript theo mốc giây<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `LessonDetail`<br>Lỗi 400, 401, 404 |
| `GET /api/listening-audios/:id/transcript`<br>JWT · M | Đọc transcript<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `LessonDetail`<br>Lỗi 400, 401, 404 |
| `POST /api/listening-audios/:id/annotations`<br>JWT · M | Tạo đánh dấu cá nhân<br>Ghi chú của phiên hiện tại. Hai biên phải nằm trong nội dung, đầu nhỏ hơn cuối, tối đa 500 ký tự. | path `publicId: integer 1..2147483647`<br>body `{type: HIGHLIGHT / NOTE / BOOKMARK, rangeStart?: integer 0.., rangeEnd?: integer 0.., sentenceId?: string 0..80 hoặc integer hoặc null, noteText?: string 0..1000 hoặc null}` | 201 data `PersonalAnnotation`<br>Lỗi 400, 401, 404 |
| `POST /api/listening-audios/:id/assessments/generate`<br>JWT · M | Tạo bộ mới bằng AI từ transcript<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647`<br>body? `{isActive?: boolean}` | 201 data `AssessmentDetail`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/listening-audios/:id/assessments/regenerate`<br>JWT · M | Tạo bộ mới bằng AI từ transcript<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647`<br>body? `{isActive?: boolean}` | 201 data `AssessmentDetail`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/listening-audios/:id/assessments`<br>JWT · M | Soạn bộ câu hỏi nghe<br>Chỉ tác giả học liệu. MCQ và TF có đúng một đáp án đúng. Dạng khác cần answerText hoặc một lựa chọn đúng. | path `publicId: integer 1..2147483647`<br>body? `{questions?: [AuthoredQuestion] 1..40, title?: string 1..120, isActive?: boolean}` | 201 data `AssessmentDetail`<br>Lỗi 400, 401, 404 |
| `POST /api/listening-audios/:id/attempts`<br>JWT · M | Tạo lượt với bản chụp bộ câu hỏi listening | path `publicId: integer 1..2147483647`<br>body? `{assessmentId?: integer 1..2147483647}` | 201 data `AssessmentAttempt`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/listening-audios/:id/discussion-questions/generate`<br>JWT · M | Tạo câu hỏi thảo luận<br>Bài nghe phải thuộc người dùng hoặc đã công khai. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/listening-audios/:id/post-listening/generate`<br>JWT · M | Gợi ý bài tập sau khi nghe<br>Bài nghe phải thuộc người dùng hoặc đã công khai. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/listening-audios/:id/pre-listening/generate`<br>JWT · M | Tạo câu hỏi khởi động<br>Bài nghe phải thuộc người dùng hoặc đã công khai. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/listening-audios/:id/pronunciation-focus/generate`<br>JWT · M | Gợi ý trọng âm và nối âm<br>Bài nghe phải thuộc người dùng hoặc đã công khai. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/listening-audios/:id/shadowing-script/generate`<br>JWT · M | Chia lời thoại để luyện nhại<br>Bài nghe phải thuộc người dùng hoặc đã công khai. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/listening-audios/:id/transcript/chunk-explain`<br>JWT · M | Giải thích một cụm trong ngữ cảnh<br>Bài nghe phải thuộc người dùng hoặc đã công khai. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/listening-audios/:id/transcript/clean`<br>JWT · M | Chỉnh dấu câu và xuống dòng<br>Bài nghe phải thuộc người dùng hoặc đã công khai. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/listening-audios/:id/transcript/explain`<br>JWT · M | Giải thích nội dung hội thoại<br>Bài nghe phải thuộc người dùng hoặc đã công khai. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/listening-audios/:id/transcript/generate`<br>JWT · M | Chép lời bài nghe<br>Chỉ tác giả. Cần audio đã lưu. Ghi transcript mới và mốc thời gian tăng dần, tối đa 10.000 ký tự. | path `publicId: integer 1..2147483647` | 200 data `TimedTranscript`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |
| `POST /api/listening-audios/:id/transcript/keywords-extract`<br>JWT · M | Trích từ khóa<br>Bài nghe phải thuộc người dùng hoặc đã công khai. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/listening-audios/:id/transcript/regenerate`<br>JWT · M | Chép lại và thay transcript<br>Chỉ tác giả. Cần audio đã lưu. Ghi transcript mới và mốc thời gian tăng dần, tối đa 10.000 ký tự. | path `publicId: integer 1..2147483647` | 200 data `TimedTranscript`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |
| `POST /api/listening-audios/:id/transcript/segment`<br>JWT · M | Gửi phân đoạn thủ công hoặc lấy mốc hiện tại<br>Chỉ tác giả. Mốc gửi lên phải tăng dần. Nếu không gửi, trả mốc đã lưu hoặc dùng AI khi chưa có mốc. | path `publicId: integer 1..2147483647`<br>body? `{segments?: [{startSec: number 0.., text: string 1..500}] 1..80}` | 200 data `TimedTranscript hoặc {audioId: integer 1..2147483647, segments: [{startSec: number 0.., text: string 1..500}] 1..80}`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |
| `POST /api/listening-audios/:id/transcript/simplify`<br>JWT · M | Diễn đạt lại bằng tiếng Anh đơn giản<br>Bài nghe phải thuộc người dùng hoặc đã công khai. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/listening-audios/:id/transcript/summarize`<br>JWT · M | Tóm tắt transcript<br>Bài nghe phải thuộc người dùng hoặc đã công khai. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/listening-audios/:id/transcript/timing-generate`<br>JWT · M | Tạo lại transcript kèm mốc giây<br>Chỉ tác giả. Cần audio đã lưu. Ghi transcript mới và mốc thời gian tăng dần, tối đa 10.000 ký tự. | path `publicId: integer 1..2147483647` | 200 data `TimedTranscript`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |
| `POST /api/listening-audios/:id/transcript/translate`<br>JWT · M | Dịch transcript sang tiếng Việt<br>Bài nghe phải thuộc người dùng hoặc đã công khai. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/listening-audios/:id/transcript/vocabulary-extract`<br>JWT · M | Giải nghĩa từ vựng trong bài nghe<br>Bài nghe phải thuộc người dùng hoặc đã công khai. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |

## API listening-question-options

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `DELETE /api/listening-question-options/:id`<br>JWT · M | Xóa lựa chọn<br>Chỉ tác giả học liệu. | path `publicId: integer 1..9007199254740991` | 200 data `{deleted: true}`<br>Lỗi 400, 401, 404 |
| `PATCH /api/listening-question-options/:id`<br>JWT · M | Sửa lựa chọn, khi đánh đúng sẽ bỏ cờ đúng của lựa chọn khác<br>Chỉ tác giả học liệu. | path `publicId: integer 1..9007199254740991`<br>body `{optionText?: string 1..1000, isCorrect?: boolean}` | 200 data `BankOption`<br>Lỗi 400, 401, 404 |

## API listening-questions

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `DELETE /api/listening-questions/:id`<br>JWT · M | Xóa câu hỏi khỏi bộ<br>Chỉ tác giả học liệu. | path `publicId: integer 1..9007199254740991` | 200 data `{id: integer 1..9007199254740991, deleted: boolean}`<br>Lỗi 400, 401, 404 |
| `PATCH /api/listening-questions/:id`<br>JWT · M | Sửa câu hỏi hoặc thay toàn bộ lựa chọn<br>Chỉ tác giả học liệu. | path `publicId: integer 1..9007199254740991`<br>body `{questionText?: string 1..1000, prepTimeSec?: integer 1..9007199254740991 hoặc null, timeLimitSec?: integer 1..9007199254740991 hoặc null, questionType?: string 0..60, explanation?: string 0..1000 hoặc null, sampleAnswer?: string 0..3000 hoặc null, expectedAnswerJson?: JSON, hintsJson?: JSON, orderNo?: integer 1..9007199254740991, options?: [{optionText: string 1..1000, isCorrect?: boolean}] ..8}` | 200 data `BankQuestion`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/listening-questions/:id/options`<br>JWT · M | Thêm lựa chọn, tối đa tám lựa chọn<br>Chỉ tác giả học liệu. | path `publicId: integer 1..9007199254740991`<br>body `{optionText: string 1..1000, isCorrect?: boolean}` | 201 data `BankOption`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/listening-questions/:id/regenerate-options`<br>JWT · M | AI cập nhật câu hỏi và các lựa chọn<br>Chỉ tác giả học liệu. | path `publicId: integer 1..9007199254740991` | 200 data `BankQuestion`<br>Lỗi 400, 401, 404, 429, 502, 503 |

## API me

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/me/categories`<br>JWT | Danh mục có khóa học ở trình độ hiện tại | — | 200 data `object`<br>Lỗi 400, 401 |
| `GET /api/me/courses`<br>JWT | Tìm khóa học ở trình độ hiện tại | query `q?: string ..100`<br>query `page?: integer 1.. = 1` | 200 data `object`<br>Lỗi 400, 401 |
| `GET /api/me/enrollments`<br>JWT | Các khóa tiếng Anh đã ghi danh | — | 200 data `[object]`<br>Lỗi 400, 401 |

## API placement

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/placement`<br>JWT | Lấy đề đầu vào và kết quả hiện có của học viên | — | 200 data `{version: string, writingPrompt: string, speakingPrompt: string, questions: [{id: string, skill: READING / LISTENING, level: A1 / A2 / B1 / B2, text: string, passage?: string, audioUrl?: string, options: [string]}], result: {level: A1 / A2 / B1 / B2, reading: A1 / A2 / B1 / B2, listening: A1 / A2 / B1 / B2, readingBelowA1: boolean, listeningBelowA1: boolean, writing: {status: missing / pending / reviewed, level: A1 / A2 / B1 / B2 hoặc null, attemptId: string hoặc null}, speaking: {status: missing / pending / reviewed, level: A1 / A2 / B1 / B2 hoặc null, attemptId: string hoặc null}} hoặc null}`<br>Lỗi 400, 401 |
| `POST /api/placement/speaking`<br>JWT | Bổ sung bản ghi Speaking đã tải lên bằng tài khoản này | body `{audioId: string}` | 200 data `{level: A1 / A2 / B1 / B2, reading: A1 / A2 / B1 / B2, listening: A1 / A2 / B1 / B2, readingBelowA1: boolean, listeningBelowA1: boolean, writing: {status: missing / pending / reviewed, level: A1 / A2 / B1 / B2 hoặc null, attemptId: string hoặc null}, speaking: {status: missing / pending / reviewed, level: A1 / A2 / B1 / B2 hoặc null, attemptId: string hoặc null}}`<br>Lỗi 400, 401, 409 |
| `POST /api/placement/submit`<br>JWT | Nộp bài đầu vào và nhận cấp khởi đầu. Có thể bổ sung bản ghi sau. | body `{version: string, answers: {[key]: integer 0..}, writingText: string 10..5000, audioId?: string}` | 200 data `{level: A1 / A2 / B1 / B2, reading: A1 / A2 / B1 / B2, listening: A1 / A2 / B1 / B2, readingBelowA1: boolean, listeningBelowA1: boolean, writing: {status: missing / pending / reviewed, level: A1 / A2 / B1 / B2 hoặc null, attemptId: string hoặc null}, speaking: {status: missing / pending / reviewed, level: A1 / A2 / B1 / B2 hoặc null, attemptId: string hoặc null}}`<br>Lỗi 400, 401, 409 |

## API reading-annotations

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `DELETE /api/reading-annotations/:id`<br>JWT · M | Xóa ghi chú của mình<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `{deleted: true}`<br>Lỗi 400, 401, 404 |
| `PATCH /api/reading-annotations/:id`<br>JWT · M | Đổi vị trí hoặc nội dung ghi chú<br>Ghi chú của phiên hiện tại. Hai biên phải nằm trong nội dung, đầu nhỏ hơn cuối, tối đa 500 ký tự. | path `publicId: integer 1..2147483647`<br>body `{rangeStart?: integer 0.., rangeEnd?: integer 0.., sentenceId?: string 0..80 hoặc integer hoặc null, noteText?: string 0..1000 hoặc null}` | 200 data `PersonalAnnotation`<br>Lỗi 400, 401, 404 |

## API reading-assessments

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `DELETE /api/reading-assessments/:id`<br>JWT · M | Xóa bộ chưa có lịch sử làm bài<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647` | 200 data `{deleted: boolean, assessmentId: integer 1..2147483647}`<br>Lỗi 400, 401, 404, 409 |
| `GET /api/reading-assessments/:id`<br>JWT · M | Xem bộ câu hỏi, chỉ tác giả thấy đáp án | path `publicId: integer 1..2147483647` | 200 data `AssessmentDetail`<br>Lỗi 400, 401, 404 |
| `PATCH /api/reading-assessments/:id/active`<br>JWT · M | Kích hoạt bộ và tắt bộ khác cùng bài<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647` | 200 data `AssessmentSummary`<br>Lỗi 400, 401, 404 |
| `PATCH /api/reading-assessments/:id`<br>JWT · M | Sửa tiêu đề hoặc thay bộ câu hỏi<br>Chỉ tác giả học liệu. MCQ và TF có đúng một đáp án đúng. Dạng khác cần answerText hoặc một lựa chọn đúng. | path `publicId: integer 1..2147483647`<br>body `{title?: string 1..120, questions?: [AuthoredQuestion] 1..40}` | 200 data `AssessmentDetail`<br>Lỗi 400, 401, 404 |

## API reading-attempts

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/reading-attempts/:id`<br>JWT · M | Đọc lượt làm reading của người đăng nhập | path `publicId: integer 1..2147483647` | 200 data `AssessmentResult`<br>Lỗi 400, 401, 404 |
| `PATCH /api/reading-attempts/:id/answers`<br>JWT | Lưu lựa chọn reading | path `publicId: integer 1..2147483647`<br>body? `AssessmentAnswers` | 200 data `AssessmentAttempt hoặc AssessmentResult`<br>Lỗi 400, 401, 404, 409 |
| `PATCH /api/reading-attempts/:id/submit`<br>JWT · M | Nộp và chấm theo bản chụp reading | path `publicId: integer 1..2147483647`<br>body? `AssessmentAnswers` | 200 data `AssessmentResult`<br>Lỗi 400, 401, 404, 409 |

## API reading-passages

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/reading-passages/:id/annotations/mine`<br>JWT · M | Liệt kê ghi chú chưa lưu trữ, ghim trước<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `[PersonalAnnotation]`<br>Lỗi 400, 401, 404 |
| `GET /api/reading-passages/:id/assessments/active`<br>JWT · M | Đọc bộ đang bật, trả null nếu chưa có | path `publicId: integer 1..2147483647` | 200 data `AssessmentDetail hoặc null`<br>Lỗi 400, 401, 404 |
| `GET /api/reading-passages/:id/assessments`<br>JWT · M | Danh sách bộ câu hỏi reading | path `publicId: integer 1..2147483647` | 200 data `[AssessmentSummary]`<br>Lỗi 400, 401, 404 |
| `GET /api/reading-passages/:id/attempts/mine`<br>JWT · M | Lịch sử lượt làm reading | path `publicId: integer 1..2147483647`<br>query `limit?: integer 1..100 = 30` | 200 data `[AssessmentAttempt]`<br>Lỗi 400, 401, 404 |
| `GET /api/reading-passages/:id/saved-words/mine`<br>JWT · M | Danh sách từ của mình trong bài đọc<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `[PassageWord]`<br>Lỗi 400, 401, 404 |
| `POST /api/reading-passages/:id/annotations`<br>JWT · M | Tạo đánh dấu cá nhân<br>Ghi chú của phiên hiện tại. Hai biên phải nằm trong nội dung, đầu nhỏ hơn cuối, tối đa 500 ký tự. | path `publicId: integer 1..2147483647`<br>body `{type: HIGHLIGHT / NOTE / BOOKMARK, rangeStart?: integer 0.., rangeEnd?: integer 0.., sentenceId?: string 0..80 hoặc integer hoặc null, noteText?: string 0..1000 hoặc null}` | 201 data `PersonalAnnotation`<br>Lỗi 400, 401, 404 |
| `POST /api/reading-passages/:id/assessments/generate`<br>JWT · M | Tạo bộ mới bằng AI từ bài đọc<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647`<br>body? `{isActive?: boolean}` | 201 data `AssessmentDetail`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/reading-passages/:id/assessments`<br>JWT · M | Soạn bộ câu hỏi đọc<br>Chỉ tác giả học liệu. MCQ và TF có đúng một đáp án đúng. Dạng khác cần answerText hoặc một lựa chọn đúng. | path `publicId: integer 1..2147483647`<br>body `{questions: [AuthoredQuestion] 1..40, title?: string 1..120, isActive?: boolean}` | 201 data `AssessmentDetail`<br>Lỗi 400, 401, 404 |
| `POST /api/reading-passages/:id/attempts`<br>JWT · M | Tạo lượt với bản chụp bộ câu hỏi reading | path `publicId: integer 1..2147483647`<br>body? `{assessmentId?: integer 1..2147483647}` | 201 data `AssessmentAttempt`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/reading-passages/:id/saved-words`<br>JWT · M | Lưu hoặc cập nhật từ trong bài và sổ từ<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647`<br>body `{surfaceForm: string 1..120, languageCode?: "en", meaningNative?: string 0..500 hoặc null, note?: string 0..1000 hoặc null, wordId?: string 0..180 hoặc null}` | 201 data `PassageWord`<br>Lỗi 400, 401, 404 |

## API reading-saved-words

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `DELETE /api/reading-saved-words/:id`<br>JWT · M | Bỏ từ của mình khỏi bài đọc, giữ mục trong sổ từ | path `publicId: integer 1..2147483647` | 200 data `{deleted: true}`<br>Lỗi 400, 401, 404 |
| `PATCH /api/reading-saved-words/:id`<br>JWT · M | Sửa từ đã lưu của mình | path `publicId: integer 1..2147483647`<br>body `{surfaceForm?: string 1..120, languageCode?: "en", meaningNative?: string 0..500 hoặc null, note?: string 0..1000 hoặc null, wordId?: string 0..180 hoặc null}` | 200 data `PassageWord`<br>Lỗi 400, 401, 404, 409 |

## API speaking

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/speaking/results/:id`<br>JWT | Xem phiếu Speaking theo mã lượt đã nộp | path `id: string` | 200 data `{attempt: {id: string, publicId: integer 1..2147483647, lesson: {id: string, title: string}, submittedAt: string(date-time)}, review: {score: integer 0..100, comment: string 1..4000, criteria: [{name: string 1..120, score: integer 0..100, comment: string 0..500}] ..8, suggestedText: string hoặc null, publishedAt: string(date-time)}, audioId?: string}`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking/results`<br>JWT | Kết quả Speaking của mình đã công bố | query `page?: integer 1..10000 = 1` | 200 data `{items: [{attempt: {id: string, publicId: integer 1..2147483647, lesson: {id: string, title: string}, submittedAt: string(date-time)}, score: integer 0..100, publishedAt: string(date-time)}], hasMore: boolean}`<br>Lỗi 400, 401 |

## API speaking-assessments

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `DELETE /api/speaking-assessments/:id`<br>JWT · M | Xóa bộ câu hỏi nói<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647` | 200 data `{deleted: true}`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-assessments/:id/answer-key`<br>JWT · M | Xem đáp án của bộ do mình soạn<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647` | 200 data `SpeakingAssessment`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-assessments/:id/questions`<br>JWT · M | Đọc danh sách câu hỏi theo quyền | path `publicId: integer 1..2147483647` | 200 data `[BankQuestion]`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-assessments/:id/review-data`<br>JWT · M | Xem dữ liệu ôn tập<br>Đáp án chỉ hiện cho tác giả. | path `publicId: integer 1..2147483647` | 200 data `SpeakingAssessment`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-assessments/:id`<br>JWT · M | Mở bộ câu hỏi nói theo quyền xem bài | path `publicId: integer 1..2147483647` | 200 data `SpeakingAssessment`<br>Lỗi 400, 401, 404 |
| `PATCH /api/speaking-assessments/:id/activate`<br>JWT · M | Bật bộ câu hỏi nói<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647`<br>body? `{prepTimeSec?: integer 1..9007199254740991 hoặc null, timeLimitSec?: integer 1..9007199254740991 hoặc null, title?: string 1..120, instructions?: string 0..3000 hoặc null, scoringRubricJson?: JSON, isActive?: boolean}` | 200 data `SpeakingAssessment`<br>Lỗi 400, 401, 404 |
| `PATCH /api/speaking-assessments/:id/deactivate`<br>JWT · M | Tắt bộ câu hỏi nói<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647`<br>body? `{prepTimeSec?: integer 1..9007199254740991 hoặc null, timeLimitSec?: integer 1..9007199254740991 hoặc null, title?: string 1..120, instructions?: string 0..3000 hoặc null, scoringRubricJson?: JSON, isActive?: boolean}` | 200 data `SpeakingAssessment`<br>Lỗi 400, 401, 404 |
| `PATCH /api/speaking-assessments/:id`<br>JWT · M | Sửa bộ câu hỏi nói<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647`<br>body? `{prepTimeSec?: integer 1..9007199254740991 hoặc null, timeLimitSec?: integer 1..9007199254740991 hoặc null, title?: string 1..120, instructions?: string 0..3000 hoặc null, scoringRubricJson?: JSON, isActive?: boolean}` | 200 data `SpeakingAssessment`<br>Lỗi 400, 401, 404 |
| `POST /api/speaking-assessments/:id/duplicate`<br>JWT · M | Nhân bản bộ câu hỏi ở trạng thái tắt<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647` | 201 data `SpeakingAssessment`<br>Lỗi 400, 401, 404 |
| `POST /api/speaking-assessments/:id/questions`<br>JWT · M | Thêm câu hỏi, tối đa 40 câu trong bộ<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647`<br>body `{questionText: string 1..1000, prepTimeSec?: integer 1..9007199254740991 hoặc null, timeLimitSec?: integer 1..9007199254740991 hoặc null, questionType?: string 0..60, explanation?: string 0..1000 hoặc null, sampleAnswer?: string 0..3000 hoặc null, expectedAnswerJson?: JSON, hintsJson?: JSON, orderNo?: integer 1..9007199254740991, options?: [{optionText: string 1..1000, isCorrect?: boolean}] ..8}` | 201 data `BankQuestion`<br>Lỗi 400, 401, 404, 409 |

## API speaking-attempts

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/speaking-attempts/:id/feedback-segments`<br>JWT · M | Danh sách đoạn phản hồi theo thứ tự<br>Chỉ chủ lượt nói. | path `publicId: integer 1..2147483647` | 200 data `SpeechSegments`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-attempts/:id/feedback`<br>JWT · M | Xem góp ý hiện có<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `SpeakingAttempt`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-attempts/:id/issues/fluency`<br>JWT · M | Lọc góp ý về độ trôi chảy<br>Chỉ chủ lượt nói. | path `publicId: integer 1..2147483647` | 200 data `{attemptId: integer 1..2147483647, issueType: "fluency", issues: [SpeechSegment]}`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-attempts/:id/issues/grammar`<br>JWT · M | Lọc góp ý về ngữ pháp<br>Chỉ chủ lượt nói. | path `publicId: integer 1..2147483647` | 200 data `{attemptId: integer 1..2147483647, issueType: "grammar", issues: [SpeechSegment]}`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-attempts/:id/issues/pronunciation`<br>JWT · M | Lọc góp ý về phát âm<br>Chỉ chủ lượt nói. | path `publicId: integer 1..2147483647` | 200 data `{attemptId: integer 1..2147483647, issueType: "pronunciation", issues: [SpeechSegment]}`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-attempts/:id/issues/vocabulary`<br>JWT · M | Lọc góp ý về từ vựng<br>Chỉ chủ lượt nói. | path `publicId: integer 1..2147483647` | 200 data `{attemptId: integer 1..2147483647, issueType: "vocabulary", issues: [SpeechSegment]}`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-attempts/:id/recordings`<br>JWT · M | Danh sách bản ghi của lượt, bao gồm bản chính đã tải lên<br>Chỉ chủ lượt nói. | path `publicId: integer 1..2147483647` | 200 data `[SpeechClip]`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-attempts/:id/result`<br>JWT · M | Xem kết quả hiện có<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `SpeakingAttempt`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-attempts/:id/resume-check`<br>JWT · M | Kiểm tra có thể tiếp tục nháp<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `SpeakingAttempt`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-attempts/:id/review`<br>JWT · M | Xem lại bài nói<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `SpeakingAttempt`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-attempts/:id/score-breakdown`<br>JWT · M | Đọc điểm và nhận xét theo tiêu chí<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `SpeakingAttempt`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-attempts/:id/timeline`<br>JWT · M | Xem các mốc transcript và phản hồi<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `SpeakingTimeline`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-attempts/:id/transcript-segments`<br>JWT · M | Danh sách đoạn lời nói theo thứ tự<br>Chỉ chủ lượt nói. | path `publicId: integer 1..2147483647` | 200 data `SpeechSegments`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-attempts/:id/transcript`<br>JWT · M | Đọc transcript và các mốc của lượt nói<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `SpeakingTimeline`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-attempts/:id`<br>JWT · M | Xem lượt nói<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `SpeakingAttempt`<br>Lỗi 400, 401, 404 |
| `PATCH /api/speaking-attempts/:id/progress`<br>JWT · M | Lưu tiến độ bản nháp nói<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647`<br>body? `{originalText?: string 0..15000, audioId?: string 0..128}` | 200 data `SkillSubmission`<br>Lỗi 400, 401, 404, 409 |
| `PATCH /api/speaking-attempts/:id/transcript`<br>JWT · M | Sửa transcript khi lượt nói còn nháp<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647`<br>body `{transcript: string 0..15000}` | 200 data `{attemptId: integer 1..2147483647, transcript: string}`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/speaking-attempts/:id/abandon`<br>JWT · M | Đánh dấu nháp ABANDONED<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `{id: integer 1..2147483647, status: string, promptId: integer 1..2147483647, transcript?: string hoặc null}`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/speaking-attempts/:id/feedback-segments/generate`<br>JWT · M | Tạo các đoạn phản hồi nếu chưa lưu<br>Chỉ chủ lượt nói. Lượt phải có bản ghi. | path `publicId: integer 1..2147483647` | 200 data `SpeechSegments`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |
| `POST /api/speaking-attempts/:id/feedback-segments/regenerate`<br>JWT · M | Thay các đoạn phản hồi bằng phân tích mới<br>Chỉ chủ lượt nói. Lượt phải có bản ghi. | path `publicId: integer 1..2147483647` | 200 data `SpeechSegments`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |
| `POST /api/speaking-attempts/:id/finish`<br>JWT · M | Hoàn tất lượt nói có bản ghi của mình<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647`<br>body? `{originalText?: string 0..15000, audioId?: string 0..128}` | 200 data `SkillSubmission`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/speaking-attempts/:id/recordings/upload-url`<br>JWT · M | Cấp URL tải tệp trong 300 giây<br>Chỉ chủ lượt nói. Lượt phải còn nháp. | path `publicId: integer 1..2147483647`<br>body `{fileName: string 1..150, mimeType: audio/mp4 / audio/m4a / audio/x-m4a / audio/mpeg / audio/wav / audio/webm / audio/ogg, fileSize?: integer 0..4194304 hoặc null, source?: string 0..40, isPrimary?: boolean}` | 201 data `{id: integer 1..2147483647, recordingId: integer 1..2147483647, attemptId: integer 1..2147483647, bucketName: string, storagePath: string, fileName: string, mimeType: audio/mp4 / audio/m4a / audio/x-m4a / audio/mpeg / audio/wav / audio/webm / audio/ogg, isPrimary: boolean, uploadUrl: string, token: string}`<br>Lỗi 400, 401, 404, 409, 429 |
| `POST /api/speaking-attempts/:id/recordings`<br>JWT · M | Gắn media đã tải lên vào bản nháp<br>Chỉ chủ lượt nói. Lượt phải còn nháp. | path `publicId: integer 1..2147483647`<br>body `{source?: string 0..40, durationSec?: number 0..3600 hoặc null, waveformJson?: [number] ..2048 hoặc null, isPrimary?: boolean, mediaId?: string 1..160, audioUrl?: string 1..160} (cần mediaId hoặc cần audioUrl)` | 201 data `SpeechClip`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/speaking-attempts/:id/resume`<br>JWT · M | Đọc nháp để tiếp tục<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `{id: integer 1..2147483647, status: string, promptId: integer 1..2147483647, transcript?: string hoặc null}`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/speaking-attempts/:id/retry`<br>JWT · M | Tạo nháp trống cùng đề nói<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 201 data `{id: integer 1..2147483647, status: string, promptId: integer 1..2147483647, transcript?: string hoặc null}`<br>Lỗi 400, 401, 404 |
| `POST /api/speaking-attempts/:id/submit`<br>JWT · M | Hoàn tất lượt nói có bản ghi của mình<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647`<br>body? `{originalText?: string 0..15000, audioId?: string 0..128}` | 200 data `SkillSubmission`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/speaking-attempts/:id/transcript-segments/generate`<br>JWT · M | Tạo các đoạn lời nói nếu chưa lưu<br>Chỉ chủ lượt nói. Lượt phải có bản ghi. | path `publicId: integer 1..2147483647` | 200 data `SpeechSegments`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |
| `POST /api/speaking-attempts/:id/transcript-segments/regenerate`<br>JWT · M | Thay các đoạn lời nói bằng phân tích mới<br>Chỉ chủ lượt nói. Lượt phải có bản ghi. | path `publicId: integer 1..2147483647` | 200 data `SpeechSegments`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |

## API speaking-feedback-segments

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `DELETE /api/speaking-feedback-segments/:id`<br>JWT · M | Xóa đoạn phản hồi<br>Chỉ chủ lượt nói. | path `publicId: integer 1..2147483647` | 200 data `{id: integer 1..2147483647, deleted: boolean}`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-feedback-segments/:id`<br>JWT · M | Xem đoạn phản hồi<br>Chỉ chủ lượt nói. | path `publicId: integer 1..2147483647` | 200 data `SpeechSegment`<br>Lỗi 400, 401, 404 |
| `PATCH /api/speaking-feedback-segments/:id`<br>JWT · M | Sửa đoạn phản hồi, endSec không nhỏ hơn startSec<br>Chỉ chủ lượt nói. | path `publicId: integer 1..2147483647`<br>body? `{text?: string 0..1500, normalizedText?: string 0..1500 hoặc null, startSec?: number 0.. hoặc null, endSec?: number 0.. hoặc null, issueType?: string 0..60, message?: string 0..1500, suggestion?: string 0..1500 hoặc null, segmentIndex?: integer 0..}` | 200 data `SpeechSegment`<br>Lỗi 400, 401, 404 |

## API speaking-prompts

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/speaking-prompts/:id/active-assessment`<br>JWT · M | Bộ câu hỏi nói đang bật | path `publicId: integer 1..2147483647` | 200 data `SpeakingAssessment hoặc null`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-prompts/:id/assessments/active`<br>JWT · M | Bộ câu hỏi nói đang bật | path `publicId: integer 1..2147483647` | 200 data `SpeakingAssessment hoặc null`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-prompts/:id/assessments/latest`<br>JWT · M | Bộ câu hỏi nói mới nhất | path `publicId: integer 1..2147483647` | 200 data `SpeakingAssessment hoặc null`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-prompts/:id/assessments`<br>JWT · M | Liệt kê bộ câu hỏi nói | path `publicId: integer 1..2147483647` | 200 data `[SpeakingAssessment]`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-prompts/:id/attempts/mine`<br>JWT · M | Tối đa 100 lượt nói của mình theo đề | path `publicId: integer 1..2147483647` | 200 data `{promptId: integer 1..2147483647, attempts: [SkillSubmission] ..100}`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-prompts/:id/can-review-check`<br>JWT · M | Kiểm tra đã có lượt nộp hoặc hoàn thành<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `{audioId: integer 1..2147483647, promptId: integer 1..2147483647, contentItemId: integer 1..2147483647, canReview: boolean}`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-prompts/:id/can-submit-check`<br>JWT · M | Kiểm tra trạng thái công bố trước khi nộp<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `LessonState`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-prompts/:id/detail`<br>JWT · M | Đọc nội dung và các đoạn theo thời gian<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `LessonDetail`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-prompts/:id/expected-points`<br>JWT · M | Xem ý chính cần trình bày nếu có<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `LessonDetail`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-prompts/:id/has-unfinished-attempt`<br>JWT · M | Tìm nháp đang làm<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `{audioId: integer 1..2147483647, promptId: integer 1..2147483647, contentItemId: integer 1..2147483647, attempt: {id: integer 1..2147483647, status: string, score: number hoặc null, startedAt: string(date-time), finishedAt: string(date-time) hoặc null} hoặc null, hasUnfinishedAttempt: boolean}`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-prompts/:id/my-best-attempt`<br>JWT · M | Lấy lượt có điểm cao nhất<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `{audioId: integer 1..2147483647, promptId: integer 1..2147483647, contentItemId: integer 1..2147483647, attempt: {id: integer 1..2147483647, status: string, score: number hoặc null, startedAt: string(date-time), finishedAt: string(date-time) hoặc null} hoặc null}`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-prompts/:id/my-latest-attempt`<br>JWT · M | Lấy lượt cập nhật gần nhất<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `{audioId: integer 1..2147483647, promptId: integer 1..2147483647, contentItemId: integer 1..2147483647, attempt: {id: integer 1..2147483647, status: string, score: number hoặc null, startedAt: string(date-time), finishedAt: string(date-time) hoặc null} hoặc null}`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-prompts/:id/my-latest-submission`<br>JWT · M | Bài vừa sửa gần nhất, trả null nếu chưa có | path `publicId: integer 1..2147483647`<br>query `page?: integer 1..100000 = 1`<br>query `limit?: integer 1..100 = 20` | 200 data `SkillSubmission hoặc null`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-prompts/:id/my-progress-summary`<br>JWT · M | Tổng hợp kết quả của mình<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `LessonStats`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-prompts/:id/practice-config`<br>JWT · M | Đọc thời gian nói và cấu hình bài<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `LessonState`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-prompts/:id/related`<br>JWT · M | Gợi ý đề nói cùng trình độ<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647`<br>query `limit?: integer 1..30 = 5` | 200 data `{items: [LessonDetail], basePrompt: LessonDetail}`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-prompts/:id/sample-answer`<br>JWT · M | Tra câu trả lời mẫu nếu có<br>Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại. | path `publicId: integer 1..2147483647` | 200 data `LessonDetail`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-prompts/:id/submissions/mine`<br>JWT · M | Lịch sử bài nộp của mình theo đề | path `publicId: integer 1..2147483647`<br>query `page?: integer 1..100000 = 1`<br>query `limit?: integer 1..100 = 20` | 200 data `SubmissionPage`<br>Lỗi 400, 401, 404 |
| `POST /api/speaking-prompts/:id/assessments`<br>JWT · M | Tạo bộ câu hỏi nói<br>Chỉ tác giả học liệu. | path `publicId: integer 1..2147483647`<br>body `{prepTimeSec?: integer 1..9007199254740991 hoặc null, timeLimitSec?: integer 1..9007199254740991 hoặc null, title?: string 1..120, instructions?: string 0..3000 hoặc null, scoringRubricJson?: JSON, isActive?: boolean}` | 201 data `SpeakingAssessment`<br>Lỗi 400, 401, 404 |
| `POST /api/speaking-prompts/:id/attempts`<br>JWT · M | Tạo lượt nói ở trạng thái nháp<br>Chỉ đề đã công bố và được phép xem. | path `publicId: integer 1..2147483647`<br>body? `{originalText?: string 0..15000, audioId?: string 0..128}` | 201 data `SkillSubmission`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/speaking-prompts/:id/submissions`<br>JWT · M | Tạo nháp mới cho đề<br>Chỉ đề đã công bố và được phép xem. | path `publicId: integer 1..2147483647`<br>body? `{originalText?: string 0..15000, audioId?: string 0..128}` | 201 data `SkillSubmission`<br>Lỗi 400, 401, 404, 409 |

## API speaking-questions

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `DELETE /api/speaking-questions/:id`<br>JWT · M | Xóa câu hỏi khỏi bộ<br>Chỉ tác giả học liệu. | path `publicId: integer 1..9007199254740991` | 200 data `{id: integer 1..9007199254740991, deleted: boolean}`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-questions/:id`<br>JWT · M | Đọc một câu hỏi nói | path `publicId: integer 1..9007199254740991` | 200 data `BankQuestion`<br>Lỗi 400, 401, 404 |
| `PATCH /api/speaking-questions/:id/reorder`<br>JWT · M | Gửi orderNo từ 1 để đổi vị trí<br>Chỉ tác giả học liệu. | path `publicId: integer 1..9007199254740991`<br>body `{questionText?: string 1..1000, prepTimeSec?: integer 1..9007199254740991 hoặc null, timeLimitSec?: integer 1..9007199254740991 hoặc null, questionType?: string 0..60, explanation?: string 0..1000 hoặc null, sampleAnswer?: string 0..3000 hoặc null, expectedAnswerJson?: JSON, hintsJson?: JSON, orderNo?: integer 1..9007199254740991, options?: [{optionText: string 1..1000, isCorrect?: boolean}] ..8}` | 200 data `BankQuestion`<br>Lỗi 400, 401, 404 |
| `PATCH /api/speaking-questions/:id`<br>JWT · M | Sửa câu hỏi hoặc thay toàn bộ lựa chọn<br>Chỉ tác giả học liệu. | path `publicId: integer 1..9007199254740991`<br>body `{questionText?: string 1..1000, prepTimeSec?: integer 1..9007199254740991 hoặc null, timeLimitSec?: integer 1..9007199254740991 hoặc null, questionType?: string 0..60, explanation?: string 0..1000 hoặc null, sampleAnswer?: string 0..3000 hoặc null, expectedAnswerJson?: JSON, hintsJson?: JSON, orderNo?: integer 1..9007199254740991, options?: [{optionText: string 1..1000, isCorrect?: boolean}] ..8}` | 200 data `BankQuestion`<br>Lỗi 400, 401, 404, 409 |

## API speaking-recordings

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `DELETE /api/speaking-recordings/:id`<br>JWT · M | Gỡ bản ghi khỏi nháp<br>Chỉ chủ lượt nói. Lượt phải còn nháp. | path `publicId: integer 1..2147483647` | 200 data `{deleted: boolean, id: integer 1..2147483647, attemptId: integer 1..2147483647}`<br>Lỗi 400, 401, 404, 409 |
| `GET /api/speaking-recordings/:id/playback-meta`<br>JWT · M | Đọc thời lượng, MIME và nguồn âm thanh<br>Chỉ chủ lượt nói. | path `publicId: integer 1..2147483647` | 200 data `ClipPlayback`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-recordings/:id/signed-url`<br>JWT · M | Lấy URL tạm để phát<br>Chỉ chủ lượt nói. | path `publicId: integer 1..2147483647` | 200 data `ClipPlayback`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-recordings/:id/waveform`<br>JWT · M | Xem dạng sóng nếu có<br>Chỉ chủ lượt nói. | path `publicId: integer 1..2147483647` | 200 data `ClipPlayback`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-recordings/:id`<br>JWT · M | Đọc bản ghi<br>Chỉ chủ lượt nói. | path `publicId: integer 1..2147483647` | 200 data `ClipPlayback`<br>Lỗi 400, 401, 404 |
| `PATCH /api/speaking-recordings/:id`<br>JWT · M | Đổi nguồn, dạng sóng, thời lượng hoặc chọn làm bản chính<br>Chỉ chủ lượt nói. Lượt phải còn nháp. | path `publicId: integer 1..2147483647`<br>body `{source?: string 0..40, durationSec?: number 0..3600 hoặc null, waveformJson?: [number] ..2048 hoặc null, isPrimary?: boolean}` | 200 data `SpeechClip`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/speaking-recordings/:id/reprocess`<br>JWT · M | Tính lại thời lượng và dạng sóng với WAV PCM 16 bit được hỗ trợ<br>Chỉ chủ lượt nói. | path `publicId: integer 1..2147483647` | 200 data `SpeechClip`<br>Lỗi 400, 401, 404, 409, 502, 503 |
| `POST /api/speaking-recordings/:id/set-primary`<br>JWT · M | Chọn làm bản ghi chính<br>Chỉ chủ lượt nói. Lượt phải còn nháp. | path `publicId: integer 1..2147483647` | 200 data `SpeechClip`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/speaking-recordings/:id/upload-complete`<br>JWT · M | Xác nhận tệp đã tải lên<br>Chỉ chủ lượt nói. Lượt phải còn nháp. | path `publicId: integer 1..2147483647`<br>body? `{isPrimary?: boolean}` | 200 data `SpeechClip`<br>Lỗi 400, 401, 404, 409 |

## API speaking-submissions

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `DELETE /api/speaking-submissions/:id`<br>JWT · M | Chỉ xóa bài còn ở trạng thái DRAFT<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `{deleted: true}`<br>Lỗi 400, 401, 404, 409 |
| `GET /api/speaking-submissions/:id/attempts`<br>JWT · M | Lượt nói của mình cùng đề với bài nộp<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `{submissionId: integer 1..2147483647, attempts: [{id: integer 1..2147483647, status: string, overallScore: number hoặc null, startedAt: string(date-time)}]}`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-submissions/:id/feedback`<br>JWT · M | Phản hồi cho bài nói đã chấm<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `SubmissionFeedback`<br>Lỗi 400, 401, 404, 409 |
| `GET /api/speaking-submissions/:id/final-recording`<br>JWT · M | Đọc thông tin bản ghi gắn với bài nộp<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `{submissionId: integer 1..2147483647, recording: {id: string, mimeType: string, audioUrl: string} hoặc null}`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-submissions/:id/result`<br>JWT · M | Xem bài nói và kết quả hiện có<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `SubmissionStatus`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-submissions/:id/score-breakdown`<br>JWT · M | Phân tích điểm bài nói đã chấm<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `SubmissionFeedback`<br>Lỗi 400, 401, 404, 409 |
| `GET /api/speaking-submissions/:id/status`<br>JWT · M | Đọc trạng thái hiện tại của bài nộp<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `SubmissionStatus`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-submissions/:id/transcript`<br>JWT · M | Transcript của bài nói và các đoạn<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `{submissionId: integer 1..2147483647, transcript: string hoặc null, segments: [{text: string, startSec: number, endSec: number}]}`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-submissions/:id`<br>JWT · M | Xem bài làm và trạng thái xử lý<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `SubmissionStatus`<br>Lỗi 400, 401, 404 |
| `PATCH /api/speaking-submissions/:id/final-attempt`<br>JWT · M | Chọn lượt có bản ghi cùng đề cho bản nháp<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647`<br>body `{finalAttemptId: integer 1..2147483647} hoặc {attemptId: integer 1..2147483647}` | 200 data `{submissionId: integer 1..2147483647, finalAttemptId: integer 1..2147483647}`<br>Lỗi 400, 401, 404, 409 |
| `PATCH /api/speaking-submissions/:id/submit`<br>JWT · M | Nộp bản nháp, gọi lại trả bài đã nộp<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. Cần audioId của mình đã lưu hoặc gửi kèm. | path `publicId: integer 1..2147483647`<br>body? `{originalText?: string 0..15000, audioId?: string 0..128}` | 200 data `SkillSubmission`<br>Lỗi 400, 401, 404, 409 |
| `PATCH /api/speaking-submissions/:id`<br>JWT · M | Cập nhật bài khi còn DRAFT<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647`<br>body? `{originalText?: string 0..15000, audioId?: string 0..128}` | 200 data `SkillSubmission`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/speaking-submissions/:id/duplicate`<br>JWT · M | Sao chép nội dung thành lượt nháp mới<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 201 data `SkillSubmission`<br>Lỗi 400, 401, 404 |
| `POST /api/speaking-submissions/:id/reopen-as-draft`<br>JWT · M | Mở bản sao để sửa, giữ nguyên lượt gốc<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 201 data `SkillSubmission`<br>Lỗi 400, 401, 404 |
| `POST /api/speaking-submissions/:id/retry-ai`<br>JWT · M | Yêu cầu chấm lại bài đã nộp nếu chưa hoàn tất<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. Phải nộp trước. Lượt đã chấm trả lại kết quả cũ. | path `publicId: integer 1..2147483647` | 200 data `SkillSubmission`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |

## API speaking-transcript-segments

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `DELETE /api/speaking-transcript-segments/:id`<br>JWT · M | Xóa đoạn lời nói<br>Chỉ chủ lượt nói. | path `publicId: integer 1..2147483647` | 200 data `{id: integer 1..2147483647, deleted: boolean}`<br>Lỗi 400, 401, 404 |
| `GET /api/speaking-transcript-segments/:id`<br>JWT · M | Xem đoạn lời nói<br>Chỉ chủ lượt nói. | path `publicId: integer 1..2147483647` | 200 data `SpeechSegment`<br>Lỗi 400, 401, 404 |
| `PATCH /api/speaking-transcript-segments/:id`<br>JWT · M | Sửa đoạn lời nói, endSec không nhỏ hơn startSec<br>Chỉ chủ lượt nói. | path `publicId: integer 1..2147483647`<br>body? `{text?: string 0..1500, normalizedText?: string 0..1500 hoặc null, startSec?: number 0.. hoặc null, endSec?: number 0.. hoặc null, issueType?: string 0..60, message?: string 0..1500, suggestion?: string 0..1500 hoặc null, segmentIndex?: integer 0..}` | 200 data `SpeechSegment`<br>Lỗi 400, 401, 404 |

## API study

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/study/audio/:id`<br>JWT | Nghe audio được cấp quyền | path `id: string` | 200 data `{mimeType: string, data: string} hoặc {mimeType: string, url: string}`<br>Lỗi 400, 401, 404, 502, 503 |
| `GET /api/study/lessons/:id/attempts`<br>JWT | Lịch sử bài luyện và điểm đã công bố của người dùng hiện tại | path `id: string` | 200 data `[object]`<br>Lỗi 400, 401, 404 |
| `GET /api/study/lessons/:id`<br>JWT | Chi tiết bài luyện theo mã số hoặc slug | path `id: string` | 200 data `object`<br>Lỗi 400, 401, 404 |
| `GET /api/study/lessons`<br>JWT | Danh sách bài luyện | query `page?: integer 1.. = 1`<br>query `q?: string ..100`<br>query `skill?: READING / LISTENING / SPEAKING / WRITING` | 200 data `Page`<br>Lỗi 400, 401 |
| `POST /api/study/attempts/:id/feedback`<br>JWT | Chấm bài nói hoặc bài viết đã nộp | path `id: string` | 200 data `object`<br>Lỗi 400, 401, 409, 429, 502, 503 |
| `POST /api/study/audio`<br>JWT | Tải bản ghi riêng trước khi nộp bài | body `{mimeType: audio/mp4 / audio/m4a / audio/x-m4a / audio/mpeg / audio/wav / audio/webm / audio/ogg, data: string(base64)}` | 201 data `{id: string, mimeType: string, provider: database / supabase}`<br>Lỗi 400, 401, 413, 429, 502 |
| `POST /api/study/lessons/:id/assessment`<br>JWT | Nộp bài luyện nhanh theo thứ tự câu hỏi | path `id: string`<br>body `{answers: [integer -1..4]}` | 201 data `object`<br>Lỗi 400, 401, 404 |
| `POST /api/study/lessons/:id/submission`<br>JWT | Lưu nháp hoặc nộp Writing (text) hay Speaking (audioId). Gửi attemptId khi cập nhật nháp.<br>Khi nộp cần text cho Writing hoặc audioId thuộc người nộp cho Speaking. Chỉ sửa được nháp của mình. | path `id: string`<br>body `{text?: string ..15000, audioId?: string, attemptId?: string, submit: boolean}` | 200/201 data `StudySubmission`<br>Lỗi 400, 401, 404, 409, 413 |

## API user-levels

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/user-levels`<br>Công khai · M | Liệt kê sáu mức từ A1 đến C2 | — | 200 data `[UserLevel]`<br>Lỗi 400 |

## API users

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/users/me`<br>JWT · M | Đọc hồ sơ của phiên đăng nhập | — | 200 data `LearnerProfile`<br>Lỗi 400, 401 |
| `PUT /api/users/me`<br>JWT · M | Cập nhật các trường hồ sơ được gửi<br>Chọn levelId mới sẽ tách mức đang học khỏi kết quả đầu vào. | body `{fullName?: string 2..60, nativeLang?: vi / en / other, targetLang?: "en", avatarUrl?: string ~ ^https:// 0..2000 hoặc null, levelId?: integer 1..6 hoặc null}` | 200 data `LearnerProfile`<br>Lỗi 400, 401 |

## API words

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/words/:id`<br>JWT · M | Tra chính xác từ tiếng Anh, bỏ qua hoa thường<br>id là từ cần tra. Trả trực tiếp đối tượng từ vựng. | path `id: string` | 200 `DictionaryEntry`<br>Lỗi 400, 401, 404 |
| `GET /api/words`<br>JWT · M | Tra từ tiếng Anh trong WordNet<br>Chọn en và bỏ qua level để nhận danh sách từ. | query `page?: integer 1..200000 = 1`<br>query `limit?: integer 1..100 = 20`<br>query `search?: string 0..120`<br>query `languageCode?: string = "en"`<br>query `level?: integer` | 200 `{data: [DictionaryEntry], metadata: {page: integer, limit: integer, total: integer, totalPages: integer}}`<br>Lỗi 400, 401 |

## API writing

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/writing/results/:id`<br>JWT | Xem phiếu Writing theo mã lượt đã nộp | path `id: string` | 200 data `{attempt: {id: string, publicId: integer 1..2147483647, lesson: {id: string, title: string}, submittedAt: string(date-time)}, review: {score: integer 0..100, comment: string 1..4000, criteria: [{name: string 1..120, score: integer 0..100, comment: string 0..500}] ..8, suggestedText: string hoặc null, publishedAt: string(date-time)}, text: string}`<br>Lỗi 400, 401, 404 |
| `GET /api/writing/results`<br>JWT | Kết quả Writing của mình đã công bố | query `page?: integer 1..10000 = 1` | 200 data `{items: [{attempt: {id: string, publicId: integer 1..2147483647, lesson: {id: string, title: string}, submittedAt: string(date-time)}, score: integer 0..100, publishedAt: string(date-time)}], hasMore: boolean}`<br>Lỗi 400, 401 |

## API writing-prompts

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `GET /api/writing-prompts/:id/my-latest-submission`<br>JWT · M | Bài vừa sửa gần nhất, trả null nếu chưa có | path `publicId: integer 1..2147483647`<br>query `page?: integer 1..100000 = 1`<br>query `limit?: integer 1..100 = 20` | 200 data `SkillSubmission hoặc null`<br>Lỗi 400, 401, 404 |
| `GET /api/writing-prompts/:id/related`<br>JWT · M | Đề viết khác ở mức đang học | path `publicId: integer 1..2147483647`<br>query `limit?: integer 1..50 = 6` | 200 data `{basePrompt: SubmissionPrompt, items: [SubmissionPrompt]}`<br>Lỗi 400, 401, 404 |
| `GET /api/writing-prompts/:id/submissions/mine`<br>JWT · M | Lịch sử bài nộp của mình theo đề | path `publicId: integer 1..2147483647`<br>query `page?: integer 1..100000 = 1`<br>query `limit?: integer 1..100 = 20` | 200 data `SubmissionPage`<br>Lỗi 400, 401, 404 |
| `POST /api/writing-prompts/:id/ai/analyze`<br>JWT · M | Hỗ trợ chuẩn bị bài viết | path `publicId: integer 1..2147483647`<br>body? `object` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/brainstorm`<br>JWT · M | Hỗ trợ chuẩn bị bài viết | path `publicId: integer 1..2147483647`<br>body? `object` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/checklist`<br>JWT · M | Hỗ trợ chuẩn bị bài viết | path `publicId: integer 1..2147483647`<br>body? `object` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/draft/change-tone`<br>JWT | Góp ý bản nháp đang soạn. Đổi giọng văn và hỏi trợ lý cần trường context. | path `publicId: integer 1..2147483647`<br>body `{text: string 1..15000, context?: string ..1500}` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 413, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/draft/coach-chat`<br>JWT | Góp ý bản nháp đang soạn. Đổi giọng văn và hỏi trợ lý cần trường context. | path `publicId: integer 1..2147483647`<br>body `{text: string 1..15000, context?: string ..1500}` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 413, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/draft/coherence-check`<br>JWT | Góp ý bản nháp đang soạn. Đổi giọng văn và hỏi trợ lý cần trường context. | path `publicId: integer 1..2147483647`<br>body `{text: string 1..15000, context?: string ..1500}` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 413, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/draft/expand`<br>JWT | Góp ý bản nháp đang soạn. Đổi giọng văn và hỏi trợ lý cần trường context. | path `publicId: integer 1..2147483647`<br>body `{text: string 1..15000, context?: string ..1500}` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 413, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/draft/grammar-check`<br>JWT | Góp ý bản nháp đang soạn. Đổi giọng văn và hỏi trợ lý cần trường context. | path `publicId: integer 1..2147483647`<br>body `{text: string 1..15000, context?: string ..1500}` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 413, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/draft/improve`<br>JWT | Góp ý bản nháp đang soạn. Đổi giọng văn và hỏi trợ lý cần trường context. | path `publicId: integer 1..2147483647`<br>body `{text: string 1..15000, context?: string ..1500}` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 413, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/draft/lexical-upgrade`<br>JWT | Góp ý bản nháp đang soạn. Đổi giọng văn và hỏi trợ lý cần trường context. | path `publicId: integer 1..2147483647`<br>body `{text: string 1..15000, context?: string ..1500}` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 413, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/draft/paragraph-feedback`<br>JWT | Góp ý bản nháp đang soạn. Đổi giọng văn và hỏi trợ lý cần trường context. | path `publicId: integer 1..2147483647`<br>body `{text: string 1..15000, context?: string ..1500}` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 413, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/draft/sentence-rewrite`<br>JWT | Góp ý bản nháp đang soạn. Đổi giọng văn và hỏi trợ lý cần trường context. | path `publicId: integer 1..2147483647`<br>body `{text: string 1..15000, context?: string ..1500}` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 413, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/draft/shorten`<br>JWT | Góp ý bản nháp đang soạn. Đổi giọng văn và hỏi trợ lý cần trường context. | path `publicId: integer 1..2147483647`<br>body `{text: string 1..15000, context?: string ..1500}` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 413, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/draft/spell-check`<br>JWT | Góp ý bản nháp đang soạn. Đổi giọng văn và hỏi trợ lý cần trường context. | path `publicId: integer 1..2147483647`<br>body `{text: string 1..15000, context?: string ..1500}` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 413, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/draft/task-response-check`<br>JWT | Góp ý bản nháp đang soạn. Đổi giọng văn và hỏi trợ lý cần trường context. | path `publicId: integer 1..2147483647`<br>body `{text: string 1..15000, context?: string ..1500}` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 413, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/examples`<br>JWT · M | Hỗ trợ chuẩn bị bài viết | path `publicId: integer 1..2147483647`<br>body? `object` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/outline`<br>JWT · M | Hỗ trợ chuẩn bị bài viết | path `publicId: integer 1..2147483647`<br>body? `object` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/phrase-bank`<br>JWT · M | Hỗ trợ chuẩn bị bài viết | path `publicId: integer 1..2147483647`<br>body? `object` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/simplify`<br>JWT · M | Hỗ trợ chuẩn bị bài viết | path `publicId: integer 1..2147483647`<br>body? `object` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/thesis`<br>JWT · M | Hỗ trợ chuẩn bị bài viết | path `publicId: integer 1..2147483647`<br>body? `object` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/topic-sentences`<br>JWT · M | Hỗ trợ chuẩn bị bài viết | path `publicId: integer 1..2147483647`<br>body? `object` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/translate`<br>JWT · M | Hỗ trợ chuẩn bị bài viết | path `publicId: integer 1..2147483647`<br>body? `object` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-prompts/:id/ai/vocab-pack`<br>JWT · M | Hỗ trợ chuẩn bị bài viết | path `publicId: integer 1..2147483647`<br>body? `object` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-prompts/:id/submissions`<br>JWT · M | Tạo nháp mới cho đề<br>Chỉ đề đã công bố và được phép xem. | path `publicId: integer 1..2147483647`<br>body? `{originalText?: string 0..15000}` | 201 data `SkillSubmission`<br>Lỗi 400, 401, 404, 409 |

## API writing-submissions

| Phương thức và quyền | Mục đích và điều kiện | Đầu vào | Phản hồi HTTP |
|---|---|---|---|
| `DELETE /api/writing-submissions/:id`<br>JWT · M | Chỉ xóa bài còn ở trạng thái DRAFT<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `{deleted: true}`<br>Lỗi 400, 401, 404, 409 |
| `GET /api/writing-submissions/:id/ai/band-estimate`<br>JWT · M | Xem phân tích bài viết đã chấm | path `publicId: integer 1..2147483647` | 200 data `object`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |
| `GET /api/writing-submissions/:id/ai/cohesion-analysis`<br>JWT · M | Xem phân tích bài viết đã chấm | path `publicId: integer 1..2147483647` | 200 data `object`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |
| `GET /api/writing-submissions/:id/ai/error-map`<br>JWT · M | Xem phân tích bài viết đã chấm | path `publicId: integer 1..2147483647` | 200 data `object`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |
| `GET /api/writing-submissions/:id/ai/feedback`<br>JWT · M | Phản hồi AI của bài đã hoàn thành<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `SubmissionFeedback`<br>Lỗi 400, 401, 404, 409 |
| `GET /api/writing-submissions/:id/ai/grammar-analysis`<br>JWT · M | Xem phân tích bài viết đã chấm | path `publicId: integer 1..2147483647` | 200 data `object`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |
| `GET /api/writing-submissions/:id/ai/improved-version`<br>JWT · M | Xem phân tích bài viết đã chấm | path `publicId: integer 1..2147483647` | 200 data `object`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |
| `GET /api/writing-submissions/:id/ai/paragraph-breakdown`<br>JWT · M | Xem phân tích bài viết đã chấm | path `publicId: integer 1..2147483647` | 200 data `object`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |
| `GET /api/writing-submissions/:id/ai/rubric`<br>JWT · M | Các tiêu chí chấm của bài đã hoàn thành<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `SubmissionFeedback`<br>Lỗi 400, 401, 404, 409 |
| `GET /api/writing-submissions/:id/ai/status`<br>JWT · M | Trạng thái AI theo trạng thái bài viết<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `SubmissionStatus`<br>Lỗi 400, 401, 404 |
| `GET /api/writing-submissions/:id/ai/task-achievement`<br>JWT · M | Xem phân tích bài viết đã chấm | path `publicId: integer 1..2147483647` | 200 data `object`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |
| `GET /api/writing-submissions/:id/ai/vocab-analysis`<br>JWT · M | Xem phân tích bài viết đã chấm | path `publicId: integer 1..2147483647` | 200 data `object`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |
| `GET /api/writing-submissions/:id/status`<br>JWT · M | Đọc trạng thái hiện tại của bài nộp<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `SubmissionStatus`<br>Lỗi 400, 401, 404 |
| `GET /api/writing-submissions/:id`<br>JWT · M | Xem bài làm và trạng thái xử lý<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 200 data `SubmissionStatus`<br>Lỗi 400, 401, 404 |
| `PATCH /api/writing-submissions/:id/submit`<br>JWT · M | Nộp bản nháp, gọi lại trả bài đã nộp<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. Cần originalText trong nháp hoặc body. | path `publicId: integer 1..2147483647`<br>body? `{originalText?: string 0..15000}` | 200 data `SkillSubmission`<br>Lỗi 400, 401, 404, 409 |
| `PATCH /api/writing-submissions/:id`<br>JWT · M | Cập nhật bài khi còn DRAFT<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647`<br>body? `{originalText?: string 0..15000}` | 200 data `SkillSubmission`<br>Lỗi 400, 401, 404, 409 |
| `POST /api/writing-submissions/:id/ai/change-tone`<br>JWT · M | Điều chỉnh giọng văn trên bài đã lưu<br>Chỉ chủ bài có văn bản đã lưu. Tùy chọn được gửi kèm nội dung bài cho AI. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-submissions/:id/ai/coach-chat`<br>JWT · M | Trao đổi với trợ lý về bài viết trên bài đã lưu<br>Chỉ chủ bài có văn bản đã lưu. Tùy chọn được gửi kèm nội dung bài cho AI. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-submissions/:id/ai/coherence-check`<br>JWT · M | Phân tích liên kết đoạn văn trên bài đã lưu<br>Chỉ chủ bài có văn bản đã lưu. Tùy chọn được gửi kèm nội dung bài cho AI. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-submissions/:id/ai/create-flashcards`<br>JWT · M | Sinh thẻ từ bài viết để xem trước<br>Chỉ chủ bài có văn bản đã lưu. Tùy chọn được gửi kèm nội dung bài cho AI. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `{cards: [{front: string 1..180, back: string 1..500}] 1..12}`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-submissions/:id/ai/evaluate`<br>JWT · M | Chấm bài viết đã nộp<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. Phải nộp trước. Lượt đã chấm trả lại kết quả cũ. | path `publicId: integer 1..2147483647` | 200 data `SkillSubmission`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |
| `POST /api/writing-submissions/:id/ai/expand`<br>JWT · M | Mở rộng lập luận trên bài đã lưu<br>Chỉ chủ bài có văn bản đã lưu. Tùy chọn được gửi kèm nội dung bài cho AI. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-submissions/:id/ai/generate-practice`<br>JWT · M | Sinh câu luyện tập từ bài viết, chỉ số đáp án bắt đầu từ 0<br>Chỉ chủ bài có văn bản đã lưu. Tùy chọn được gửi kèm nội dung bài cho AI. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `{questions: [{prompt: string 1..400, options: [string 1..200] 2..5, answer: integer 0.., explanation: string 0..500}] 1..5}`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-submissions/:id/ai/grammar-check`<br>JWT · M | Giải thích lỗi ngữ pháp trên bài đã lưu<br>Chỉ chủ bài có văn bản đã lưu. Tùy chọn được gửi kèm nội dung bài cho AI. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-submissions/:id/ai/improve`<br>JWT · M | Đề xuất cách chỉnh bài trên bài đã lưu<br>Chỉ chủ bài có văn bản đã lưu. Tùy chọn được gửi kèm nội dung bài cho AI. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-submissions/:id/ai/lexical-upgrade`<br>JWT · M | Đề xuất từ sát nghĩa hơn trên bài đã lưu<br>Chỉ chủ bài có văn bản đã lưu. Tùy chọn được gửi kèm nội dung bài cho AI. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-submissions/:id/ai/paragraph-feedback`<br>JWT · M | Góp ý cho đoạn văn trên bài đã lưu<br>Chỉ chủ bài có văn bản đã lưu. Tùy chọn được gửi kèm nội dung bài cho AI. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-submissions/:id/ai/sentence-rewrite`<br>JWT · M | Gợi ý viết lại câu trên bài đã lưu<br>Chỉ chủ bài có văn bản đã lưu. Tùy chọn được gửi kèm nội dung bài cho AI. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-submissions/:id/ai/shorten`<br>JWT · M | Rút gọn nội dung trên bài đã lưu<br>Chỉ chủ bài có văn bản đã lưu. Tùy chọn được gửi kèm nội dung bài cho AI. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-submissions/:id/ai/spell-check`<br>JWT · M | Soát chính tả trên bài đã lưu<br>Chỉ chủ bài có văn bản đã lưu. Tùy chọn được gửi kèm nội dung bài cho AI. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-submissions/:id/ai/task-response-check`<br>JWT · M | Đối chiếu yêu cầu đề trên bài đã lưu<br>Chỉ chủ bài có văn bản đã lưu. Tùy chọn được gửi kèm nội dung bài cho AI. | path `publicId: integer 1..2147483647`<br>body? `LearnerOptions` | 200 data `TutorReply`<br>Lỗi 400, 401, 404, 429, 502, 503 |
| `POST /api/writing-submissions/:id/duplicate`<br>JWT · M | Sao chép nội dung thành lượt nháp mới<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 201 data `SkillSubmission`<br>Lỗi 400, 401, 404 |
| `POST /api/writing-submissions/:id/reopen-as-draft`<br>JWT · M | Mở bản sao để sửa, giữ nguyên lượt gốc<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. | path `publicId: integer 1..2147483647` | 201 data `SkillSubmission`<br>Lỗi 400, 401, 404 |
| `POST /api/writing-submissions/:id/retry-ai`<br>JWT · M | Yêu cầu chấm lại bài đã nộp nếu chưa hoàn tất<br>Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh. Phải nộp trước. Lượt đã chấm trả lại kết quả cũ. | path `publicId: integer 1..2147483647` | 200 data `SkillSubmission`<br>Lỗi 400, 401, 404, 409, 429, 502, 503 |

## Models

| Tên | Kiểu và trường |
|---|---|
| `Account` | `{id: string, name: string, email: string(email), role: LEARNER / ADMIN, level: string, nativeLang: string, targetLang: string, createdAt: string(date-time), preferences: JSON, onboardedAt: string(date-time) hoặc null, fullName?: string}` |
| `AssessmentAnswers` | `{answers?: [{questionId: integer 1..2147483647, selectedOptionId?: integer 1..2147483647, optionId?: integer 1..2147483647, answerText?: string 0..500}] ..40 hoặc {[key]: string hoặc integer hoặc null}, answersJson?: [{questionId: integer 1..2147483647, selectedOptionId?: integer 1..2147483647, optionId?: integer 1..2147483647, answerText?: string 0..500}] ..40 hoặc {[key]: string hoặc integer hoặc null}}` |
| `AssessmentAttempt` | `{id: integer 1..2147483647, userId: string, passageId: integer 1..2147483647, audioId: integer 1..2147483647, assessmentId: integer 1..2147483647, startedAt: string(date-time), finishedAt: string(date-time) hoặc null, score: number hoặc null, timeSpentSec: integer hoặc null, answersJson: [{questionId: integer 1..2147483647, selectedOptionId?: integer 1..2147483647, optionId?: integer 1..2147483647, answerText?: string 0..500}], questions: [BankQuestion]}` |
| `AssessmentDetail` | `{id: integer 1..2147483647, title: string 1..120, isActive: boolean, createdAt: string(date-time), questionCount: integer, audioId: integer 1..2147483647, passageId: integer 1..2147483647, questions: [BankQuestion], assessmentId?: integer 1..2147483647}` |
| `AssessmentResult` | `{attempt: AssessmentAttempt, result: {assessmentId: integer 1..2147483647, totalGradable: integer, correctCount: integer, score: integer, questions: [{questionId: integer 1..2147483647, questionType: string, selectedOptionId: integer 1..2147483647 hoặc null, correctOptionIds: [integer 1..2147483647], isCorrect: boolean, explanation: string hoặc null}]} hoặc null}` |
| `AssessmentScore` | `{attemptId: integer 1..2147483647, assessmentId: integer 1..2147483647, totalGradable: integer, correctCount: integer, score: integer, questions: [{questionId: integer 1..2147483647, questionType: string, selectedOptionId: integer 1..2147483647 hoặc null, correctOptionIds: [integer 1..2147483647], isCorrect: boolean, explanation: string hoặc null}]}` |
| `AssessmentSummary` | `{id: integer 1..2147483647, title: string 1..120, isActive: boolean, createdAt: string(date-time), questionCount: integer, audioId: integer 1..2147483647, passageId: integer 1..2147483647}` |
| `AuthoredQuestion` | `{questionText: string 1..1000, questionType: MCQ / TF / FILL / SHORT / ORDERING, id?: integer 1..2147483647, options?: [{optionText: string 1..500, isCorrect: boolean, id?: integer 1..2147483647}] 2..8, explanation?: string 0..1000 hoặc null, answerText?: string 1..500}` |
| `BankOption` | `{id: integer 1..9007199254740991, optionText: string, isCorrect?: boolean}` |
| `BankQuestion` | `{id: integer 1..9007199254740991, questionText: string 1..1000, options: [BankOption], prepTimeSec?: integer 1..9007199254740991 hoặc null, timeLimitSec?: integer 1..9007199254740991 hoặc null, questionType?: string 0..60, explanation?: string 0..1000 hoặc null, sampleAnswer?: string 0..3000 hoặc null, expectedAnswerJson?: JSON, hintsJson?: JSON, orderNo?: integer 1..9007199254740991, answerText?: string}` |
| `CardProgress` | `{id: integer 1..2147483647, cardId: integer 1..2147483647, userId: string, boxNumber: integer, nextReview: string(date-time), lastPracticed: string(date-time) hoặc null}` |
| `CardStats` | `{totalCards: integer, learned: integer, newCards: integer, toReview: integer, dueToday: integer, remembered: integer, asOf: string(date-time), todayVn: string, deck?: VocabularyDeck}` |
| `ClipPlayback` | `SpeechClip & {recordingId: integer 1..2147483647, signedUrl: string hoặc null, expiresIn: 300, storagePath: string hoặc null}` |
| `ContentDetail` | `{plainText?: string 0..10000, transcript?: string 0..10000, promptText?: string 0..10000, audioUrl?: string, wordCount?: integer 0.., sampleAnswer?: string 0..10000, accent?: string 0..10000, speedLevel?: string 0..10000, durationSec?: number 0.., expectedPointsJson?: JSON, constraintsJson?: JSON, structuredJson?: JSON, transcriptJson?: JSON}` |
| `ContentItem` | `{id: integer 1..2147483647, lessonId: string, title: string, description: string, contentType: READING / LISTENING / SPEAKING / WRITING, status: DRAFT / PUBLISHED / ARCHIVED, isPublic: boolean, category: Topic, categoryId: integer 1..2147483647, authorId: string hoặc null, sourceLang: string, targetLang: string, difficultyScore: number hoặc null, level?: UserLevel, levelId?: integer 1..6, estimatedCefr?: A1 / A2 / B1 / B2 / C1 / C2, readingPassage?: ContentDetail hoặc null, listeningAudio?: ContentDetail hoặc null, speakingPrompt?: ContentDetail hoặc null, writingPrompt?: ContentDetail hoặc null}` |
| `ContentPage` | `{items: [ContentItem], total: integer, page: integer, limit: integer, totalPages: integer}` |
| `DictionaryEntry` | `{id: string, word: string, definition: string, exampleSentence: string hoặc null, ipa: null, imageUrl: null, audioUrl: null, level: null, languageCode: "en"}` |
| `ExamAttempt` | `{id: string, examId: string, title: string, savedSet: boolean, audio: string hoặc null, passage: string, answers: [integer], revision: integer, expiresAt: string(date-time), serverTime: string(date-time), correct: integer hoặc null, submittedAt: string(date-time) hoặc null, questions: [{prompt: string, options: [string], recording?: {audio: string, sourceUrl: string, license: {name: string, url: string}}, context?: string, correct?: integer, explanation?: string}], paper?: object}` |
| `ExamSummary` | `{id: string, title: string, tags: [string], durationMin: integer, questions: integer, paper?: object}` |
| `LearnerOptions` | `object` |
| `LearnerProfile` | `{id: string, email: string, fullName: string, nativeLang: string, targetLang: string, avatarUrl: string hoặc null, createdAt: string(date-time), level?: UserLevel}` |
| `LessonDetail` | `{id: integer 1..2147483647, contentItemId: integer 1..2147483647, contentItem: {id: integer 1..2147483647, title: string, authorId: string hoặc null, status: string, isPublic: boolean, description: string}, transcriptJson: {segments: [{startSec: number, text: string}]}, transcript?: string, promptText?: string, sampleAnswer?: string, expectedPointsJson?: JSON, reason?: string}` |
| `LessonState` | `{audioId: integer 1..2147483647, promptId: integer 1..2147483647, contentItemId: integer 1..2147483647, canSubmit: boolean, canReplay: boolean, maxReplays: null, transcriptVisible: boolean, transcriptAvailable: boolean, completedAttempts: integer, currentAttempt: {id: integer 1..2147483647, status: string} hoặc null, notes: integer, bookmarks: integer, highlights: integer, allowTranscriptInput: boolean, speakingTimeSec: integer}` |
| `LessonStats` | `{audioId: integer 1..2147483647, promptId: integer 1..2147483647, contentItemId: integer 1..2147483647, totalAttempts: integer, totalCompletedAttempts: integer, averageScore: number hoặc null, bestScore: number hoặc null}` |
| `NewCard` | `{word: string 1..180, translation?: string 1..500, definition?: string 0..500 hoặc null, phonetic?: string 0..500 hoặc null, pos?: string 0..500 hoặc null, exampleSentence?: string 0..500 hoặc null, imageUrl?: string ~ ^https:// hoặc null, audioUrl?: string ~ ^https:// hoặc null} (cần translation hoặc {definition: string 1..500})` |
| `Page` | `{items: [object], hasMore: boolean}` |
| `PassageWord` | `{languageCode: "en", meaningNative: string 0..500 hoặc null, note: string 0..1000 hoặc null, wordId: string 0..180 hoặc null, id: integer 1..2147483647, userId: string, passageId: integer 1..2147483647, surfaceForm: string, createdAt: string(date-time), word: {id: string, definition: string hoặc null} hoặc null}` |
| `PersonalAnnotation` | `{id: integer 1..2147483647, userId: string, passageId: integer 1..2147483647, audioId: integer 1..2147483647, type: HIGHLIGHT / NOTE / BOOKMARK, rangeStart: integer 0.. hoặc null, rangeEnd: integer 0.. hoặc null, sentenceId: string hoặc null, noteText: string, quote: string, pinned: boolean, archived: boolean, createdAt: string(date-time)}` |
| `Session` | `{user: Account, token: string, refreshToken: string, expiresAt: integer, id?: string}` |
| `SkillFeedback` | `{score: integer, strengths: [string], improvements: [string], criteria: [{name: string, score: integer, comment: string}], segments: [{second: number, comment: string}]}` |
| `SkillSubmission` | `{id: integer 1..2147483647, attemptId: string, userId: string, promptId: integer 1..2147483647, status: string, originalText: string hoặc null, audioId: string hoặc null, feedbackJson: SkillFeedback hoặc null, feedbackText: string hoặc null, score: number hoặc null, createdAt: string(date-time), submittedAt: string(date-time) hoặc null, completedAt: string(date-time) hoặc null, prompt: SubmissionPrompt}` |
| `SpeakingAssessment` | `{id: integer 1..2147483647, title: string 1..120, isActive: boolean, createdAt: string(date-time), questionCount: integer, audioId: integer 1..2147483647, assessmentId: integer 1..2147483647, promptId: integer 1..2147483647, questions: [BankQuestion], prepTimeSec?: integer 1..9007199254740991 hoặc null, timeLimitSec?: integer 1..9007199254740991 hoặc null, instructions?: string 0..3000 hoặc null, scoringRubricJson?: JSON}` |
| `SpeakingAttempt` | `SkillSubmission & {attempt: SkillSubmission, canResume: boolean, overallScore: number hoặc null, feedback: SkillFeedback hoặc null}` |
| `SpeakingTimeline` | `{attemptId: integer 1..2147483647, transcript: string hoặc null, segments: [{text: string, startSec: number, endSec: number}], feedbackSegments: [{second: number, comment: string}]}` |
| `SpeechClip` | `{id: integer 1..2147483647, attemptId: integer 1..2147483647, userId: string, source: string, audioUrl: string hoặc null, mimeType: audio/mp4 / audio/m4a / audio/x-m4a / audio/mpeg / audio/wav / audio/webm / audio/ogg, durationSec: number 0..3600 hoặc null, waveformJson: [number] ..2048 hoặc null, isPrimary: boolean, createdAt: string(date-time)}` |
| `SpeechSegment` | `{id: integer 1..2147483647, attemptId: integer 1..2147483647, segmentIndex: integer 0.., text?: string 0..1500, normalizedText?: string 0..1500 hoặc null, startSec?: number 0.. hoặc null, endSec?: number 0.. hoặc null, issueType?: string 0..60, message?: string 0..1500, suggestion?: string 0..1500 hoặc null}` |
| `SpeechSegments` | `{attemptId: integer 1..2147483647, segments: [SpeechSegment], transcript: string hoặc null}` |
| `StudySubmission` | `{id: string, publicId: integer 1..2147483647, lessonId: string, userId: string, state: DRAFT / SUBMITTED, mode: SPEAKING / WRITING, response: {text: string, audioId?: string, assignment?: string}, score: integer hoặc null, submittedAt: string(date-time) hoặc null, completedAt: string(date-time) hoặc null, createdAt: string(date-time), updatedAt: string(date-time)}` |
| `SubmissionFeedback` | `{submissionId: integer 1..2147483647, submissionStatus: string, overallScore: number hoặc null, scale: string, generatedAt: string(date-time) hoặc null, score?: integer, strengths?: [string], improvements?: [string], criteria?: [{name: string, score: integer, comment: string}], segments?: [{second: number, comment: string}]}` |
| `SubmissionPage` | `{items: [SkillSubmission], total: integer, page: integer, limit: integer, totalPages: integer}` |
| `SubmissionPrompt` | `{id: integer 1..2147483647, promptText: string, constraintsJson: JSON, sampleAnswer: string hoặc null, contentItemId: integer 1..2147483647, contentItem: {id: integer 1..2147483647, title: string, description: string, isPublic: boolean, status: string}}` |
| `SubmissionStatus` | `SkillSubmission & {submissionId: integer 1..2147483647, submissionStatus: string, aiStatus: string}` |
| `TeacherReview` | `{score: integer 0..100, comment: string 1..4000, criteria: [{name: string 1..120, score: integer 0..100, comment: string 0..500}] ..8, suggestedText: string hoặc null, placementBand: A1 / A2 / B1 / B2 hoặc null, revision: integer, updatedAt: string(date-time), publishedAt: string(date-time) hoặc null}` |
| `TimedTranscript` | `{id: integer 1..2147483647, audioId: integer 1..2147483647, transcript: string 0..10000, transcriptJson: {segments: [{startSec: number 0.., text: string 1..500}] 1..80}}` |
| `Topic` | `{id: integer 1..2147483647, type: "TOPIC", title: string}` |
| `Transcript` | `{text: string, segments: [{startSec: number 0.., text: string, endSec?: number}]}` |
| `TutorReply` | `{text: string}` |
| `UserLevel` | `{id: integer 1..6, code: A1 / A2 / B1 / B2 / C1 / C2, name: string}` |
| `VocabularyCard` | `{translation: string, definition: string, phonetic: string 0..500 hoặc null, pos: string 0..500 hoặc null, exampleSentence: string 0..500 hoặc null, imageUrl: string ~ ^https:// hoặc null, audioUrl: string ~ ^https:// hoặc null, word: string 1..180, id: integer 1..2147483647, deckId: integer 1..2147483647}` |
| `VocabularyDeck` | `{description: string 0..500 hoặc null, sourceLang: en / vi, targetLang: en / vi, isPublic: boolean, id: integer 1..2147483647, userId: string, title: string 2..100, createdAt: string(date-time)}` |
| `Word` | `{word: string, meaning: string, example?: string hoặc null}` |
