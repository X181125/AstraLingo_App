# AstraLingo

Ứng dụng học tiếng Anh của nhóm NT118. Frontend dùng React Native, Expo Router và TypeScript. API Express dùng Prisma để lưu tài khoản, bài làm và tiến độ vào PostgreSQL. Giao diện và dữ liệu khởi động nằm trong repo.

Giao diện dùng Fredoka làm font nhận diện. Văn bản có ký tự tiếng Việt mà Fredoka thiếu và các ô nhập liệu dùng Nunito cùng độ đậm để dấu hiển thị đồng nhất trên web và điện thoại.

## Hồ sơ refactor

| Nhu cầu | Tài liệu |
|---|---|
| Tìm endpoint, payload và mã lỗi | [API_CONTRACT.md](API_CONTRACT.md) · [Ví dụ theo chức năng](docs/api-contracts) |
| Đọc kiến trúc và dữ liệu | [Kiến trúc](ARCHITECTURE.md) · [Database](docs/architecture/DATABASE.md) · [Nhật ký quyết định](nhat-ky-quyet-dinh.md) |
| Theo dõi 13 story | [WBS](WBS.md) · [Story](docs/requirements/USER_STORIES.md) · [52 tiêu chí](docs/requirements/ACCEPTANCE_CRITERIA.md) · [Ma trận truy vết](docs/requirements/TRACEABILITY_MATRIX.md) |
| Xem báo cáo theo mẫu SE358 | [Kế hoạch](bao-cao/goi2-ke-hoach.md) · [Sprint 1](bao-cao/goi3-sprint1.md) · [Sprint 2](bao-cao/goi4-sprint2.md) · [Sprint 3](bao-cao/goi5-sprint3.md) · [Tổng kết](bao-cao/goi6-tong-ket.md) |
| Kiểm chứng và bàn giao | [Biên bản refactor](docs/REFACTOR.md) · [Kế hoạch](docs/testing/TEST_PLAN.md) · [Kết quả](docs/testing/TEST_REPORT.md) · [Review chéo](bao-cao/review-cheo.md) |

## Tìm mã nguồn

Ứng dụng học tiếng Anh nằm trong [mobile/](mobile/). **Android Studio mở `mobile/android/`**, không mở thư mục gốc của kho mã. Nếu chưa có thư mục này, [tạo dự án Android bằng Expo](#android-studio).

| Thư mục | Nội dung |
|---|---|
| [mobile/app/](mobile/app/) | Cây điều hướng Expo Router: layout, tab, đường dẫn động và chuyển hướng. Tên tệp quyết định đường dẫn màn hình. |
| [mobile/src/features/](mobile/src/features/) | Màn hình, thành phần và hàm dành riêng cho từng tính năng. Ví dụ: [route đăng nhập](mobile/app/login.tsx) mở [LoginScreen](mobile/src/features/auth/LoginScreen.tsx). |
| [mobile/src/navigation/](mobile/src/navigation/) | Các tab chính và cấu hình Stack dùng chung. |
| [mobile/src/core/](mobile/src/core/) | API, phiên đăng nhập, xử lý âm thanh và các hook tải dữ liệu, thực hiện thao tác. |
| [mobile/src/models/](mobile/src/models/) · [mobile/src/ui/](mobile/src/ui/) | Kiểu dữ liệu, quy ước học tập và các thành phần giao diện dùng chung. |
| [backend/src/](backend/src/) | [index.ts](backend/src/index.ts) khởi động API. [app.ts](backend/src/app.ts) lắp middleware và [routes.ts](backend/src/routes.ts) đăng ký các nhóm route. Lộ trình và đầu vào ở [progress/](backend/src/progress/), bài luyện ở [study/](backend/src/study/), chấm bài ở [admin/](backend/src/admin/). |
| [backend/prisma/](backend/prisma/) · [backend/resources/](backend/resources/) | Schema, migration, dữ liệu khởi tạo, từ điển và bài nghe. |
| [admin-portal/](admin-portal/) | Cổng web riêng của giáo viên và quản trị viên. |
| [mobile/test/](mobile/test/) · [backend/test/](backend/test/) · [scripts/](scripts/) | Kiểm thử, thiết lập và các lệnh chạy cục bộ. |

Trong ứng dụng, `@/` trỏ đến `mobile/src/`. Khi thêm màn hình, đặt phần triển khai trong `features/<tính năng>/` rồi export từ tệp route tương ứng. Các tính năng dùng lại mã trong `src/`, không import ngược từ `app/`.

**Ví dụ: tìm logic mở chặng học.** [HomeScreen](mobile/src/features/courses/HomeScreen.tsx) và [StudyScreen](mobile/src/features/journey/StudyScreen.tsx) cùng lấy lộ trình qua [useJourney](mobile/src/features/journey/useJourney.ts). API `GET /api/journey` tính trạng thái từng bài và điều kiện lên cấp qua [progress/journey.ts](backend/src/progress/journey.ts) và [progress/milestones.ts](backend/src/progress/milestones.ts). Các tình huống kiểm thử nằm ở [test/journey.ts](backend/test/journey.ts).

## Chạy từ bản clone mới

Cần Git, Node.js 22.12+ và Docker Desktop hoặc Docker Engine có Compose.

```sh
git clone https://github.com/X181125/AstraLingo_App.git
cd AstraLingo_App
node scripts/docker-setup.mjs
docker compose up --build -d --wait
```

Mở [AstraLingo trên máy](http://localhost:8080), đăng ký rồi chọn mục tiêu hoặc bấm **Để sau**. Compose tự tạo database, chạy migration và nạp khóa học, bài luyện. Mật khẩu PostgreSQL và khóa phiên được tạo riêng cho mỗi bản cài. Để đổi cổng web, sửa `WEB_PORT` và `CORS_ORIGINS` trong `.env` trước khi chạy Compose. Dữ liệu nằm trong volume PostgreSQL và được giữ khi khởi động lại.

## Trình độ và lộ trình

Ngay sau đăng ký, học viên có thể tự chọn trình độ hoặc chọn **Làm bài kiểm tra đầu vào**. Người đã có tài khoản mở bài đầu vào và xem kết quả từ Hồ sơ. Bài gồm 24 câu đọc và nghe, một bài viết và một bản ghi. Có thể gửi phần Nói sau. Lần nộp lại do lỗi mạng dùng kết quả của lần đã lưu.

Mỗi kỹ năng Đọc và Nghe có ba câu ở mỗi bậc A1–B2. Cần đúng ít nhất hai câu ở từng bậc liên tiếp. Học viên chưa đạt phần A1 bắt đầu từ A1. Giáo viên chọn bậc cho từng bài Nói và Viết khi công bố nhận xét. Mức thấp nhất trong những kỹ năng đã có kết quả quyết định điểm bắt đầu. Học viên luôn xem được kết quả từng kỹ năng. Nếu đã tự đổi mức hoặc lên cấp, lần giáo viên trả bài sau chỉ cập nhật phiếu đầu vào.

Home và Học tập hiển thị lộ trình của cấp hiện tại. Mỗi cấp A1–C2 có hai chặng, mỗi chặng đủ Đọc, Nghe, Nói và Viết. Đạt ít nhất 70/100 ở cả bốn bài sẽ mở chặng tiếp theo. Đọc và Nghe chấm ngay. Nói và Viết dùng điểm giáo viên đã công bố. Sau chặng cuối, học viên chủ động mở cấp kế tiếp. Điểm đầu vào và mốc 70 là quy ước hướng dẫn học nội bộ.

## Các luồng học

| Màn hình | Có thể làm gì |
|---|---|
| Tài khoản | Đăng ký, đăng nhập, đổi mật khẩu bằng mã email, khôi phục và làm mới phiên. Thiết lập mục tiêu, trình độ, giao diện và thời lượng học. |
| Home | Vào bài tiếp theo, xem số bài đã đạt và tìm khóa học hoặc bài luyện cùng trình độ. |
| Học tập | Theo dõi chặng hiện tại và điều kiện mở chặng tiếp theo. Mục Công cụ luyện tập cho phép khám phá bài công khai, tạo và sửa bài cá nhân, soạn câu hỏi, xuất bản, sao chép và báo cáo. Tác giả có thể tạo nhiều bộ câu hỏi đọc/nghe, chọn bộ đang dùng và giữ lịch sử riêng cho từng lượt. |
| Reading và Listening | Đọc đoạn văn hoặc nghe audio, mở transcript, nghe chậm, đánh dấu, lưu từ, trả lời câu hỏi và xem giải thích. Có gợi ý bài nghe theo khóa và trình độ. Bài nghe trong lộ trình có audio và transcript với mốc thời gian. Bài tự soạn chỉ có transcript có thể dùng giọng đọc trên thiết bị. |
| Speaking và Writing | Ghi và nghe lại bài nói theo mốc nhận xét, soạn bài viết, lưu nháp, nộp bài và xem lịch sử. Quản trị chấm và gửi kết quả Writing vào hồ sơ học viên. Bật dịch vụ AI để chuẩn bị bài viết, góp ý bản nháp, phân tích và sinh bài luyện hoặc thẻ từ bài viết. |
| Online Exam | Tám đề luyện SAT Reading and Writing số 4–11, mỗi đề 66 câu và hai module. Làm bài theo đồng hồ, lưu lựa chọn và xem số câu đúng cùng lịch sử. Điểm hiển thị là điểm thô. Mở đề gốc của College Board cần mạng. |
| Mini Quiz | Chọn chủ đề để bắt đầu, trả lời, nộp và xem điểm. Bộ câu hỏi và audio dự phòng đi cùng repo để dùng khi nhà cung cấp tạm ngừng. |
| Dictionary | Tra và duyệt từ tiếng Anh, xem nghĩa, ví dụ nếu có và lưu vào danh sách cá nhân. WordNet 3.0 cung cấp 147.306 mục tiếng Anh đã chuẩn hóa với nghĩa tiếng Anh. Một số mục phổ biến có nghĩa tiếng Việt. |
| Flashcards | Tạo bộ thẻ, thêm và sửa thẻ, sao chép bộ công khai, lật thẻ và tự đánh giá. Ngày ôn tiếp theo được lưu riêng cho người học. |
| Hồ sơ | Xem khóa đã ghi danh, chuỗi ngày học, số lượt làm và kết quả theo kỹ năng. Đổi thông tin tài khoản và quản lý dữ liệu cá nhân. |

### Cổng quản trị

Compose chạy thêm service `admin-portal` với giao diện web và phiên đăng nhập riêng tại [localhost:18089](http://localhost:18089/). Service gọi API Express qua mạng nội bộ. Backend quản lý quyền, PostgreSQL, tệp ghi âm và cấu hình AI.

Đăng nhập để xem từng hồ sơ học viên, khóa đã ghi danh có Writing/Speaking và các bài đã nộp. Với Speaking, cổng có trình phát bản ghi, transcript, rubric và nhận xét theo mốc thời gian. Khi chưa có nhận xét, quản trị có thể yêu cầu AI phân tích nếu backend đã có API key.

Khi triển khai qua reverse proxy HTTPS, đặt `ADMIN_ORIGIN` thành origin của cổng quản trị và `ADMIN_PUBLIC_URL` thành địa chỉ mở từ app học viên. Port local mặc định chỉ gắn vào loopback. Nếu reverse proxy chạy ở máy khác hoặc container khác, cấu hình kết nối nội bộ tới service thay vì mở cổng này trực tiếp ra Internet.

### Chấm bài Writing

Đăng ký tài khoản quản trị bằng email riêng. Sau khi chạy migration, cấp quyền từ máy quản lý backend rồi đăng nhập lại bằng tài khoản đó.

```sh
docker compose exec backend node dist/scripts/set-user-role.js admin@example.com ADMIN
```

Đổi `admin@example.com` thành email đã đăng ký. Dùng `LEARNER` ở đối số cuối để thu hồi quyền quản trị. Cả hai thao tác yêu cầu đăng nhập lại sau khi quyền thay đổi.

1. Học viên nộp Writing. Bài xuất hiện trong **Hàng chấm Writing → Chờ chấm** của cổng quản trị.
2. Quản trị đọc bài gốc, xem nhận xét AI sẵn có hoặc chọn **Tạo nhận xét AI** nếu đã kết nối dịch vụ AI. Quản trị có thể chép nhận xét vào phiếu, sửa điểm và góp ý, đính kèm bản viết gợi ý rồi lưu nháp.
3. Khi chọn **Gửi kết quả** và xác nhận, phiếu xuất hiện trong **Hồ sơ → Kết quả Writing** của chính học viên. Lịch sử của bài luyện cũng hiển thị kết quả chính thức. Học viên tiếp tục xem được bài gốc và nhận xét AI tự yêu cầu.

Luồng chấm thủ công chạy được với PostgreSQL và phiên đăng nhập. AI phục vụ nhận xét tham khảo. Kết quả được gửi trong ứng dụng.

### Ghi âm và chấm bài Speaking

1. Học viên vào một bài Speaking rồi bấm **Bắt đầu ghi âm**. Android và iOS xin quyền mic khi cần. Trên web, mở app qua HTTPS hoặc localhost.
2. Học viên nghe lại hoặc ghi lại trước khi nộp. Nếu bật **Chấm thử với AI khi nộp**, backend gửi bản ghi tới dịch vụ AI đã cấu hình. Bài vẫn vào hàng chấm nếu AI chưa trả được kết quả.
3. Giáo viên mở **Hàng chấm Speaking**, nghe bản ghi và xem nhận xét AI nếu có. Giáo viên chấm, sửa góp ý rồi bấm **Gửi kết quả**. Học viên xem điểm chính thức và nghe lại bản ghi trong **Hồ sơ → Kết quả Speaking**.

### Kết nối dịch vụ

Với Docker, điền biến vào `.env` ở thư mục gốc dự án. Khi chạy backend bằng npm, dùng `backend/.env`. Mẫu tương ứng nằm trong [.env.docker.example](.env.docker.example) và [backend/.env.example](backend/.env.example).

| Dịch vụ | Cần chuẩn bị | Biến môi trường |
|---|---|---|
| Email đặt lại mật khẩu | Tài khoản SMTP và địa chỉ gửi đã xác minh với nhà cung cấp. Dùng cổng mà dịch vụ cung cấp, thường là 587 hoặc 465. | `MAIL_MODE=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` |
| OpenAI | API key của project OpenAI có quyền gọi API và đã thiết lập thanh toán. | `OPENAI_API_KEY`, `OPENAI_MODEL` (mặc định `gpt-5.4-mini`), `OPENAI_SPEAKING_MODEL` (mặc định `gpt-audio-1.5`) |
| Gemini | API key từ Google AI Studio. Backend dùng Gemini khi chưa có `OPENAI_API_KEY`. App dùng cho Speaking, Writing, công cụ Reading/Listening, từ điển ảnh và sinh flashcard. | `GEMINI_API_KEY`, `GEMINI_MODEL` (mặc định `gemini-3.6-flash`), `GEMINI_SPEAKING_MODEL` (tùy chọn) |
| Supabase Storage | Project Supabase và bucket riêng tư, mặc định tên `astralingo-media`. Backend lưu và cấp link đọc có thời hạn. Nếu chưa có bucket, cấu hình mặc định lưu audio trong PostgreSQL. | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_MEDIA_BUCKET` |
| Google/Facebook | Bật nhà cung cấp tương ứng trong Supabase Auth, nhập OAuth Client ID và Client Secret ở Supabase, thêm URL callback của AstraLingo vào danh sách Redirect URLs. | `SUPABASE_URL`, `SUPABASE_AUTH_KEY` (publishable/anon key), `OAUTH_PROVIDERS=google,facebook`, `OAUTH_CALLBACK_URL=https://<domain>/api/auth/social/callback` |
| PostgreSQL ngoài Docker | Copy chuỗi kết nối từ nhà cung cấp. Với Supabase, dùng kết nối trực tiếp hoặc Session pooler cổng 5432. Dùng chuỗi kết nối bạn muốn chạy migration trên đó. | `DATABASE_URL` |

- **SMTP**. Sau khi lưu cấu hình, chạy `docker compose up -d backend`. Đăng ký bằng một địa chỉ bạn kiểm tra được, yêu cầu đặt lại mật khẩu và dùng mã trong hộp thư. Khi phát triển với `MAIL_MODE=console`, đọc mã tại `backend/.local/mailbox.jsonl` hoặc bằng `docker compose exec backend tail -n 1 .local/mailbox.jsonl`. Bản production yêu cầu `MAIL_MODE=smtp`.
- **OpenAI**. Sau khi đặt `OPENAI_API_KEY`, chạy lại backend và thử **Lập dàn ý** trong Writing hoặc **Phân tích bài nói** trong cổng quản trị. `GET /api/learn/ai/capabilities` trả về `available` và `provider` cho cấu hình đang chọn. Khi chạy backend trực tiếp bằng npm, cài FFmpeg và thêm vào PATH để xử lý WebM, M4A và OGG. Docker đã cài sẵn FFmpeg.
- **PostgreSQL ngoài**. Khi đổi `DATABASE_URL`, chạy `docker compose run --rm migrate` để tạo bảng và nạp học liệu, sau đó chạy `docker compose up -d backend`. `npm run dev:local` tự dùng database cục bộ. Để backend dùng `DATABASE_URL` trong `backend/.env`, chạy migration rồi dùng `npm --prefix backend run dev`.
- **URL cho điện thoại**. Dùng `EXPO_PUBLIC_API_URL=https://<domain>/api` khi build ứng dụng. API key của dịch vụ AI, SMTP password, khóa service role, chuỗi database và JWT secret chỉ đặt ở backend. Đặt `CORS_ORIGINS` theo URL web khi triển khai.

[Cấu hình SMTP](https://nodemailer.com/smtp) · [Tạo OpenAI API key](https://platform.openai.com/api-keys) · [Tạo Gemini API key](https://ai.google.dev/gemini-api/docs/api-key) · [Bucket riêng tư Supabase](https://supabase.com/docs/guides/storage/buckets/fundamentals) · [OAuth Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls) · [Kết nối PostgreSQL Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres)

### API

API phục vụ [tài liệu OpenAPI](http://localhost:8080/api/openapi.json) cho các luồng chính. Có thể nhập tệp JSON này vào Swagger Editor hoặc Postman. Đổi địa chỉ theo cổng đang chạy, ví dụ [bản 18087](http://localhost:18087/api/openapi.json).

Bảng `AiRequest` lưu tài khoản, tên tính năng, tên mô hình, trạng thái và thời lượng của mỗi lượt gọi dịch vụ AI. Nội dung đề, bài viết, ảnh, bản ghi, khóa API và phản hồi toàn văn không được sao chép vào bảng này. Phản hồi chấm bài vẫn lưu cùng bài nộp. Khi xóa tài khoản, cơ sở dữ liệu xóa luôn nhật ký gắn với tài khoản đó.


Danh sách 309 cặp phương thức và đường dẫn của bản tham chiếu nằm trong [mobile-routes.json](backend/test/mobile-routes.json). Bộ kiểm thử kiểm tra việc đăng ký đường dẫn và kiểm tra dữ liệu, quyền truy cập, lưu bài và chấm điểm trên các luồng tiêu biểu. Xem [backend/test/api.test.ts](backend/test/api.test.ts). Các nhóm API gồm `/api/auth`, `/api/account`, `/api/courses`, `/api/study`, `/api/learn` và `/api/exams`. API tài nguyên cho ứng dụng di động còn có `/api/users/me`, `/api/user-levels`, `/api/content-categories`, `/api/content-items`, `/api/words`, `/api/flashcard-decks`, `/api/flashcards` và `/api/flashcard-progress`. Các bộ đánh giá, bản nháp và trợ lý kỹ năng được phục vụ qua `/api/reading-passages`, `/api/listening-audios`, `/api/speaking-prompts`, `/api/writing-prompts` cùng các tài nguyên lượt làm/bài nộp tương ứng. API yêu cầu phiên nhận JWT bằng header `Authorization: Bearer <token>`. Kiểm tra kết nối database tại [API health](http://localhost:8080/api/health).

### Phát triển trên thiết bị

```sh
npm run setup
npm run dev
```

Trên Windows có thể dùng `npm.cmd`. Chạy Expo Go tương thích SDK 54 hoặc development build trên điện thoại cùng mạng với máy chạy API. Nếu cần, đặt `EXPO_PUBLIC_API_URL=http://<IP-LAN>:4000/api` trong `mobile/.env`. [Hướng dẫn Docker](docs/DOCKER.md) · [Phân phối Android qua Firebase](docs/FIREBASE-MOBILE.md).

### Android Studio

1. Sau `npm run setup`, nếu chưa có `mobile/android/`, chạy `npm --prefix mobile run android:prepare` **tại thư mục gốc**. Expo dùng [cấu hình ứng dụng](mobile/app.json) và các plugin đã cài để tạo dự án Gradle với package `com.astralingo.app`.
2. Trong Android Studio, chọn **File → Open → `mobile/android/`** và đồng bộ Gradle. Với Expo SDK 54, dùng JDK 17 và Android SDK 36. Nếu dùng Android Emulator, đặt `EXPO_PUBLIC_API_URL=http://10.0.2.2:4000/api` trong `mobile/.env` để gọi API trên máy phát triển.
3. Chạy `npm run dev` tại thư mục gốc để khởi động API và Metro. Chọn máy ảo hoặc thiết bị, rồi chạy cấu hình **app** của dự án vừa mở.

`mobile/android/` được sinh cục bộ và không lưu trong Git. Sửa màn hình ở [mobile/src/features/](mobile/src/features/), khai báo quyền và plugin trong [mobile/app.json](mobile/app.json). Khi thay đổi cấu hình native, chạy lại `npm --prefix mobile run android:prepare` rồi đồng bộ Gradle. Với Expo Go, không cần tạo dự án native.

### Kiểm thử

Dùng môi trường cục bộ riêng. Chạy ở thư mục gốc với Node.js 22.12+.

```sh
npm ci
npm run setup
npm run check
npm test
npm --prefix backend run contracts --silent
npm --prefix backend run docs:api -- --check
npx --no-install playwright install chromium
npm run test:portal
```

`npm test` mặc định dùng PostgreSQL tạm. Chỉ đặt `TEST_DATABASE_URL` khi có database PostgreSQL dành riêng cho test. Lệnh `contracts` trả mã lỗi nếu thiếu cặp mobile. Sau khi sửa [nguồn OpenAPI](backend/src/openapi.ts) hoặc [schema theo tính năng](backend/src/contracts), chạy `npm --prefix backend run docs:api` để cập nhật [API_CONTRACT.md](API_CONTRACT.md). CI kiểm tra file này bằng `--check`. `test:portal` dựng cổng giáo viên tạm trên loopback và mô phỏng API.

Sau khi chạy Compose theo hướng dẫn ở trên, chạy tiếp trên project thử. Các lệnh này tạo tài khoản thử và lệnh đầu khởi động lại dịch vụ.

```sh
node scripts/docker-smoke.mjs --restart
npm run test:web
node scripts/portal-regression.mjs
```

Mặc định web ở `http://127.0.0.1:8080` và portal ở `http://127.0.0.1:18089`. Dùng `TEST_BASE_URL` và `TEST_PORTAL_URL` khi đổi cổng. Đặt `CAPTURE_LAYOUT=1` để lưu ảnh Writing trong `artifacts/`. Khi cung cấp cả `TEST_TEACHER_EMAIL` và `TEST_TEACHER_PASSWORD` của giáo viên thử trên Compose, `npm run test:web` kiểm tra thêm việc ẩn điểm nháp và trả kết quả Writing, Speaking qua hai phiên riêng. Xem [chi tiết môi trường thử và giới hạn](docs/REFACTOR.md).

### Nguồn học liệu

- Đề và lời giải SAT được mở tại [College Board](https://satsuite.collegeboard.org/practice/practice-tests/paper).
- Mini Quiz sử dụng [The Trivia API](https://thetriviaapi.com/) (CC BY-NC 4.0), [AI2 SciQ](https://huggingface.co/datasets/allenai/sciq) (CC BY-NC 3.0) và [Free Dictionary API](https://dictionaryapi.dev/). Audio có thông tin nguồn và giấy phép trên màn hình làm bài.
- Dữ liệu từ điển từ [Princeton WordNet](https://wordnet.princeton.edu/) được đóng gói cùng [giấy phép của Princeton](backend/resources/wordnet/LICENSE).
