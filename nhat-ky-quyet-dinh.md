# Nhật ký quyết định · AstraLingo

Các mục dưới đây ghi lại quyết định thể hiện trong mã của [PR #24](https://github.com/X181125/AstraLingo_App/pull/24). Trạng thái áp dụng trên nhánh được tách khỏi việc nhóm phê duyệt và merge.

| Mã | Phạm vi | Quyết định | Truy vết |
|---|---|---|---|
| [ADR 01](docs/architecture/ADR/001-boundaries.md) | Nền tảng | Giữ đường dẫn Expo, dùng cổng giáo viên riêng và chia API theo chức năng | [US-03](docs/requirements/TRACEABILITY_MATRIX.md#us-03), [US-04](docs/requirements/TRACEABILITY_MATRIX.md#us-04) |
| [ADR 02](docs/architecture/ADR/002-submissions.md) | Bài nộp | Tách gợi ý AI khỏi điểm công bố, kiểm soát lượt lưu bằng revision | [US-07](docs/requirements/TRACEABILITY_MATRIX.md#us-07), [US-08](docs/requirements/TRACEABILITY_MATRIX.md#us-08) |
| [ADR 03](docs/architecture/ADR/003-contracts.md) | Bàn giao | Sinh tài liệu từ OpenAPI và kiểm tra ngược với bộ tương thích | [US-13](docs/requirements/TRACEABILITY_MATRIX.md#us-13) |

[Biên bản dọn mã và bảo toàn dữ liệu](docs/REFACTOR.md#quyết-định-về-mã-và-dữ-liệu) giải thích lý do giữ 14 migration. Khi thay đổi một quyết định, tạo mục kế tiếp, chỉ ra quyết định được thay thế và gắn bằng chứng mới.
