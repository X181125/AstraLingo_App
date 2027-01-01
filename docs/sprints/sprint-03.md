# Sprint 3 – Infrastructure & Delivery · Hồ sơ nghiệm thu

[Báo cáo Sprint 3](../../bao-cao/goi5-sprint3.md) · [WBS 1.3](../../WBS.md) · [Kế hoạch test](../testing/TEST_PLAN.md) · [Kết quả](../testing/TEST_REPORT.md)

US-11 đến US-13. Rà tích hợp, bảo toàn dữ liệu, kiểm thử hồi quy và bàn giao. Dùng các bước dưới đây khi kiểm tra lại từng issue trên cùng bản dựng.

## US-11

**Tập trung cấu hình AI, email, OAuth và lưu trữ** · [#21](https://github.com/X181125/AstraLingo_App/issues/21) · [Chi tiết 4 AC](../requirements/ACCEPTANCE_CRITERIA.md#us-11) · [Tệp và test](../requirements/TRACEABILITY_MATRIX.md#us-11)

Ma trận cấu hình và lỗi, log đã che dữ liệu riêng. Ca tích hợp ngoài chưa chạy phải được ghi riêng.

1. **Chọn AI nhất quán**. Kiểm tra khả năng AI và thực hiện một yêu cầu mẫu trong từng cấu hình. Ưu tiên OpenAI khi có cấu hình, thử chỉ Gemini và không có khóa.
2. **Nhật ký có giới hạn**. Kiểm tra kết quả và bản ghi `AiRequest` cho thao tác có theo dõi. Đối chiếu trạng thái và thời lượng, kiểm tra giới hạn dữ liệu nhật ký.
3. **Email và OAuth**. Yêu cầu OTP và hoàn tất đăng nhập xã hội. Mô phỏng lỗi SMTP và ticket một lần. Chờ hộp thư và OAuth thật.
4. **Lưu và phát lại audio**. Lưu một bản ghi rồi nghe bằng tài khoản sở hữu, giáo viên được phép và học viên khác. PostgreSQL trong Compose và bucket giả lập. Chờ Supabase thật.

## US-12

**Bảo toàn dữ liệu khi nâng phiên bản và khởi động lại** · [#22](https://github.com/X181125/AstraLingo_App/issues/22) · [Chi tiết 4 AC](../requirements/ACCEPTANCE_CRITERIA.md#us-12) · [Tệp và test](../requirements/TRACEABILITY_MATRIX.md#us-12)

Bảng đối chiếu trước/sau theo ID thử, log migration, seed, restart và bằng chứng phục hồi khi áp dụng.

1. **Khởi tạo mới**. Chạy migration và seed hai lần. Deploy và seed lặp trên CSDL thử, so số bản ghi và mã bài.
2. **Nâng từ V2.0**. Áp dụng migration của bản mới, sau đó chạy seed. 11 migration gốc cộng 3 hiện có. So điểm A1, từ, thẻ và audio theo ID.
3. **Khởi động lại**. Khởi động lại dịch vụ trong cùng project Compose với volume thử được giữ. Restart cùng volume, so điểm và lịch ôn. Kiểm tra nghe với tài khoản giáo viên thử.
4. **Kiểm chứng thay đổi dữ liệu**. So sánh trên cùng bộ dữ liệu và thử đường phục hồi khi có thay đổi schema. So bản ghi bằng truy vấn theo khóa. Giữ nguyên cấu trúc và chỉ mục.

## US-13

**Bàn giao tài liệu và kết quả kiểm thử từ bản clone sạch** · [#23](https://github.com/X181125/AstraLingo_App/issues/23) · [Chi tiết 4 AC](../requirements/ACCEPTANCE_CRITERIA.md#us-13) · [Tệp và test](../requirements/TRACEABILITY_MATRIX.md#us-13)

Liên kết CI, tài liệu bàn giao, báo cáo đối chiếu US-01 và checklist còn chờ thử thật.

1. **Bàn giao từ đầu**. Làm theo tài liệu để chạy web học viên, API và portal. Đối chiếu cách dựng hai cổng và hướng dẫn Android.
2. **Khớp tài liệu API**. Đối chiếu tài liệu với hành vi và test của từng nhóm API bị tác động. Đối chiếu manifest, schema, lỗi và quyền trên các ca đại diện.
3. **Kiểm thử cuối**. Chạy `npm run check`, `npm test`, Docker smoke có restart và `scripts/web-regression.mjs` theo đúng môi trường. So với mốc ban đầu và tách kết quả CI, máy ảo, dịch vụ mô phỏng.
4. **Đánh giá tổng thể**. Người review đối chiếu với phạm vi đã duyệt. Tổng hợp diff, giới hạn và cách hoàn tác. Chờ người duyệt PR xác nhận.
