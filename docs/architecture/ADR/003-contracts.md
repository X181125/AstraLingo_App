# Một nguồn hợp đồng và nhiều phép kiểm tra

[Nhật ký quyết định](../../../nhat-ky-quyet-dinh.md) · Áp dụng trên nhánh PR #24, đang chờ duyệt.

## Bối cảnh

Sau lần tách API ban đầu có 75 thao tác, chỉ 42 trong 309 cặp phương thức và đường dẫn mobile khớp tài liệu. Một số tham số có tập giá trị hữu hạn và cần so từng giá trị.

## Quyết định

Viết mô tả theo module trong backend/src/contracts. Dùng cùng đối tượng OpenAPI cho GET /api/openapi.json và công cụ sinh API_CONTRACT.md. Khi kiểm kê, bung enum đường dẫn, chuẩn hóa ID và giữ nguyên phương thức HTTP. CI từ chối tài liệu cũ hoặc thiếu cặp mobile.

## Đánh đổi và kiểm chứng

Duy trì hai danh mục viết tay dễ tạo chênh lệch. Công cụ sinh vẫn phụ thuộc độ chính xác của schema. [Test route](../../../backend/test/contracts.test.ts) bắt trùng hoặc thiếu, [kiểm thử tích hợp](../../../backend/test/api.test.ts) đối chiếu JSON bằng Ajv trên các ca tiêu biểu. Khi thay đổi nghiệp vụ, cập nhật thêm test quyền và trạng thái tương ứng.
