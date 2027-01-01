# Kế hoạch refactor AstraLingo

## 1. Điều lệ dự án

Bảo toàn luồng học tiếng Anh và chấm bài của phiên bản `f1cdfca` trong khi tách mã theo trách nhiệm. Sản phẩm bàn giao gồm một nhánh có thể dựng độc lập, [WBS](../WBS.md), [API contract](../API_CONTRACT.md), bộ kiểm thử và hướng dẫn vận hành hai cổng. Phạm vi là 13 issue #11–#23. Thay đổi chương trình học, dọn dữ liệu người dùng và phát hành lên cửa hàng nằm ngoài đợt này.

## 2. Các bên liên quan

| Vai trò | Quyền lợi cần bảo vệ | Bằng chứng |
|---|---|---|
| Học viên | Giữ phiên, cấp độ, bài làm và lịch ôn | So ID và điểm ở lần đọc lại |
| Giáo viên | Chọn đúng học viên, nghe đúng audio, giữ nháp riêng | Kiểm thử hai phiên và xung đột khi lưu |
| Người bảo trì | Tìm nhanh code, API, cách dựng và hoàn tác | [Kiến trúc](../ARCHITECTURE.md) và [bàn giao](../docs/REFACTOR.md) |
| Người duyệt | Đối chiếu từng điều kiện chấp nhận | [Ma trận](../docs/requirements/TRACEABILITY_MATRIX.md) và [phiếu review](review-cheo.md) |

## 3. Cách tiếp cận

Dùng chung một mốc dữ liệu. Đo trước khi tách mã. Chia phạm vi thành [nền tảng](goi3-sprint1.md), [nghiệp vụ](goi4-sprint2.md) và [hạ tầng, bàn giao](goi5-sprint3.md). So thay đổi theo từng mã WBS. Ghi rõ khi dùng mô phỏng hoặc chưa đủ điều kiện kiểm tra.

## 4. Định nghĩa hoàn thành

Một gói có đủ bằng chứng khi xác định được mã nguồn, cách kiểm tra từng AC và kết quả ở đúng môi trường. Nếu còn điều kiện chỉ kiểm chứng được trên máy thật thì phải ghi nhận riêng và chờ người duyệt quyết định. Trước khi tích hợp, kiểm tra CI tại đúng SHA, không để sót dữ liệu cá nhân và xác nhận đường hoàn tác. Quyết định merge thuộc người duyệt PR.

## 5. Kế hoạch Sprint 1

Chốt #11 trước, sau đó kiểm riêng #12, #13 và #14. Đầu ra tối thiểu là mốc chạy sạch, danh mục tệp giữ hoặc đã bỏ, ranh giới API, cấu trúc Expo và tập kiểm thử lặp lại. [Các bước kiểm tra Sprint 1](../docs/sprints/sprint-01.md).

## 6. Bằng chứng khởi đầu

Dùng [CI mốc gốc](https://github.com/X181125/AstraLingo_App/actions/runs/52317807300), [biên bản so sánh](../docs/REFACTOR.md) và [13 story](../docs/requirements/USER_STORIES.md). GitHub có ba milestone cho đợt refactor. Mốc đo ban đầu thuộc US-01, không tính thành một sprint bổ sung.
