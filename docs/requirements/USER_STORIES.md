# User stories · AstraLingo

Nội dung từ 13 issue đã duyệt cho [PR #24](https://github.com/X181125/AstraLingo_App/pull/24). Khi thay đổi phạm vi, đối chiếu issue liên kết và cập nhật đồng thời [WBS](../../WBS.md), [tiêu chí](ACCEPTANCE_CRITERIA.md) và [ma trận](TRACEABILITY_MATRIX.md).

## US-01

**Khởi chạy và đo phiên bản gốc từ bản clone sạch** · [#11](https://github.com/X181125/AstraLingo_App/issues/11) · P0 · [WBS 1.1.1](../../WBS.md) · [Sprint 1](../sprints/sprint-01.md#us-01)

Là thành viên mới của nhóm, tôi muốn chạy đúng phiên bản AstraLingo chỉ bằng nội dung trong repo để có thể tái hiện lỗi và so sánh kết quả trước, sau mỗi thay đổi.

- **Phụ thuộc** Có thể bắt đầu ngay
- **Bằng chứng cần nộp** Bảng mốc ban đầu, kết quả chạy lệnh và danh sách giữ, chuyển, xóa hoặc cần xác minh.
- [Tiêu chí US-01](ACCEPTANCE_CRITERIA.md#us-01) · [Mã và kiểm thử](TRACEABILITY_MATRIX.md#us-01)

## US-02

**Loại bỏ khung Android cũ và mã thừa có bằng chứng** · [#12](https://github.com/X181125/AstraLingo_App/issues/12) · P0 · [WBS 1.1.2](../../WBS.md) · [Sprint 1](../sprints/sprint-01.md#us-02)

Là lập trình viên mobile, tôi muốn xác định ngay dự án Android nào thực sự dùng để chạy và đóng gói ứng dụng để tránh sửa nhầm bộ khung cũ và giảm tệp phải bảo trì.

- **Phụ thuộc** [US-01 (#11)](https://github.com/X181125/AstraLingo_App/issues/11)
- **Bằng chứng cần nộp** Diff riêng cho cleanup, bảng lý do từng nhóm file và log build từ bản sạch.
- [Tiêu chí US-02](ACCEPTANCE_CRITERIA.md#us-02) · [Mã và kiểm thử](TRACEABILITY_MATRIX.md#us-02)

## US-03

**Giữ hợp đồng API, đăng nhập và quyền truy cập khi tách backend** · [#13](https://github.com/X181125/AstraLingo_App/issues/13) · P0 · [WBS 1.1.3](../../WBS.md) · [Sprint 1](../sprints/sprint-01.md#us-03)

Là người dùng đang có tài khoản, tôi muốn tiếp tục đăng nhập, đổi mật khẩu và dùng dữ liệu riêng sau khi backend được tổ chức lại để có thể tiếp tục học trên phiên bản app đang dùng.

- **Phụ thuộc** [US-01 (#11)](https://github.com/X181125/AstraLingo_App/issues/11)
- **Bằng chứng cần nộp** Bảng hợp đồng trước/sau và kết quả ca đăng nhập, OTP, refresh, phân quyền.
- [Tiêu chí US-03](ACCEPTANCE_CRITERIA.md#us-03) · [Mã và kiểm thử](TRACEABILITY_MATRIX.md#us-03)

## US-04

**Tách màn hình, hook và gọi API mà vẫn giữ điều hướng Expo** · [#14](https://github.com/X181125/AstraLingo_App/issues/14) · P1 · [WBS 1.1.4](../../WBS.md) · [Sprint 1](../sprints/sprint-01.md#us-04)

Là người bảo trì giao diện, tôi muốn tìm được đoạn mã xử lý một thao tác mà không phải đọc cả màn hình để có thể sửa và kiểm thử tính năng mà ít ảnh hưởng đến các màn khác.

- **Phụ thuộc** [US-01 (#11)](https://github.com/X181125/AstraLingo_App/issues/11)
- **Bằng chứng cần nộp** Sơ đồ file cũ → file mới, ảnh tương ứng hai kích thước và kết quả kiểm thử điều hướng.
- [Tiêu chí US-04](ACCEPTANCE_CRITERIA.md#us-04) · [Mã và kiểm thử](TRACEABILITY_MATRIX.md#us-04)

## US-05

**Duy trì mức đầu vào, Home cá nhân hóa và mở chặng đúng điều kiện** · [#15](https://github.com/X181125/AstraLingo_App/issues/15) · P0 · [WBS 1.2.1](../../WBS.md) · [Sprint 2](../sprints/sprint-02.md#us-05)

Là học viên, tôi muốn được xếp mức, nhận đúng bài tiếp theo và giữ tiến độ đã học để có thể tiếp tục từ chặng phù hợp sau khi ứng dụng cập nhật.

- **Phụ thuộc** [US-01 (#11)](https://github.com/X181125/AstraLingo_App/issues/11)
- **Bằng chứng cần nộp** Kết quả `backend/test/placement.ts`, `backend/test/journey.ts` và kiểm thử Home bằng tài khoản có mức cụ thể.
- [Tiêu chí US-05](ACCEPTANCE_CRITERIA.md#us-05) · [Mã và kiểm thử](TRACEABILITY_MATRIX.md#us-05)

## US-06

**Giữ quyền học liệu, chú thích và kết quả Đọc, Nghe** · [#16](https://github.com/X181125/AstraLingo_App/issues/16) · P1 · [WBS 1.2.2](../../WBS.md) · [Sprint 2](../sprints/sprint-02.md#us-06)

Là học viên đồng thời là người soạn bài, tôi muốn đọc, nghe, lưu chú thích và kiểm soát nội dung tự tạo để có thể chia sẻ học liệu mà vẫn giữ riêng lịch sử và ghi chú.

- **Phụ thuộc** [US-01 (#11)](https://github.com/X181125/AstraLingo_App/issues/11)
- **Bằng chứng cần nộp** Biên bản hai tài khoản, một lượt Reading và một lượt Listening có mốc audio, đáp án và điểm dự kiến.
- [Tiêu chí US-06](ACCEPTANCE_CRITERIA.md#us-06) · [Mã và kiểm thử](TRACEABILITY_MATRIX.md#us-06)

## US-07

**Nộp Speaking và Writing an toàn khi mạng chậm hoặc AI lỗi** · [#17](https://github.com/X181125/AstraLingo_App/issues/17) · P0 · [WBS 1.2.3](../../WBS.md) · [Sprint 2](../sprints/sprint-02.md#us-07)

Là học viên, tôi muốn nghe lại bản ghi, lưu nháp bài viết và biết chính xác lúc bài được nộp để tránh mất nội dung hoặc nhầm góp ý AI với điểm chính thức.

- **Phụ thuộc** [US-01 (#11)](https://github.com/X181125/AstraLingo_App/issues/11)
- **Bằng chứng cần nộp** Kết quả test API, video hoặc ảnh quy trình từ chối và cấp lại mic trên máy thật, log trường hợp AI lỗi đã ẩn dữ liệu riêng.
- [Tiêu chí US-07](ACCEPTANCE_CRITERIA.md#us-07) · [Mã và kiểm thử](TRACEABILITY_MATRIX.md#us-07)

## US-08

**Giáo viên duyệt và trả đúng điểm cho học viên** · [#18](https://github.com/X181125/AstraLingo_App/issues/18) · P0 · [WBS 1.2.4](../../WBS.md) · [Sprint 2](../sprints/sprint-02.md#us-08)

Là giáo viên, tôi muốn nghe hoặc đọc bài, đối chiếu phân tích AI rồi tự công bố nhận xét để đảm bảo học viên chỉ nhận phiếu chấm đã được duyệt.

- **Phụ thuộc** [US-01 (#11)](https://github.com/X181125/AstraLingo_App/issues/11)
- **Bằng chứng cần nộp** Ảnh portal và Hồ sơ cùng mã lượt trước/sau công bố, kết quả test tranh chấp phiên bản và kiểm tra quyền.
- [Tiêu chí US-08](ACCEPTANCE_CRITERIA.md#us-08) · [Mã và kiểm thử](TRACEABILITY_MATRIX.md#us-08)

## US-09

**Bảo toàn lượt thi SAT và Mini Quiz khi tách nguồn đề** · [#19](https://github.com/X181125/AstraLingo_App/issues/19) · P1 · [WBS 1.2.5](../../WBS.md) · [Sprint 2](../sprints/sprint-02.md#us-09)

Là học viên làm đề, tôi muốn mở lại lượt thi, tiếp tục đúng đáp án và nhận điểm khớp đề đã làm để không mất tiến độ khi tải lại trang hoặc nguồn câu hỏi gặp sự cố.

- **Phụ thuộc** [US-01 (#11)](https://github.com/X181125/AstraLingo_App/issues/11)
- **Bằng chứng cần nộp** Kết quả test một đề SAT, Mini Quiz dùng nguồn mô phỏng và bộ dự phòng, kèm đối chiếu lịch sử.
- [Tiêu chí US-09](ACCEPTANCE_CRITERIA.md#us-09) · [Mã và kiểm thử](TRACEABILITY_MATRIX.md#us-09)

## US-10

**Giữ từ đã lưu và lịch ôn riêng của từng học viên** · [#20](https://github.com/X181125/AstraLingo_App/issues/20) · P1 · [WBS 1.2.6](../../WBS.md) · [Sprint 2](../sprints/sprint-02.md#us-10)

Là học viên, tôi muốn tra tiếng Anh, lưu từ và ôn đúng ngày đến hạn để có thể tiếp tục ôn từ cũ sau khi cập nhật ứng dụng.

- **Phụ thuộc** [US-01 (#11)](https://github.com/X181125/AstraLingo_App/issues/11)
- **Bằng chứng cần nộp** Bảng lịch ôn với đồng hồ cố định, test cách ly tài khoản và kết quả tra ảnh ghi rõ nhà cung cấp thật hay mô phỏng.
- [Tiêu chí US-10](ACCEPTANCE_CRITERIA.md#us-10) · [Mã và kiểm thử](TRACEABILITY_MATRIX.md#us-10)

## US-11

**Tập trung cấu hình AI, email, OAuth và lưu trữ** · [#21](https://github.com/X181125/AstraLingo_App/issues/21) · P1 · [WBS 1.3.1](../../WBS.md) · [Sprint 3](../sprints/sprint-03.md#us-11)

Là người vận hành, tôi muốn biết dịch vụ ngoài nào đang hoạt động và lỗi ở bước nào để xử lý sự cố mà vẫn bảo vệ dữ liệu học viên.

- **Phụ thuộc** [US-01 (#11)](https://github.com/X181125/AstraLingo_App/issues/11)
- **Bằng chứng cần nộp** Ma trận cấu hình và lỗi, log đã che dữ liệu riêng. Ca tích hợp ngoài chưa chạy phải được ghi riêng.
- [Tiêu chí US-11](ACCEPTANCE_CRITERIA.md#us-11) · [Mã và kiểm thử](TRACEABILITY_MATRIX.md#us-11)

## US-12

**Bảo toàn dữ liệu khi nâng phiên bản và khởi động lại** · [#22](https://github.com/X181125/AstraLingo_App/issues/22) · P0 · [WBS 1.3.2](../../WBS.md) · [Sprint 3](../sprints/sprint-03.md#us-12)

Là người quản lý hệ thống, tôi muốn nâng phiên bản ứng dụng và khởi động lại dịch vụ mà vẫn giữ hồ sơ học tập để bảo vệ lịch sử, điểm và bản ghi đã tích lũy.

- **Phụ thuộc** [US-01 (#11)](https://github.com/X181125/AstraLingo_App/issues/11)
- **Bằng chứng cần nộp** Bảng đối chiếu trước/sau theo ID thử, log migration, seed, restart và bằng chứng phục hồi khi áp dụng.
- [Tiêu chí US-12](ACCEPTANCE_CRITERIA.md#us-12) · [Mã và kiểm thử](TRACEABILITY_MATRIX.md#us-12)

## US-13

**Bàn giao tài liệu và kết quả kiểm thử từ bản clone sạch** · [#23](https://github.com/X181125/AstraLingo_App/issues/23) · P0 · [WBS 1.3.3](../../WBS.md) · [Sprint 3](../sprints/sprint-03.md#us-13)

Là thành viên tiếp nhận dự án, tôi muốn dựng ứng dụng, tìm API và chạy lại các bài kiểm thử từ tài liệu trong repo để có thể bảo trì phiên bản mới mà không phụ thuộc máy của tác giả.

- **Phụ thuộc** [US-02 (#12)](https://github.com/X181125/AstraLingo_App/issues/12), [US-03 (#13)](https://github.com/X181125/AstraLingo_App/issues/13), [US-04 (#14)](https://github.com/X181125/AstraLingo_App/issues/14), [US-05 (#15)](https://github.com/X181125/AstraLingo_App/issues/15), [US-06 (#16)](https://github.com/X181125/AstraLingo_App/issues/16), [US-07 (#17)](https://github.com/X181125/AstraLingo_App/issues/17), [US-08 (#18)](https://github.com/X181125/AstraLingo_App/issues/18), [US-09 (#19)](https://github.com/X181125/AstraLingo_App/issues/19), [US-10 (#20)](https://github.com/X181125/AstraLingo_App/issues/20), [US-11 (#21)](https://github.com/X181125/AstraLingo_App/issues/21), [US-12 (#22)](https://github.com/X181125/AstraLingo_App/issues/22)
- **Bằng chứng cần nộp** Liên kết CI, tài liệu bàn giao, báo cáo đối chiếu US-01 và checklist còn chờ thử thật.
- [Tiêu chí US-13](ACCEPTANCE_CRITERIA.md#us-13) · [Mã và kiểm thử](TRACEABILITY_MATRIX.md#us-13)
