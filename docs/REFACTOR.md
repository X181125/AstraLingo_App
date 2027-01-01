# Bàn giao refactor AstraLingo

## Cách tái hiện

Mốc so sánh là `origin/main` tại `f1cdfca53e2ad1d9e07dd524e51a75c8d48d420d`. Xem [CI của bản gốc](https://github.com/X181125/AstraLingo_App/actions/runs/52317807300) và [workflow của nhánh đang review](../.github/workflows/checks.yml). Phần **Checks** của PR gắn với đúng commit đang được kiểm tra.

1. Dùng [hướng dẫn clone và Compose](../README.md#chạy-từ-bản-clone-mới) trên một thư mục sạch. Kiểm tra đúng SHA hoặc checkout nhánh cần so sánh trước khi dựng. Chọn tên project Compose riêng và các cổng còn trống. Dùng cấu hình thử sinh bởi `node scripts/docker-setup.mjs`, chế độ phát triển, mail console, PostgreSQL cục bộ và không dùng khóa dịch vụ thật.
2. Kiểm tra `docker compose ps -a`. Sau khi migrate và seed thoát mã 0, các dịch vụ `postgres`, `backend`, `frontend` và `admin-portal` phải healthy. API qua web tại `GET /api/health` trả `status=ok` và `database=connected`. Bản thử Windows dùng web 38780 và portal 38789 trên 127.0.0.1. Cổng mặc định trong CI lần lượt là 8080 và 18089.
3. Đăng ký hai tài khoản thử riêng. Dùng [lệnh cấp quyền cho email giáo viên](../README.md#chấm-bài-writing) và đăng nhập lại trên cổng quản trị. Học viên nộp bài, giáo viên lưu nháp rồi công bố. Đối chiếu mã lượt trong lịch sử và điểm hiển thị cho học viên.
4. Chạy [các lệnh kiểm thử](../README.md#kiểm-thử). Chỉ dùng database thử riêng. Nếu cấp `TEST_TEACHER_EMAIL` và `TEST_TEACHER_PASSWORD` cho smoke, script kiểm tra thêm việc giáo viên lấy đúng audio sau restart. Khi cả hai biến đã được đặt, `npm run test:web` cũng chạy [kiểm thử hai vai trò](../scripts/review-regression.mjs) bằng hai phiên trình duyệt độc lập. Dùng tài khoản giáo viên thử của Compose. Đặt `CAPTURE_LAYOUT=1` để lưu ảnh trước và sau công bố vào `artifacts/`. Không đưa thông tin đăng nhập vào log hoặc Git.

## Kết quả đối chiếu

Môi trường cục bộ dùng Node 24.14.0, npm 11.9.0, Docker 29.9.2, Compose 5.6.1 và PostgreSQL 17. CI dùng Node 22. Mỗi dòng web là một kịch bản nhiều bước.

| Kiểm tra | Mốc gốc | Nhánh refactor |
|---|---|---|
| `npm run check` | Đạt cả hai gói | Đạt cả hai gói |
| Test backend | 28 đạt | 35 đạt ở `18cce84`, 38 đạt sau khi thêm kiểm tra hợp đồng, 0 lỗi, 0 bỏ qua |
| Test mobile | 6 đạt | 8 đạt, 0 lỗi, 0 bỏ qua |
| Smoke có restart | Đạt trong CI | Đạt, gồm điểm, ngày ôn, JWT và bản ghi của học viên, giáo viên |
| Web học viên | 8/8 | 8/8, bổ sung kiểm tra trong từng luồng |
| Giao diện giáo viên với API mô phỏng | 1/1 | 1/1 |
| Học viên và giáo viên trên Compose | Chưa có số đo tương ứng | 2/2 luồng Writing và Speaking. Điểm nháp 78 ẩn, công bố 82 hiện đúng mã lượt trong Hồ sơ. Hai vai trò phát được bản ghi thử |
| Android | Chưa có số đo tương ứng | Dựng APK x86_64 và mở đến màn đăng nhập trên máy ảo API 37 |

## Vị trí mã và bằng chứng theo story

Các đường dẫn backend dưới đây tính từ [backend/src](../backend/src/), màn hình từ [mobile/src/features](../mobile/src/features/). Các tệp route Expo trong [mobile/app](../mobile/app/) vẫn là điểm vào.

| Issue | Thay đổi và điều cần kiểm tra |
|---|---|
| [#11](https://github.com/X181125/AstraLingo_App/issues/11) | Mốc Git, phiên bản, dịch vụ, lệnh và số ca nằm ở hai mục trên. Không cần ZIP hoặc cấu hình cá nhân. |
| [#12](https://github.com/X181125/AstraLingo_App/issues/12) | Khung Android mẫu ở gốc đã được dọn trên main. Giữ 82 tệp trong `mobile/app`, plugin Expo, asset, lockfile và cấu hình EAS. Xem quyết định bên dưới. |
| [#13](https://github.com/X181125/AstraLingo_App/issues/13) | `app.ts` lắp ứng dụng. `routes.ts`, `errors.ts`, `account/{credentials,authenticated,password-reset}.ts` và `courses/enrollment.ts` tách định tuyến, lỗi, JWT, OTP và ghi danh. `mobile/src/core/api-client.ts` thử lại tối đa một lần khi đổi phiên. Xem [test phiên](../mobile/test/session-refresh.test.ts). |
| [#14](https://github.com/X181125/AstraLingo_App/issues/14) | `practice/PracticeScreen` dùng `usePracticeSession`, `PracticeNotes`, `SubmissionEditor` và `AttemptHistory`. `AssessmentSetsScreen` dùng `useAssessmentRun`, `AssessmentEditor` và `AssessmentAttempt`. `flashcards/DeckScreen` giao phần ôn cho `DeckReview`. Kiểm tra sáng/tối ở 390 và 1280 px, điều hướng và rời bài nghe ba lần trong [web regression](../scripts/web-regression.mjs). |
| [#15](https://github.com/X181125/AstraLingo_App/issues/15) | `progress/placement-bank.ts` tính bậc liên tiếp. `journey.ts` đọc tiến độ, `milestones.ts` tính mở chặng. Bốn kỹ năng phải cùng đạt 70. Xem [placement](../backend/test/placement.ts) và [journey](../backend/test/journey.ts). |
| [#16](https://github.com/X181125/AstraLingo_App/issues/16) | `study/assessments.ts` dùng `study/grading.ts` đối chiếu mã câu và chấm theo đề đã giao. API kiểm tra quyền, ghi chú và bài gợi ý. Web nhảy đến câu của Mai ở giây 4,309 và kiểm tra audio cũ đã dừng khi đổi bài. |
| [#17](https://github.com/X181125/AstraLingo_App/issues/17) | `mobile/src/ui/PracticeAudio.tsx` quản lý thiết bị. `mobile/src/core/useRecordingPreview` tách player Expo trên điện thoại và thẻ audio trên web để xử lý thao tác phát rồi dừng nhanh. Hook bài luyện tách tải âm thanh và nộp bài. Web mô phỏng từ chối mic, cấp lại, ghi lại và kiểm tra thứ tự hai POST. API thử timeout và phản hồi AI sai cấu trúc, xác nhận bài gốc còn nguyên trước khi thử lại. |
| [#18](https://github.com/X181125/AstraLingo_App/issues/18) | [portal.js](../admin-portal/public/portal.js) điều phối `login`, `api`, `learners`, `submissions`, `review`, `player` và `ui`. [Test API](../backend/test/api.test.ts) kiểm tra nháp riêng, quyền nghe, công bố 82 điểm và xung đột phiên bản. [Test portal](../scripts/portal-regression.mjs) kiểm tra thao tác bằng bàn phím và thử lại khi lưu lỗi. |
| [#19](https://github.com/X181125/AstraLingo_App/issues/19) | `exams/source.ts` chọn đề và tính số câu đúng từ snapshot. `exams/lifecycle.ts` quản lý lượt, hạn và phiên bản. SAT có hai module. Mini Quiz dùng đề dự phòng cùng chủ đề khi nguồn lỗi, thiếu cả hai nguồn trả 503. |
| [#20](https://github.com/X181125/AstraLingo_App/issues/20) | `vocabulary/word-examples.ts` chia sẻ ví dụ từ. `vocabulary/review.ts` khóa thẻ theo chủ sở hữu và tính lịch ôn. [Test quy tắc](../backend/test/rules.test.ts) kiểm tra Explorer, `garden` và thẻ hộp 1 với `again/hard/good/easy` tương ứng 0/1/4/12 ngày. |
| [#21](https://github.com/X181125/AstraLingo_App/issues/21) | `config.ts` nhận môi trường tường minh khi test. `services/generation.ts` chọn provider, kiểm tra kết quả và ghi trạng thái. `gemini.ts` và `media-storage.ts` cô lập giao tiếp bên ngoài. Xem ma trận dưới đây. |
| [#22](https://github.com/X181125/AstraLingo_App/issues/22) | [Kiểm thử nâng cấp](../backend/test/upgrade.test.ts) dựng schema V2.0 từ migration cũ, tạo dữ liệu mẫu, deploy và seed hai lần. [Smoke](../scripts/docker-smoke.mjs) khởi động lại trên cùng volume. |
| [#23](https://github.com/X181125/AstraLingo_App/issues/23) | README, báo cáo này, [OpenAPI](../backend/src/openapi.ts), [danh sách chênh lệch](../backend/scripts/contract-report.ts) và CI gồm cả hai giao diện. |

## Quyết định về mã và dữ liệu

| Phạm vi | Quyết định và lý do |
|---|---|
| `app/` ở gốc, `gradle/`, `gradlew`, `gradlew.bat`, cấu hình Gradle gốc | Đã bị loại trong lịch sử trước mốc đo, gồm commit `8c60ce3`. Khung mẫu dùng namespace `com.example.astralingo_app`. Bản đang chạy dùng `com.astralingo.app`, Expo sinh `mobile/android` theo [quy trình Android](../README.md#android-studio). Không có bước xóa bổ sung trong nhánh này. |
| `mobile/components/ComingSoon.tsx` và dependency trực tiếp `expo-linear-gradient` | Đã được loại trước mốc đo. Không xóa thêm asset hoặc gói chỉ dựa vào việc thiếu import trực tiếp vì Expo có thể nạp qua cấu hình và theo tên tệp. |
| Prisma và học liệu | Không sửa schema, migration, seed hay định danh bài học. Các truy vấn vẫn dùng khóa và bảng cũ. Không có lý do thêm index hoặc chạy chuyển đổi dữ liệu trong đợt tách mã này. |
| Hoàn tác | Triển khai lại image của SHA gốc. Nếu cần hoàn tác trong Git, revert commit merge trên nhánh riêng và chạy lại kiểm thử. Giữ nguyên volume và khóa phiên. Không reset database. |

V2.0 ở `42bbe6b` có 11 migration. Ca nâng cấp áp dụng thêm ba migration đã có trên main. Mỗi lần chạy dùng dữ liệu tổng hợp và so sánh trực tiếp theo khóa.

| Đối tượng | Trước nâng cấp | Sau nâng cấp, seed và kết nối lại |
|---|---|---|
| `upgrade-user` và `english-first-steps` | Một ghi danh | Một ghi danh, vai trò học viên |
| `english-first-steps-1` | Lượt A1 đạt 82 | Giữ ID, đáp án, điểm 82 và trạng thái hoàn thành trong lộ trình |
| `river` và lượt `english-grammar` | Từ đã lưu, một câu đúng | Cùng nghĩa, dữ liệu đề, đáp án, hạn và điểm của lượt cũ |
| Thẻ và âm thanh | Hẹn ôn 2027-02-10 07:15 UTC, bản ghi thử | Cùng thời điểm và cùng byte theo ID |
| Khóa, bài và danh mục | Đếm sau seed lần một | Ba số đếm giữ nguyên sau lần hai |

## Hợp đồng trước và sau

Giữ tiền tố `/api` và JWT Bearer cho tài nguyên cá nhân. Bảng dưới ghi các hành vi đại diện cần giữ ở cả hai bản. Xem trường chi tiết bằng `GET /api/openapi.json` khi chạy ứng dụng.

| Method và path | Người gọi và dữ liệu vào | Phản hồi tiêu biểu |
|---|---|---|
| `POST /auth/register`, `POST /auth/login` | Công khai, email và password, đăng ký cần name. `supportsRefresh` chọn phiên có thể gia hạn | 201 hoặc 200 kèm user và token. Email trùng 409, sai thông tin 401 |
| `POST /auth/refresh` | refreshToken | 200 và phiên mới. Token cũ bị từ chối 401 |
| `POST /auth/forgot-password`, `POST /auth/reset-password` | Email, sau đó email, code và password mới | 200 khi thành công. Mã sai hoặc dùng lại bị từ chối, JWT cũ hết hiệu lực |
| `POST /courses/{id}/enroll` | Học viên, ID khóa | 200 cùng ghi danh khi gọi lại, 404 khi khóa không hợp lệ |
| `POST /placement/submit`, `GET /journey` | Học viên gửi version, answers, writingText, audioId tùy chọn | 200 và kết quả đầu vào hoặc lộ trình hiện tại. Bổ sung Speaking qua `POST /placement/speaking` |
| `POST /study/audio`, `POST /study/lessons/{id}/submission` | Chủ bài gửi MIME và data base64, sau đó audioId hoặc text, submit và attemptId khi cập nhật | Audio 201 kèm id. Bài làm 200/201, sửa nháp đã nộp trả 409 |
| `PUT /admin/writing/{id}/review`, `PUT /admin/speaking/{id}/review` | ADMIN gửi score, comment, revision, publish, thêm placementBand khi công bố đầu vào | 200 kèm phiếu, sai vai trò 403, phiên bản cũ 409 |
| `PUT /exams/attempts/{id}/answers` | Chủ lượt gửi question, choice, revision | 200 và trạng thái hiện tại. Bản lưu cũ không ghi đè đáp án mới |
| `POST /learn/cards/{id}/review` | Chủ thẻ gửi answer | 200 và lịch ôn, chưa đến hạn 409 |

Từ mốc 40 thao tác, bản `18cce84` có 75 thao tác và mô tả 42 trong 309 cặp mobile. Nhánh hiện tại đã bổ sung 267 thao tác còn thiếu và ba thao tác AI của cổng quản trị. [Danh mục API](../API_CONTRACT.md) có 345 thao tác, tương ứng 373 cặp method/path khi mở rộng enum. Đã khớp 309/309 cặp mobile. Chạy `npm --prefix backend run contracts --silent` để đối chiếu và `npm --prefix backend run docs:api -- --check` để phát hiện tài liệu cũ. [Báo cáo kiểm thử](testing/TEST_REPORT.md) phân biệt việc khớp đường dẫn, đối chiếu phản hồi mẫu và thử với dịch vụ thật.

## Dịch vụ ngoài và phần cần kiểm tra thực tế

| Thành phần | Đã thử | Trước khi phát hành |
|---|---|---|
| OpenAI và Gemini | Mô phỏng HTTP, ưu tiên OpenAI, chỉ Gemini, không có khóa, lỗi giới hạn, timeout và dữ liệu sai. Kiểm tra trạng thái và thời lượng nhật ký | Chấm mẫu thật cho cả Nói và Viết bằng cấu hình triển khai, kiểm tra độ trễ và chi phí |
| SMTP và OAuth | Mô phỏng gửi mã, lỗi vận chuyển và ticket một lần | Kiểm tra hộp thư và callback HTTPS thật theo [cấu hình](../README.md#kết-nối-dịch-vụ) |
| Audio | PostgreSQL thật trong Compose. Bucket Supabase riêng dùng HTTP mô phỏng, kiểm tra quyền chủ bài, giáo viên và tài khoản khác | Thử lưu và phát trên bucket riêng của môi trường thử |
| Điện thoại | Chrome dùng mic giả. Android API 37 chạy APK thử x86_64 tới Đăng nhập | Trên điện thoại thật, từ chối quyền rồi cấp lại, ghi, nghe, ghi lại, nộp và đối chiếu audio với giáo viên. APK thử chưa phải bản ký phát hành |
| Giao diện | Web kiểm tra nút nộp và tràn ngang sáng/tối. Bốn ảnh Writing trùng SHA-256 với ảnh của bản gốc khi chạy cùng trình duyệt ở 390 và 1280 px | Kiểm tra bàn phím ảo và xác nhận điểm đã công bố trên thiết bị đích |
