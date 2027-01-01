# Phiếu review chéo · PR #24

Ghi SHA đã kiểm tra, người thực hiện, môi trường và thời gian vào bình luận review. Đối chiếu [ma trận](../docs/requirements/TRACEABILITY_MATRIX.md). Các ô dưới đây dành cho người duyệt độc lập.

- [ ] Dựng bằng lockfile, kiểm tra `/api/health`, đăng nhập học viên và giáo viên.
- [ ] Chọn một thao tác có tham số số và một thao tác có mã chuỗi từ [hợp đồng](../API_CONTRACT.md). So method, path, quyền, body, dữ liệu và lỗi.
- [ ] Dùng hai tài khoản kiểm tra không đọc chéo bài, audio và điểm nháp. Thử công bố cùng revision từ hai cửa sổ.
- [ ] Đối chiếu tiến độ sau nâng cấp và restart. Kiểm tra khả năng hoàn tác mà vẫn giữ volume.
- [ ] Đính kèm bằng chứng thiết bị thật hoặc ghi rõ ca chưa kiểm chứng. Ẩn thông tin đăng nhập, nội dung riêng và URL có chữ ký.
- [ ] Xem lại phần thay đổi ngoài phạm vi, kết quả CI và tình trạng issue. Ghi quyết định của người duyệt.

| Trường cần ghi | Mẫu |
|---|---|
| Mã và phiên bản | US-08-AC3, SHA đang xem xét |
| Hành vi mong đợi | Một lần công bố thành công, lần ghi muộn trả 409 |
| Quan sát thực tế | Điền sau khi chạy và đính kèm bằng chứng đã ẩn thông tin riêng |
| Quyết định | Chấp nhận, yêu cầu sửa hoặc cần xác minh thêm |
