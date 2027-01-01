# Tiêu chí chấp nhận · AstraLingo

Mỗi hàng giữ ba điều kiện từ issue gốc. Ghép mã story với mã tiêu chí để tra bằng chứng, ví dụ [US-07-AC2](TRACEABILITY_MATRIX.md#us-07). Việc ghi nhận một tiêu chí trong tài liệu không thay thế quyết định nghiệm thu.

## US-01

[Khởi chạy và đo phiên bản gốc từ bản clone sạch](https://github.com/X181125/AstraLingo_App/issues/11) · [Đối chiếu bằng chứng](TRACEABILITY_MATRIX.md#us-01)

| Mã | Tiêu chí | Cho trước | Khi | Thì |
|---|---|---|---|---|
| US-01-AC1 | Chốt mốc đối chiếu | một bản clone sạch từ `origin/main`. | nhóm bắt đầu đo. | ghi được SHA đầy đủ, phiên bản Node, Docker, cấu hình thử và danh sách dịch vụ. Mọi so sánh về sau cùng dùng mốc đã ghi. |
| US-01-AC2 | Dựng môi trường độc lập | máy có đủ công cụ theo README, chưa có ZIP hay `.env` cá nhân. | chạy `node scripts/docker-setup.mjs` và `docker compose up --build -d --wait` bằng project thử riêng. | ghi được trạng thái migration, PostgreSQL, API, web học viên, cổng giáo viên và phản hồi `/api/health`. Mọi bước thất bại đều có lệnh tái hiện. |
| US-01-AC3 | Đo bộ kiểm thử | có PostgreSQL thử riêng và trình duyệt theo yêu cầu của script. | chạy typecheck, test backend/mobile, Docker smoke và web regression. | lập bảng số ca đạt, lỗi, bỏ qua theo từng lệnh. Mỗi lỗi hoặc ca chưa chạy có lý do và đầu mối kiểm tra. |
| US-01-AC4 | Lập bản đồ thay đổi | đã kiểm kê mã do Git quản lý và các điểm vào. | đối chiếu import, route, scripts, CI và Docker. | mỗi thành phần dự kiến di chuyển hoặc xóa đều có đường dẫn, bằng chứng, phạm vi ảnh hưởng và cách hoàn tác. |

## US-02

[Loại bỏ khung Android cũ và mã thừa có bằng chứng](https://github.com/X181125/AstraLingo_App/issues/12) · [Đối chiếu bằng chứng](TRACEABILITY_MATRIX.md#us-02)

| Mã | Tiêu chí | Cho trước | Khi | Thì |
|---|---|---|---|---|
| US-02-AC1 | Xác nhận bộ khung cũ | có cả `app/` ở gốc và `mobile/app/`. | kiểm tra manifest, Gradle, Expo, EAS, scripts và CI. | có quyết định riêng cho từng đường dẫn. Chỉ xóa bộ khung gốc nếu chứng minh luồng Android hiện dùng độc lập với nó và có bản build đối chiếu. |
| US-02-AC2 | Kiểm tra tham chiếu gián tiếp | một file hoặc gói có vẻ thiếu import. | rà route theo tên file, import động, config plugin, asset, lockfile và lệnh build. | mục còn tham chiếu hoặc chưa rõ được giữ lại và ghi lý do. Danh sách xóa chỉ gồm mục đã xác minh. |
| US-02-AC3 | Cài và build lại | đã dọn các mục đủ điều kiện ở một commit riêng. | cài sạch dependency, xuất web và dựng bản Android bằng quy trình hiện có. | ứng dụng mở đến màn đăng nhập hoặc Home, route quan trọng còn hoạt động và package vẫn là `com.astralingo.app`. Nếu chưa build được Android, hoãn xóa phần liên quan. |
| US-02-AC4 | Bảo toàn dữ liệu | đã có diff dọn dẹp. | soát danh sách file được xóa và đối chiếu đường dẫn đã duyệt. | mọi tệp bị xóa đều có trong danh sách được duyệt. Bản làm việc khác, dữ liệu riêng, khóa ký, migration và tài nguyên học đang dùng đều nguyên vẹn. |

## US-03

[Giữ hợp đồng API, đăng nhập và quyền truy cập khi tách backend](https://github.com/X181125/AstraLingo_App/issues/13) · [Đối chiếu bằng chứng](TRACEABILITY_MATRIX.md#us-03)

| Mã | Tiêu chí | Cho trước | Khi | Thì |
|---|---|---|---|---|
| US-03-AC1 | Tương thích với client hiện hành | có tập route từ `backend/test/mobile-routes.json` cùng các route mới của đầu vào, lộ trình và quản trị. | so sánh trước và sau theo method, path, quyền, status và trường phản hồi. | mọi route hiện dùng còn phân giải được. Các hợp đồng đại diện có test so sánh cả dữ liệu thành công lẫn lỗi. |
| US-03-AC2 | Làm mới phiên | access token hết hạn và refresh token còn hiệu lực. | app gọi một API cần đăng nhập. | client làm mới phiên và thử lại yêu cầu tối đa một lần. Nếu refresh thất bại, app kết thúc luồng mà không lặp vô hạn. |
| US-03-AC3 | Đặt lại mật khẩu | một tài khoản đang có phiên và OTP hợp lệ trong hộp thư thử. | đổi mật khẩu rồi thử lại mã và token cũ. | mật khẩu mới đăng nhập được, OTP đã dùng bị từ chối và JWT cũ bị thu hồi. Mã hết hạn cũng bị từ chối. |
| US-03-AC4 | Cách ly tài khoản | học viên A, học viên B và một giáo viên có phiên riêng. | B truy vấn bài riêng của A hoặc dùng route quản trị. | B không nhận được bản ghi, nội dung chấm hay thông tin riêng của A. Route quản trị trả 403 cho vai trò học viên. |

## US-04

[Tách màn hình, hook và gọi API mà vẫn giữ điều hướng Expo](https://github.com/X181125/AstraLingo_App/issues/14) · [Đối chiếu bằng chứng](TRACEABILITY_MATRIX.md#us-04)

| Mã | Tiêu chí | Cho trước | Khi | Thì |
|---|---|---|---|---|
| US-04-AC1 | Trách nhiệm rõ ràng | ba màn hình ưu tiên đang xử lý nhiều trách nhiệm. | xem diff sau tách. | route tiếp nhận tham số và kết nối màn hình. Logic gọi API, quản lý vòng đời và thành phần hiển thị có vị trí riêng, mỗi quy tắc nghiệp vụ chỉ có một nơi duy trì. |
| US-04-AC2 | Đường dẫn cũ | có danh sách route và liên kết sâu ở phiên bản gốc. | mở trực tiếp Home, Study, Dictionary, Profile, một bài luyện và Mini Quiz, sau đó quay lại. | mỗi liên kết mở đúng màn với đúng tham số. Không xuất hiện Unmatched Route và các liên kết chuyển hướng cũ còn đích hợp lệ. |
| US-04-AC3 | Phản hồi trên màn hình | có dữ liệu mẫu giống nhau ở khung nhìn 390 px và 1280 px. | đối chiếu màn trước/sau ở chế độ sáng và tối. | nút chính vẫn đọc được và bấm được, font và bố cục bám phiên bản gốc. Tải, trống, lỗi và thử lại đều có hành vi quan sát được. |
| US-04-AC4 | Rời màn hình khi thao tác còn chạy | đang phát âm thanh, đếm giờ hoặc chờ phản hồi. | rời màn hình rồi mở lại ba lần. | không có âm thanh phát chồng, bộ đếm tăng tốc hay phản hồi cũ ghi đè dữ liệu của màn mới. |

## US-05

[Duy trì mức đầu vào, Home cá nhân hóa và mở chặng đúng điều kiện](https://github.com/X181125/AstraLingo_App/issues/15) · [Đối chiếu bằng chứng](TRACEABILITY_MATRIX.md#us-05)

| Mã | Tiêu chí | Cho trước | Khi | Thì |
|---|---|---|---|---|
| US-05-AC1 | Chấm liên tiếp từng bậc | bài đầu vào đủ 24 câu và bài viết hợp lệ, phần Đọc đúng 3/3 ở A1, 1/3 ở A2 và 3/3 ở B1. | nộp bài chưa có mẫu nói rồi gửi bổ sung. | Đọc dừng ở A1. Speaking chuyển từ thiếu sang chờ chấm, gửi lại cùng lượt không tạo thêm bài nói. |
| US-05-AC2 | Bảo toàn lựa chọn cá nhân | học viên đã chủ động đổi sang mức khác hoặc đã lên cấp sau khi làm đầu vào. | giáo viên công bố đánh giá muộn. | phiếu đầu vào phản ánh kết quả mới và mức học hiện tại của tài khoản được giữ lại. |
| US-05-AC3 | Home đúng mức | học viên A2 có các bài trong và ngoài trình độ. | mở Home, vào danh mục, đổi từ khóa khi đang ở trang 2 và ghi danh cùng khóa hai lần. | kết quả cá nhân hóa phù hợp A2, truy vấn mới quay về trang 1 và chỉ có một ghi danh cho cặp tài khoản–khóa. |
| US-05-AC4 | Mở chặng và chuyển cấp | một chặng có ba bài đạt 70 trở lên và bài thứ tư mới có nháp hoặc điểm 69. | giáo viên công bố điểm 70 cho bài cuối rồi học viên kiểm tra lộ trình. | chặng sau chỉ mở khi cả bốn bài đạt. Khi đủ điều kiện ở chặng cuối, gửi lại lần chuyển cấp đã thành công không làm nhảy thêm một cấp. |

## US-06

[Giữ quyền học liệu, chú thích và kết quả Đọc, Nghe](https://github.com/X181125/AstraLingo_App/issues/16) · [Đối chiếu bằng chứng](TRACEABILITY_MATRIX.md#us-06)

| Mã | Tiêu chí | Cho trước | Khi | Thì |
|---|---|---|---|---|
| US-06-AC1 | Vòng đời học liệu | A tạo bài nháp và B là người học khác. | A xuất bản công khai, B báo cáo bài, sau đó A lưu trữ. | B chỉ khám phá được bài ở giai đoạn công khai, báo cáo được ghi nhận và B không thể sửa bài của A. |
| US-06-AC2 | Ghi chú cá nhân | A và B cùng đọc một bài công khai. | A đánh dấu một đoạn, lưu từ rồi cả hai mở lại bài. | A thấy đúng đoạn và từ đã lưu. B chỉ thấy ghi chú của B. |
| US-06-AC3 | Nghe theo mốc | một bài có audio, transcript và danh sách bài liên quan gồm bản nháp, bài hiện tại và bài công khai cùng mức. | học viên nhảy tới mốc, mở gợi ý và chọn bài. | trình phát đến đúng mốc đã chọn. Gợi ý ưu tiên cùng khóa, loại bài hiện tại, trùng lặp và bài không đủ quyền. |
| US-06-AC4 | Bảo toàn điểm | một lượt đánh giá Đọc hoặc Nghe đã bắt đầu và tác giả sửa bộ câu hỏi. | học viên nộp rồi mở lịch sử. | kết quả được tính theo bộ câu hỏi của lượt đã giao. Điểm và số câu đúng khớp dữ liệu kiểm thử sau khi tải lại. |

## US-07

[Nộp Speaking và Writing an toàn khi mạng chậm hoặc AI lỗi](https://github.com/X181125/AstraLingo_App/issues/17) · [Đối chiếu bằng chứng](TRACEABILITY_MATRIX.md#us-07)

| Mã | Tiêu chí | Cho trước | Khi | Thì |
|---|---|---|---|---|
| US-07-AC1 | Quyền microphone | học viên mở Speaking lần đầu trên bản cài có quyền mic. | từ chối quyền rồi cấp lại, ghi, nghe lại và ghi lại. | lần từ chối không tạo bài nộp. Sau khi cấp quyền, học viên nghe được bản mới nhất và chọn được bản cần gửi. |
| US-07-AC2 | Tải và nộp là hai bước | đã nhận `audioId` hợp lệ nhưng thao tác nộp chưa thành công. | mở hàng chấm rồi thử nộp lại thành công cho cùng bản nháp. | trước khi nộp thành công chưa có bài chờ chấm. Sau đó giáo viên mở được đúng bản ghi một lần trong hàng chấm. |
| US-07-AC3 | Bảo toàn bản nháp | học viên lưu một bài Writing, tải lại và mở nháp ở hai cửa sổ. | nộp từ cửa sổ thứ nhất rồi lưu lại cùng `attemptId` ở cửa sổ thứ hai. | nội dung đã nộp còn nguyên, thao tác muộn nhận 409 và không sinh thêm một bài đã nộp. |
| US-07-AC4 | Dịch vụ AI gặp lỗi | đã lưu hoặc nộp bài và dịch vụ AI bị timeout. | học viên hoặc giáo viên yêu cầu phân tích. | giao diện báo thao tác AI chưa thành công. Bài gốc vẫn đọc được, bài đã nộp vẫn chấm được và không phát sinh điểm giả. |

## US-08

[Giáo viên duyệt và trả đúng điểm cho học viên](https://github.com/X181125/AstraLingo_App/issues/18) · [Đối chiếu bằng chứng](TRACEABILITY_MATRIX.md#us-08)

| Mã | Tiêu chí | Cho trước | Khi | Thì |
|---|---|---|---|---|
| US-08-AC1 | Đi đúng bài | hai học viên cùng nộp Writing và Speaking. | giáo viên lọc theo từng học viên và chuyển qua lại giữa các lượt. | đề, bài viết, audio, transcript và phân tích hiện có luôn khớp mã lượt đang chọn. |
| US-08-AC2 | Nháp được giữ riêng | giáo viên lưu phiếu 78/100 dưới dạng nháp. | học viên tải lại Hồ sơ và truy vấn kết quả của mình. | điểm nháp và phân tích nội bộ chưa xuất hiện. Giáo viên mở lại được bản nháp để tiếp tục sửa. |
| US-08-AC3 | Công bố có kiểm soát | hai cửa sổ mở cùng phiên bản phiếu chấm. | cửa sổ đầu công bố điểm 82 và cửa sổ sau lưu phiên bản cũ. | học viên thấy đúng điểm 82 cùng nhận xét đã gửi. Lần lưu muộn trả 409 và điểm chính thức được giữ nguyên. |
| US-08-AC4 | Bài đầu vào | một bài Speaking hoặc Writing thuộc lượt xếp mức. | giáo viên công bố lần lượt khi thiếu và khi có `placementBand` hợp lệ. | lần thiếu mức bị từ chối. Lần hợp lệ cập nhật đúng kỹ năng của phiếu đầu vào. |

## US-09

[Bảo toàn lượt thi SAT và Mini Quiz khi tách nguồn đề](https://github.com/X181125/AstraLingo_App/issues/19) · [Đối chiếu bằng chứng](TRACEABILITY_MATRIX.md#us-09)

| Mã | Tiêu chí | Cho trước | Khi | Thì |
|---|---|---|---|---|
| US-09-AC1 | Mở lại đúng lượt | một đề SAT đang làm đã lưu lựa chọn ở cả hai module. | học viên tải lại trang và mở cùng đề khi còn hạn. | mã lượt, lựa chọn và hạn nộp được giữ lại. Một lần lưu dùng `revision` cũ không ghi đè đáp án mới. |
| US-09-AC2 | Nguồn đề gặp lỗi | nhà cung cấp quiz trả thiếu câu hoặc hết thời gian chờ. | học viên bắt đầu một chủ đề có bộ dự phòng. | bài mở được bằng bộ cùng chủ đề và phản hồi có `savedSet=true`. Với ca thử thiếu cả hai nguồn, API trả 503. |
| US-09-AC3 | Điểm theo đề đã nhận | lượt thi có đáp án mẫu xác định và nguồn đề thay đổi sau lúc bắt đầu. | nộp bài hai lần rồi xem lịch sử. | số câu đúng được tính từ snapshot của lượt, khớp đáp án mẫu và chỉ ghi nhận một lần. SAT hiển thị điểm thô. |
| US-09-AC4 | Giới hạn thời gian | lượt đã quá `expiresAt` trên máy chủ. | học viên mở lại hoặc cố thay đáp án. | lượt được hoàn tất theo đáp án đã lưu, đáp án sau hạn không thay đổi điểm. |

## US-10

[Giữ từ đã lưu và lịch ôn riêng của từng học viên](https://github.com/X181125/AstraLingo_App/issues/20) · [Đối chiếu bằng chứng](TRACEABILITY_MATRIX.md#us-10)

| Mã | Tiêu chí | Cho trước | Khi | Thì |
|---|---|---|---|---|
| US-10-AC1 | Tra từ cục bộ | backend có dữ liệu WordNet và chưa bật AI. | mở Explorer với truy vấn rỗng, tra `garden` rồi chuyển trang. | danh sách ban đầu có dữ liệu. Từ khớp chính xác đứng đầu khi có và không bị lặp trong lượt tra. kết quả có thông tin phân trang. |
| US-10-AC2 | Lưu và sao chép | A có bộ thẻ công khai và B đăng nhập bằng tài khoản khác. | B lưu từ, sao chép bộ về tài khoản, sửa thẻ rồi mở lại. | B thấy từ và thẻ mới sau khi tải lại. Bộ gốc và lịch ôn của A giữ nguyên. |
| US-10-AC3 | Tính ngày ôn | bốn thẻ độc lập ở hộp 1 đều đến hạn vào cùng thời điểm giả lập. | chọn lần lượt `again`, `hard`, `good` và `easy`. | khoảng ôn tương ứng là 0, 1, 4 và 12 ngày. Với thẻ chưa đến hạn, yêu cầu ôn lặp trả 409. |
| US-10-AC4 | Tra cứu bằng ảnh | có một ảnh hợp lệ, một tệp sai định dạng và một nhà cung cấp AI giả lập. | thử lần lượt hai tệp và lưu thẻ từ kết quả hợp lệ. | ảnh đúng cho danh sách từ theo dữ liệu thử, tệp sai bị từ chối trước khi gọi AI. Bộ thẻ chỉ đổi sau thao tác lưu. |

## US-11

[Tập trung cấu hình AI, email, OAuth và lưu trữ](https://github.com/X181125/AstraLingo_App/issues/21) · [Đối chiếu bằng chứng](TRACEABILITY_MATRIX.md#us-11)

| Mã | Tiêu chí | Cho trước | Khi | Thì |
|---|---|---|---|---|
| US-11-AC1 | Chọn AI nhất quán | lần lượt cấu hình OpenAI, chỉ Gemini và không có nhà cung cấp. | kiểm tra khả năng AI và thực hiện một yêu cầu mẫu trong từng cấu hình. | nhà cung cấp thực sự được gọi khớp cấu hình. Trường hợp chưa bật AI thể hiện trạng thái rõ ràng và các chức năng học độc lập vẫn dùng được. |
| US-11-AC2 | Nhật ký có giới hạn | provider trả thành công, timeout hoặc JSON sai cấu trúc. | kiểm tra kết quả và bản ghi `AiRequest` cho thao tác có theo dõi. | dữ liệu sai bị từ chối, sự kiện có trạng thái và thời lượng phù hợp. Bản ghi theo dõi không chứa khóa, bài viết hoặc audio gốc. |
| US-11-AC3 | Email và OAuth | có cấu hình thử cho SMTP và OAuth cùng các ca dịch vụ tắt hoặc lỗi. | yêu cầu OTP và hoàn tất đăng nhập xã hội. | kết quả khớp hợp đồng hiện có, lỗi SMTP không tiết lộ tài khoản, ticket chỉ đổi phiên một lần và provider tắt không xuất hiện như lựa chọn đang hoạt động. |
| US-11-AC4 | Lưu và phát lại audio | có hai cấu hình thử gồm PostgreSQL và bucket Supabase riêng. | lưu một bản ghi rồi nghe bằng tài khoản sở hữu, giáo viên được phép và học viên khác. | hai vai trò hợp lệ nghe đúng file trong phạm vi quyền. Người ngoài bị từ chối. Ghi rõ lượt nào chạy với bucket thật và lượt nào dùng mô phỏng. |

## US-12

[Bảo toàn dữ liệu khi nâng phiên bản và khởi động lại](https://github.com/X181125/AstraLingo_App/issues/22) · [Đối chiếu bằng chứng](TRACEABILITY_MATRIX.md#us-12)

| Mã | Tiêu chí | Cho trước | Khi | Thì |
|---|---|---|---|---|
| US-12-AC1 | Khởi tạo mới | một database thử trống. | chạy migration và seed hai lần. | các lần chạy kết thúc thành công, dữ liệu chương trình không nhân đôi và bài học cũ còn mã định danh như thiết kế. |
| US-12-AC2 | Nâng từ V2.0 | bản sao thử tương ứng V2.0 có tài khoản, từ lưu, ghi danh, bài A1 và lượt thi. | áp dụng migration của bản mới, sau đó chạy seed. | đối chiếu theo ID cho thấy dữ liệu người học và điểm cũ còn nguyên. Các bài A1 đã đạt tiếp tục được tính cho lộ trình. |
| US-12-AC3 | Khởi động lại | hệ thống thử có thêm bài Speaking đã nộp, phiếu đã công bố và thẻ đã ôn. | khởi động lại dịch vụ trong cùng project Compose với volume thử được giữ. | health trở lại bình thường. Học viên xem đúng điểm, ngày ôn và lịch sử. giáo viên mở được bản ghi đã nộp. |
| US-12-AC4 | Kiểm chứng thay đổi dữ liệu | một truy vấn hoặc migration được đề xuất sửa. | so sánh trên cùng bộ dữ liệu và thử đường phục hồi khi có thay đổi schema. | ghi lại kết quả truy vấn, số lượt gọi DB hoặc thời gian đo liên quan. Có kết quả phục hồi nếu đổi schema, hoặc lý do giữ nguyên nếu không cần đổi. |

## US-13

[Bàn giao tài liệu và kết quả kiểm thử từ bản clone sạch](https://github.com/X181125/AstraLingo_App/issues/23) · [Đối chiếu bằng chứng](TRACEABILITY_MATRIX.md#us-13)

| Mã | Tiêu chí | Cho trước | Khi | Thì |
|---|---|---|---|---|
| US-13-AC1 | Bàn giao từ đầu | một thành viên có clone sạch cùng công cụ được ghi trong README. | làm theo tài liệu để chạy web học viên, API và portal. | đăng nhập được hai vai trò trên môi trường thử, tìm được cách cấu hình Android và tra được API của từng luồng chính. |
| US-13-AC2 | Khớp tài liệu API | có OpenAPI thực tế và các route vừa thay đổi vị trí. | đối chiếu tài liệu với hành vi và test của từng nhóm API bị tác động. | method, path, quyền, payload, phản hồi và mã lỗi đại diện khớp nhau. Các endpoint còn thiếu mô tả được liệt kê. |
| US-13-AC3 | Kiểm thử cuối | có kết quả US-01 và cùng bộ dữ liệu thử. | chạy `npm run check`, `npm test`, Docker smoke có restart và `scripts/web-regression.mjs` theo đúng môi trường. | các ca trước đây đạt tiếp tục đạt, số ca không giảm do bỏ sót file test. Mọi lỗi mới được xử lý trước khi đóng. Ghi riêng kết quả thực tế từ CI, web, Android và dịch vụ ngoài. |
| US-13-AC4 | Đánh giá tổng thể | đã có diff cuối và biên bản các story phụ thuộc. | người review đối chiếu với phạm vi đã duyệt. | báo cáo nêu đường dẫn đã chuyển hoặc xóa, lý do, bằng chứng tương thích, lỗi tồn tại từ trước và cách hoàn tác. Không có file cá nhân hoặc bí mật trong thay đổi. |
