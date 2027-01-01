# Sprint 2 – Business Logic Refactoring · Hồ sơ nghiệm thu

[Báo cáo Sprint 2](../../bao-cao/goi4-sprint2.md) · [WBS 1.2](../../WBS.md) · [Kế hoạch test](../testing/TEST_PLAN.md) · [Kết quả](../testing/TEST_REPORT.md)

US-05 đến US-10. Bảo toàn lộ trình, học liệu, bài nộp, chấm điểm, thi và ôn tập. Dùng các bước dưới đây khi kiểm tra lại từng issue trên cùng bản dựng.

## US-05

**Duy trì mức đầu vào, Home cá nhân hóa và mở chặng đúng điều kiện** · [#15](https://github.com/X181125/AstraLingo_App/issues/15) · [Chi tiết 4 AC](../requirements/ACCEPTANCE_CRITERIA.md#us-05) · [Tệp và test](../requirements/TRACEABILITY_MATRIX.md#us-05)

Kết quả `backend/test/placement.ts`, `backend/test/journey.ts` và kiểm thử Home bằng tài khoản có mức cụ thể.

1. **Chấm liên tiếp từng bậc**. Nộp bài chưa có mẫu nói rồi gửi bổ sung. Điểm bậc cao không bù bậc bị trượt. Giữ lượt Speaking khi nộp lặp.
2. **Bảo toàn lựa chọn cá nhân**. Giáo viên công bố đánh giá muộn. Điểm giáo viên cập nhật phiếu, tôn trọng mức người học đã chọn riêng.
3. **Home đúng mức**. Mở Home, vào danh mục, đổi từ khóa khi đang ở trang 2 và ghi danh cùng khóa hai lần. Lọc mức, đổi truy vấn Home và chống ghi danh trùng.
4. **Mở chặng và chuyển cấp**. Giáo viên công bố điểm 70 cho bài cuối rồi học viên kiểm tra lộ trình. Bốn kỹ năng cùng đạt 70 mới mở chặng. Thử lại thao tác chuyển cấp.

## US-06

**Giữ quyền học liệu, chú thích và kết quả Đọc, Nghe** · [#16](https://github.com/X181125/AstraLingo_App/issues/16) · [Chi tiết 4 AC](../requirements/ACCEPTANCE_CRITERIA.md#us-06) · [Tệp và test](../requirements/TRACEABILITY_MATRIX.md#us-06)

Biên bản hai tài khoản, một lượt Reading và một lượt Listening có mốc audio, đáp án và điểm dự kiến.

1. **Vòng đời học liệu**. A xuất bản công khai, B báo cáo bài, sau đó A lưu trữ. Thử chủ bài và người khác trước, sau công bố và báo cáo học liệu.
2. **Ghi chú cá nhân**. A đánh dấu một đoạn, lưu từ rồi cả hai mở lại bài. Đối chiếu ghi chú và từ đã lưu theo tài khoản.
3. **Nghe theo mốc**. Học viên nhảy tới mốc, mở gợi ý và chọn bài. Nhảy đến giây 4,309. Gợi ý ưu tiên cùng khóa và loại bài riêng tư.
4. **Bảo toàn điểm**. Học viên nộp rồi mở lịch sử. Sửa đề sau khi bắt đầu, đối chiếu lại kết quả theo bản chụp.

## US-07

**Nộp Speaking và Writing an toàn khi mạng chậm hoặc AI lỗi** · [#17](https://github.com/X181125/AstraLingo_App/issues/17) · [Chi tiết 4 AC](../requirements/ACCEPTANCE_CRITERIA.md#us-07) · [Tệp và test](../requirements/TRACEABILITY_MATRIX.md#us-07)

Kết quả test API, video hoặc ảnh quy trình từ chối và cấp lại mic trên máy thật, log trường hợp AI lỗi đã ẩn dữ liệu riêng.

1. **Quyền microphone**. Từ chối quyền rồi cấp lại, ghi, nghe lại và ghi lại. Chrome mô phỏng từ chối, cấp lại, nghe và ghi lại. Cần video từ thiết bị thật.
2. **Tải và nộp là hai bước**. Mở hàng chấm rồi thử nộp lại thành công cho cùng bản nháp. Tách tải bản ghi khỏi nộp bài. Giáo viên chỉ nghe được sau khi nộp.
3. **Bảo toàn bản nháp**. Nộp từ cửa sổ thứ nhất rồi lưu lại cùng `attemptId` ở cửa sổ thứ hai. Cập nhật nháp sau nộp trả 409. Đếm lại số bài theo ID.
4. **Dịch vụ AI gặp lỗi**. Học viên hoặc giáo viên yêu cầu phân tích. Mô phỏng timeout và phản hồi sai. Kiểm tra lại nội dung gốc trước khi thử lại.

## US-08

**Giáo viên duyệt và trả đúng điểm cho học viên** · [#18](https://github.com/X181125/AstraLingo_App/issues/18) · [Chi tiết 4 AC](../requirements/ACCEPTANCE_CRITERIA.md#us-08) · [Tệp và test](../requirements/TRACEABILITY_MATRIX.md#us-08)

Ảnh portal và Hồ sơ cùng mã lượt trước/sau công bố, kết quả test tranh chấp phiên bản và kiểm tra quyền.

1. **Đi đúng bài**. Giáo viên lọc theo từng học viên và chuyển qua lại giữa các lượt. Đổi bài và đối chiếu mã lượt giữa màn giáo viên và Hồ sơ.
2. **Nháp được giữ riêng**. Học viên tải lại Hồ sơ và truy vấn kết quả của mình. Học viên chưa thấy điểm nháp 78 hoặc phân tích nội bộ.
3. **Công bố có kiểm soát**. Cửa sổ đầu công bố điểm 82 và cửa sổ sau lưu phiên bản cũ. Công bố 82, kiểm tra xung đột phiên bản 409 và kết quả chính thức.
4. **Bài đầu vào**. Giáo viên công bố lần lượt khi thiếu và khi có `placementBand` hợp lệ. Cần placementBand để công bố bài đầu vào, cập nhật đúng kỹ năng.

## US-09

**Bảo toàn lượt thi SAT và Mini Quiz khi tách nguồn đề** · [#19](https://github.com/X181125/AstraLingo_App/issues/19) · [Chi tiết 4 AC](../requirements/ACCEPTANCE_CRITERIA.md#us-09) · [Tệp và test](../requirements/TRACEABILITY_MATRIX.md#us-09)

Kết quả test một đề SAT, Mini Quiz dùng nguồn mô phỏng và bộ dự phòng, kèm đối chiếu lịch sử.

1. **Mở lại đúng lượt**. Học viên tải lại trang và mở cùng đề khi còn hạn. Mở lại đề, lưu đáp án rồi gửi phiên bản cũ. Đối chiếu revision và hạn.
2. **Nguồn đề gặp lỗi**. Học viên bắt đầu một chủ đề có bộ dự phòng. Nguồn mô phỏng lỗi, chọn dự phòng cùng chủ đề. Hết cả hai trả 503.
3. **Điểm theo đề đã nhận**. Nộp bài hai lần rồi xem lịch sử. Chấm hai module SAT theo bản chụp và kiểm tra lịch sử.
4. **Giới hạn thời gian**. Học viên mở lại hoặc cố thay đáp án. Dời thời hạn trong dữ liệu thử, xác nhận lần lưu muộn không đổi điểm.

## US-10

**Giữ từ đã lưu và lịch ôn riêng của từng học viên** · [#20](https://github.com/X181125/AstraLingo_App/issues/20) · [Chi tiết 4 AC](../requirements/ACCEPTANCE_CRITERIA.md#us-10) · [Tệp và test](../requirements/TRACEABILITY_MATRIX.md#us-10)

Bảng lịch ôn với đồng hồ cố định, test cách ly tài khoản và kết quả tra ảnh ghi rõ nhà cung cấp thật hay mô phỏng.

1. **Tra từ cục bộ**. Mở Explorer với truy vấn rỗng, tra `garden` rồi chuyển trang. Tra rỗng, garden và photosynthesis. Kiểm tra trang đầu và tổng số từ.
2. **Lưu và sao chép**. B lưu từ, sao chép bộ về tài khoản, sửa thẻ rồi mở lại. Đối chiếu bộ gốc, bản sao và quyền sở hữu khi hai tài khoản tương tác.
3. **Tính ngày ôn**. Chọn lần lượt `again`, `hard`, `good` và `easy`. Ở hộp 1, bốn mức đánh giá hẹn lại sau 0, 1, 4 và 12 ngày.
4. **Tra cứu bằng ảnh**. Thử lần lượt hai tệp và lưu thẻ từ kết quả hợp lệ. Tra ảnh bằng phản hồi mô phỏng. Kiểm tra dữ liệu sai và thao tác lưu riêng.
