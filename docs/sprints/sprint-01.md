# Sprint 1 – Foundation & Cleanup · Hồ sơ nghiệm thu

[Báo cáo Sprint 1](../../bao-cao/goi3-sprint1.md) · [WBS 1.1](../../WBS.md) · [Kế hoạch test](../testing/TEST_PLAN.md) · [Kết quả](../testing/TEST_REPORT.md)

US-01 đến US-04. Đo phiên bản gốc, dọn mã thừa, tách backend và tổ chức lại màn hình Expo. Dùng các bước dưới đây khi kiểm tra lại từng issue trên cùng bản dựng.

## US-01

**Khởi chạy và đo phiên bản gốc từ bản clone sạch** · [#11](https://github.com/X181125/AstraLingo_App/issues/11) · [Chi tiết 4 AC](../requirements/ACCEPTANCE_CRITERIA.md#us-01) · [Tệp và test](../requirements/TRACEABILITY_MATRIX.md#us-01)

Bảng mốc ban đầu, kết quả chạy lệnh và danh sách giữ, chuyển, xóa hoặc cần xác minh.

1. **Chốt mốc đối chiếu**. Nhóm bắt đầu đo. SHA gốc, phiên bản công cụ và môi trường cô lập.
2. **Dựng môi trường độc lập**. Chạy `node scripts/docker-setup.mjs` và `docker compose up --build -d --wait` bằng project thử riêng. Kiểm tra trạng thái bốn dịch vụ sau khi migrate và seed.
3. **Đo bộ kiểm thử**. Chạy typecheck, test backend/mobile, Docker smoke và web regression. So typecheck, số ca và phạm vi từng môi trường.
4. **Lập bản đồ thay đổi**. Đối chiếu import, route, scripts, CI và Docker. Đối chiếu tập tin, điểm vào Expo và phương án hoàn tác.

## US-02

**Loại bỏ khung Android cũ và mã thừa có bằng chứng** · [#12](https://github.com/X181125/AstraLingo_App/issues/12) · [Chi tiết 4 AC](../requirements/ACCEPTANCE_CRITERIA.md#us-02) · [Tệp và test](../requirements/TRACEABILITY_MATRIX.md#us-02)

Diff riêng cho cleanup, bảng lý do từng nhóm file và log build từ bản sạch.

1. **Xác nhận bộ khung cũ**. Kiểm tra manifest, Gradle, Expo, EAS, scripts và CI. Khung Android gốc đã được dọn trước mốc đo ở 8c60ce3.
2. **Kiểm tra tham chiếu gián tiếp**. Rà route theo tên file, import động, config plugin, asset, lockfile và lệnh build. Giữ route, tài nguyên được tham chiếu gián tiếp và plugin Expo.
3. **Cài và build lại**. Cài sạch dependency, xuất web và dựng bản Android bằng quy trình hiện có. APK x86_64 đến màn Đăng nhập trên API 37. Chưa thử bản ký trên máy thật.
4. **Bảo toàn dữ liệu**. Soát danh sách file được xóa và đối chiếu đường dẫn đã duyệt. So diff với mốc gốc, đợt này giữ nguyên Prisma, seed và dữ liệu.

## US-03

**Giữ hợp đồng API, đăng nhập và quyền truy cập khi tách backend** · [#13](https://github.com/X181125/AstraLingo_App/issues/13) · [Chi tiết 4 AC](../requirements/ACCEPTANCE_CRITERIA.md#us-03) · [Tệp và test](../requirements/TRACEABILITY_MATRIX.md#us-03)

Bảng hợp đồng trước/sau và kết quả ca đăng nhập, OTP, refresh, phân quyền.

1. **Tương thích với client hiện hành**. So sánh trước và sau theo method, path, quyền, status và trường phản hồi. Khớp đường dẫn Express và kiểm tra schema của phản hồi mẫu.
2. **Làm mới phiên**. App gọi một API cần đăng nhập. Đổi token rồi thử lại tối đa một lần, xử lý khi refresh lỗi.
3. **Đặt lại mật khẩu**. Đổi mật khẩu rồi thử lại mã và token cũ. Mã sai, hết hạn, dùng lại và thu hồi JWT cũ sau khi đổi mật khẩu.
4. **Cách ly tài khoản**. B truy vấn bài riêng của A hoặc dùng route quản trị. Dùng tài khoản ngoài và học viên để kiểm tra quyền đọc, nghe và chấm.

## US-04

**Tách màn hình, hook và gọi API mà vẫn giữ điều hướng Expo** · [#14](https://github.com/X181125/AstraLingo_App/issues/14) · [Chi tiết 4 AC](../requirements/ACCEPTANCE_CRITERIA.md#us-04) · [Tệp và test](../requirements/TRACEABILITY_MATRIX.md#us-04)

Sơ đồ file cũ → file mới, ảnh tương ứng hai kích thước và kết quả kiểm thử điều hướng.

1. **Trách nhiệm rõ ràng**. Xem diff sau tách. Theo dõi từ route vào hook, phần hiển thị và client HTTP.
2. **Đường dẫn cũ**. Mở trực tiếp Home, Study, Dictionary, Profile, một bài luyện và Mini Quiz, sau đó quay lại. Đi qua liên kết học, lịch sử, hồ sơ và điều hướng quay lại trên web.
3. **Phản hồi trên màn hình**. Đối chiếu màn trước/sau ở chế độ sáng và tối. Đối chiếu giao diện sáng và tối tại 390 và 1280 px. Chờ kiểm tra bàn phím trên máy thật.
4. **Rời màn hình khi thao tác còn chạy**. Rời màn hình rồi mở lại ba lần. Đổi bài, thoát màn nghe và kiểm tra audio cũ dừng.
