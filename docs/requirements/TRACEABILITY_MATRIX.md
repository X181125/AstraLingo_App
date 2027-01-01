# Ma trận truy vết · AstraLingo

Từ [WBS](../../WBS.md) chọn một story, đọc [tiêu chí](ACCEPTANCE_CRITERIA.md) rồi mở tệp liên quan và bài kiểm tra. Cột cuối nêu điểm cần đối chiếu khi review. Liên kết đến mã kiểm thử cho biết cách kiểm tra, [báo cáo](../testing/TEST_REPORT.md) mới ghi môi trường và kết quả thực chạy. Một số tiêu chí chỉ có bằng chứng từ mã và biên bản, hoặc còn cần thiết bị thật.

## US-01

[Khởi chạy và đo phiên bản gốc từ bản clone sạch](USER_STORIES.md#us-01) · [#11](https://github.com/X181125/AstraLingo_App/issues/11) · WBS 1.1.1 · [Xem yêu cầu](ACCEPTANCE_CRITERIA.md#us-01)

| Mã | Mã nguồn hoặc tài liệu | Cách kiểm tra | Điểm đối chiếu |
|---|---|---|---|
| US-01-AC1 | [REFACTOR.md](../../docs/REFACTOR.md) | [Bàn giao](../../docs/REFACTOR.md) | SHA gốc, phiên bản công cụ và môi trường cô lập |
| US-01-AC2 | [compose.yaml](../../compose.yaml) | [Smoke](../../scripts/docker-smoke.mjs) | Kiểm tra trạng thái bốn dịch vụ sau khi migrate và seed |
| US-01-AC3 | [checks.yml](../../.github/workflows/checks.yml) | [Số liệu](../../docs/testing/TEST_REPORT.md) | So typecheck, số ca và phạm vi từng môi trường |
| US-01-AC4 | [REFACTOR.md](../../docs/REFACTOR.md) | [Thiết kế](../../docs/architecture/SYSTEM_DESIGN.md) | Đối chiếu tập tin, điểm vào Expo và phương án hoàn tác |

## US-02

[Loại bỏ khung Android cũ và mã thừa có bằng chứng](USER_STORIES.md#us-02) · [#12](https://github.com/X181125/AstraLingo_App/issues/12) · WBS 1.1.2 · [Xem yêu cầu](ACCEPTANCE_CRITERIA.md#us-02)

| Mã | Mã nguồn hoặc tài liệu | Cách kiểm tra | Điểm đối chiếu |
|---|---|---|---|
| US-02-AC1 | [app.config.js](../../mobile/app.config.js) | [Bàn giao](../../docs/REFACTOR.md) | Khung Android gốc đã được dọn trước mốc đo ở 8c60ce3 |
| US-02-AC2 | [app](../../mobile/app) | [Cấu hình](../../mobile/test/build-config.test.ts) | Giữ route, tài nguyên được tham chiếu gián tiếp và plugin Expo |
| US-02-AC3 | [app.config.js](../../mobile/app.config.js) | [Bàn giao](../../docs/REFACTOR.md) | APK x86_64 đến màn Đăng nhập trên API 37. Chưa thử bản ký trên máy thật |
| US-02-AC4 | [prisma](../../backend/prisma) | [Bàn giao](../../docs/REFACTOR.md) | So diff với mốc gốc, đợt này giữ nguyên Prisma, seed và dữ liệu |

## US-03

[Giữ hợp đồng API, đăng nhập và quyền truy cập khi tách backend](USER_STORIES.md#us-03) · [#13](https://github.com/X181125/AstraLingo_App/issues/13) · WBS 1.1.3 · [Xem yêu cầu](ACCEPTANCE_CRITERIA.md#us-03)

| Mã | Mã nguồn hoặc tài liệu | Cách kiểm tra | Điểm đối chiếu |
|---|---|---|---|
| US-03-AC1 | [routes.ts](../../backend/src/routes.ts) | [Hợp đồng](../../backend/test/contracts.test.ts) · [API](../../backend/test/api.test.ts) | Khớp đường dẫn Express và kiểm tra schema của phản hồi mẫu |
| US-03-AC2 | [api-client.ts](../../mobile/src/core/api-client.ts) | [Phiên](../../mobile/test/session-refresh.test.ts) | Đổi token rồi thử lại tối đa một lần, xử lý khi refresh lỗi |
| US-03-AC3 | [password-reset.ts](../../backend/src/account/password-reset.ts) | [API](../../backend/test/api.test.ts) | Mã sai, hết hạn, dùng lại và thu hồi JWT cũ sau khi đổi mật khẩu |
| US-03-AC4 | [authenticated.ts](../../backend/src/account/authenticated.ts) | [API](../../backend/test/api.test.ts) | Dùng tài khoản ngoài và học viên để kiểm tra quyền đọc, nghe và chấm |

## US-04

[Tách màn hình, hook và gọi API mà vẫn giữ điều hướng Expo](USER_STORIES.md#us-04) · [#14](https://github.com/X181125/AstraLingo_App/issues/14) · WBS 1.1.4 · [Xem yêu cầu](ACCEPTANCE_CRITERIA.md#us-04)

| Mã | Mã nguồn hoặc tài liệu | Cách kiểm tra | Điểm đối chiếu |
|---|---|---|---|
| US-04-AC1 | [PracticeScreen.tsx](../../mobile/src/features/practice/PracticeScreen.tsx) | [Thiết kế](../../docs/architecture/SYSTEM_DESIGN.md) | Theo dõi từ route vào hook, phần hiển thị và client HTTP |
| US-04-AC2 | [app](../../mobile/app) | [Web](../../scripts/web-regression.mjs) | Đi qua liên kết học, lịch sử, hồ sơ và điều hướng quay lại trên web |
| US-04-AC3 | [SubmissionEditor.tsx](../../mobile/src/features/practice/SubmissionEditor.tsx) | [Web](../../scripts/web-regression.mjs) · [Bàn giao](../../docs/REFACTOR.md) | Đối chiếu giao diện sáng và tối tại 390 và 1280 px. Chờ kiểm tra bàn phím trên máy thật |
| US-04-AC4 | [usePauseOnBlur.ts](../../mobile/src/core/usePauseOnBlur.ts) | [Web](../../scripts/web-regression.mjs) | Đổi bài, thoát màn nghe và kiểm tra audio cũ dừng |

## US-05

[Duy trì mức đầu vào, Home cá nhân hóa và mở chặng đúng điều kiện](USER_STORIES.md#us-05) · [#15](https://github.com/X181125/AstraLingo_App/issues/15) · WBS 1.2.1 · [Xem yêu cầu](ACCEPTANCE_CRITERIA.md#us-05)

| Mã | Mã nguồn hoặc tài liệu | Cách kiểm tra | Điểm đối chiếu |
|---|---|---|---|
| US-05-AC1 | [placement-bank.ts](../../backend/src/progress/placement-bank.ts) | [Xếp lớp](../../backend/test/placement.ts) | Điểm bậc cao không bù bậc bị trượt. Giữ lượt Speaking khi nộp lặp |
| US-05-AC2 | [learner-level.ts](../../backend/src/progress/learner-level.ts) | [Xếp lớp](../../backend/test/placement.ts) | Điểm giáo viên cập nhật phiếu, tôn trọng mức người học đã chọn riêng |
| US-05-AC3 | [course-discovery.ts](../../backend/src/courses/course-discovery.ts) | [Lộ trình](../../backend/test/journey.ts) · [Web](../../scripts/web-regression.mjs) · [API](../../backend/test/api.test.ts) | Lọc mức, đổi truy vấn Home và chống ghi danh trùng |
| US-05-AC4 | [milestones.ts](../../backend/src/progress/milestones.ts) | [Lộ trình](../../backend/test/journey.ts) | Bốn kỹ năng cùng đạt 70 mới mở chặng. Thử lại thao tác chuyển cấp |

## US-06

[Giữ quyền học liệu, chú thích và kết quả Đọc, Nghe](USER_STORIES.md#us-06) · [#16](https://github.com/X181125/AstraLingo_App/issues/16) · WBS 1.2.2 · [Xem yêu cầu](ACCEPTANCE_CRITERIA.md#us-06)

| Mã | Mã nguồn hoặc tài liệu | Cách kiểm tra | Điểm đối chiếu |
|---|---|---|---|
| US-06-AC1 | [study.ts](../../backend/src/study/study.ts) | [API](../../backend/test/api.test.ts) | Thử chủ bài và người khác trước, sau công bố và báo cáo học liệu |
| US-06-AC2 | [passage.ts](../../backend/src/study/passage.ts) | [API](../../backend/test/api.test.ts) | Đối chiếu ghi chú và từ đã lưu theo tài khoản |
| US-06-AC3 | [RelatedListening.tsx](../../mobile/src/features/practice/RelatedListening.tsx) | [Web](../../scripts/web-regression.mjs) · [API](../../backend/test/api.test.ts) | Nhảy đến giây 4,309. Gợi ý ưu tiên cùng khóa và loại bài riêng tư |
| US-06-AC4 | [grading.ts](../../backend/src/study/grading.ts) | [Quy tắc](../../backend/test/rules.test.ts) · [API](../../backend/test/api.test.ts) | Sửa đề sau khi bắt đầu, đối chiếu lại kết quả theo bản chụp |

## US-07

[Nộp Speaking và Writing an toàn khi mạng chậm hoặc AI lỗi](USER_STORIES.md#us-07) · [#17](https://github.com/X181125/AstraLingo_App/issues/17) · WBS 1.2.3 · [Xem yêu cầu](ACCEPTANCE_CRITERIA.md#us-07)

| Mã | Mã nguồn hoặc tài liệu | Cách kiểm tra | Điểm đối chiếu |
|---|---|---|---|
| US-07-AC1 | [PracticeAudio.tsx](../../mobile/src/ui/PracticeAudio.tsx) | [Web](../../scripts/web-regression.mjs) | Chrome mô phỏng từ chối, cấp lại, nghe và ghi lại. Cần video từ thiết bị thật |
| US-07-AC2 | [usePracticeSession.ts](../../mobile/src/features/practice/usePracticeSession.ts) | [Web](../../scripts/web-regression.mjs) · [Hai vai](../../scripts/review-regression.mjs) | Tách tải bản ghi khỏi nộp bài. Giáo viên chỉ nghe được sau khi nộp |
| US-07-AC3 | [attempts.ts](../../backend/src/study/attempts.ts) | [API](../../backend/test/api.test.ts) | Cập nhật nháp sau nộp trả 409. Đếm lại số bài theo ID |
| US-07-AC4 | [feedback.ts](../../backend/src/study/feedback.ts) | [API](../../backend/test/api.test.ts) | Mô phỏng timeout và phản hồi sai. Kiểm tra lại nội dung gốc trước khi thử lại |

## US-08

[Giáo viên duyệt và trả đúng điểm cho học viên](USER_STORIES.md#us-08) · [#18](https://github.com/X181125/AstraLingo_App/issues/18) · WBS 1.2.4 · [Xem yêu cầu](ACCEPTANCE_CRITERIA.md#us-08)

| Mã | Mã nguồn hoặc tài liệu | Cách kiểm tra | Điểm đối chiếu |
|---|---|---|---|
| US-08-AC1 | [portal.js](../../admin-portal/public/portal.js) | [Portal](../../scripts/portal-regression.mjs) · [Hai vai](../../scripts/review-regression.mjs) | Đổi bài và đối chiếu mã lượt giữa màn giáo viên và Hồ sơ |
| US-08-AC2 | [writing-reviews.ts](../../backend/src/admin/writing-reviews.ts) | [API](../../backend/test/api.test.ts) · [Hai vai](../../scripts/review-regression.mjs) | Học viên chưa thấy điểm nháp 78 hoặc phân tích nội bộ |
| US-08-AC3 | [writing-reviews.ts](../../backend/src/admin/writing-reviews.ts) | [API](../../backend/test/api.test.ts) · [Hai vai](../../scripts/review-regression.mjs) | Công bố 82, kiểm tra xung đột phiên bản 409 và kết quả chính thức |
| US-08-AC4 | [placement.ts](../../backend/src/progress/placement.ts) | [Xếp lớp](../../backend/test/placement.ts) | Cần placementBand để công bố bài đầu vào, cập nhật đúng kỹ năng |

## US-09

[Bảo toàn lượt thi SAT và Mini Quiz khi tách nguồn đề](USER_STORIES.md#us-09) · [#19](https://github.com/X181125/AstraLingo_App/issues/19) · WBS 1.2.5 · [Xem yêu cầu](ACCEPTANCE_CRITERIA.md#us-09)

| Mã | Mã nguồn hoặc tài liệu | Cách kiểm tra | Điểm đối chiếu |
|---|---|---|---|
| US-09-AC1 | [exams.ts](../../backend/src/exams/exams.ts) | [API](../../backend/test/api.test.ts) | Mở lại đề, lưu đáp án rồi gửi phiên bản cũ. Đối chiếu revision và hạn |
| US-09-AC2 | [source.ts](../../backend/src/exams/source.ts) | [Quy tắc](../../backend/test/rules.test.ts) | Nguồn mô phỏng lỗi, chọn dự phòng cùng chủ đề. Hết cả hai trả 503 |
| US-09-AC3 | [lifecycle.ts](../../backend/src/exams/lifecycle.ts) | [API](../../backend/test/api.test.ts) | Chấm hai module SAT theo bản chụp và kiểm tra lịch sử |
| US-09-AC4 | [lifecycle.ts](../../backend/src/exams/lifecycle.ts) | [API](../../backend/test/api.test.ts) | Dời thời hạn trong dữ liệu thử, xác nhận lần lưu muộn không đổi điểm |

## US-10

[Giữ từ đã lưu và lịch ôn riêng của từng học viên](USER_STORIES.md#us-10) · [#20](https://github.com/X181125/AstraLingo_App/issues/20) · WBS 1.2.6 · [Xem yêu cầu](ACCEPTANCE_CRITERIA.md#us-10)

| Mã | Mã nguồn hoặc tài liệu | Cách kiểm tra | Điểm đối chiếu |
|---|---|---|---|
| US-10-AC1 | [dictionary.ts](../../backend/src/vocabulary/dictionary.ts) | [Quy tắc](../../backend/test/rules.test.ts) · [API](../../backend/test/api.test.ts) | Tra rỗng, garden và photosynthesis. Kiểm tra trang đầu và tổng số từ |
| US-10-AC2 | [flashcards.ts](../../backend/src/vocabulary/flashcards.ts) | [API](../../backend/test/api.test.ts) | Đối chiếu bộ gốc, bản sao và quyền sở hữu khi hai tài khoản tương tác |
| US-10-AC3 | [review.ts](../../backend/src/vocabulary/review.ts) | [Quy tắc](../../backend/test/rules.test.ts) · [API](../../backend/test/api.test.ts) | Ở hộp 1, bốn mức đánh giá hẹn lại sau 0, 1, 4 và 12 ngày |
| US-10-AC4 | [learning-services.ts](../../backend/src/services/learning-services.ts) | [API](../../backend/test/api.test.ts) | Tra ảnh bằng phản hồi mô phỏng. Kiểm tra dữ liệu sai và thao tác lưu riêng |

## US-11

[Tập trung cấu hình AI, email, OAuth và lưu trữ](USER_STORIES.md#us-11) · [#21](https://github.com/X181125/AstraLingo_App/issues/21) · WBS 1.3.1 · [Xem yêu cầu](ACCEPTANCE_CRITERIA.md#us-11)

| Mã | Mã nguồn hoặc tài liệu | Cách kiểm tra | Điểm đối chiếu |
|---|---|---|---|
| US-11-AC1 | [generation.ts](../../backend/src/services/generation.ts) | [Quy tắc](../../backend/test/rules.test.ts) · [API](../../backend/test/api.test.ts) | Ưu tiên OpenAI khi có cấu hình, thử chỉ Gemini và không có khóa |
| US-11-AC2 | [ai-audit.ts](../../backend/src/services/ai-audit.ts) | [API](../../backend/test/api.test.ts) | Đối chiếu trạng thái và thời lượng, kiểm tra giới hạn dữ liệu nhật ký |
| US-11-AC3 | [mail.ts](../../backend/src/account/mail.ts) | [API](../../backend/test/api.test.ts) · [Bàn giao](../../docs/REFACTOR.md) | Mô phỏng lỗi SMTP và ticket một lần. Chờ hộp thư và OAuth thật |
| US-11-AC4 | [media-storage.ts](../../backend/src/services/media-storage.ts) | [API](../../backend/test/api.test.ts) · [Smoke](../../scripts/docker-smoke.mjs) | PostgreSQL trong Compose và bucket giả lập. Chờ Supabase thật |

## US-12

[Bảo toàn dữ liệu khi nâng phiên bản và khởi động lại](USER_STORIES.md#us-12) · [#22](https://github.com/X181125/AstraLingo_App/issues/22) · WBS 1.3.2 · [Xem yêu cầu](ACCEPTANCE_CRITERIA.md#us-12)

| Mã | Mã nguồn hoặc tài liệu | Cách kiểm tra | Điểm đối chiếu |
|---|---|---|---|
| US-12-AC1 | [prisma](../../backend/prisma) | [Nâng cấp](../../backend/test/upgrade.test.ts) | Deploy và seed lặp trên CSDL thử, so số bản ghi và mã bài |
| US-12-AC2 | [migrations](../../backend/prisma/migrations) | [Nâng cấp](../../backend/test/upgrade.test.ts) | 11 migration gốc cộng 3 hiện có. So điểm A1, từ, thẻ và audio theo ID |
| US-12-AC3 | [compose.yaml](../../compose.yaml) | [Smoke](../../scripts/docker-smoke.mjs) | Restart cùng volume, so điểm và lịch ôn. Kiểm tra nghe với tài khoản giáo viên thử |
| US-12-AC4 | [schema.prisma](../../backend/prisma/schema.prisma) | [Bàn giao](../../docs/REFACTOR.md) · [Nâng cấp](../../backend/test/upgrade.test.ts) | So bản ghi bằng truy vấn theo khóa. Giữ nguyên cấu trúc và chỉ mục |

## US-13

[Bàn giao tài liệu và kết quả kiểm thử từ bản clone sạch](USER_STORIES.md#us-13) · [#23](https://github.com/X181125/AstraLingo_App/issues/23) · WBS 1.3.3 · [Xem yêu cầu](ACCEPTANCE_CRITERIA.md#us-13)

| Mã | Mã nguồn hoặc tài liệu | Cách kiểm tra | Điểm đối chiếu |
|---|---|---|---|
| US-13-AC1 | [README.md](../../README.md) | [Smoke](../../scripts/docker-smoke.mjs) · [Hai vai](../../scripts/review-regression.mjs) | Đối chiếu cách dựng hai cổng và hướng dẫn Android |
| US-13-AC2 | [openapi.ts](../../backend/src/openapi.ts) | [Hợp đồng](../../backend/test/contracts.test.ts) · [API](../../backend/test/api.test.ts) | Đối chiếu manifest, schema, lỗi và quyền trên các ca đại diện |
| US-13-AC3 | [checks.yml](../../.github/workflows/checks.yml) | [Số liệu](../../docs/testing/TEST_REPORT.md) | So với mốc ban đầu và tách kết quả CI, máy ảo, dịch vụ mô phỏng |
| US-13-AC4 | [REFACTOR.md](../../docs/REFACTOR.md) | [Số liệu](../../docs/testing/TEST_REPORT.md) | Tổng hợp diff, giới hạn và cách hoàn tác. Chờ người duyệt PR xác nhận |
