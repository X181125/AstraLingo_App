# WBS · Refactor AstraLingo

**1.0 · Bàn giao AstraLingo sau refactor** gồm ba nhóm sản phẩm theo [milestone GitHub](https://github.com/X181125/AstraLingo_App/milestones). Mã `1.s.k` xác định nhóm sprint `s` và gói việc `k` trong sprint đó. Ví dụ `1.2.3` là US-07, theo dõi luồng nộp Speaking và Writing trong issue #17. Số thứ tự là mã phân rã công việc, không biểu thị số tuần.

[Điều lệ và cách nghiệm thu](bao-cao/goi2-ke-hoach.md) · [13 user story](docs/requirements/USER_STORIES.md) · [52 tiêu chí](docs/requirements/ACCEPTANCE_CRITERIA.md) · [Ma trận truy vết](docs/requirements/TRACEABILITY_MATRIX.md) · [Tổng kết kỹ thuật](bao-cao/goi6-tong-ket.md)

| Nhóm | Sprint và báo cáo | Story | AC | P0 / P1 | Hồ sơ kỹ thuật |
|---|---|---:|---:|---:|---|
| 1.1 | [Sprint 1 – Foundation & Cleanup](bao-cao/goi3-sprint1.md) | 4 | 16 | 3 / 1 | [Nghiệm thu](docs/sprints/sprint-01.md) |
| 1.2 | [Sprint 2 – Business Logic Refactoring](bao-cao/goi4-sprint2.md) | 6 | 24 | 3 / 3 | [Nghiệm thu](docs/sprints/sprint-02.md) |
| 1.3 | [Sprint 3 – Infrastructure & Delivery](bao-cao/goi5-sprint3.md) | 3 | 12 | 2 / 1 | [Nghiệm thu](docs/sprints/sprint-03.md) |
| **1.0** | **Tổng** | **13** | **52** | **8 / 5** | [PR #24](https://github.com/X181125/AstraLingo_App/pull/24) |

## Quan hệ phụ thuộc

```mermaid
flowchart LR
  A["1.1.1 · #11<br/>Chốt mốc gốc"] --> B["1.1.2–1.1.4<br/>#12–14"]
  A --> C["1.2.1–1.2.6<br/>#15–20"]
  A --> D["1.3.1–1.3.2<br/>#21–22"]
  B --> E["1.3.3 · #23<br/>Bàn giao và kiểm thử"]
  C --> E
  D --> E
```

Các issue #12–#22 cùng phụ thuộc #11. Mỗi gói trong ba nhóm giữa có thể bắt đầu sau khi chốt mốc gốc. #23 cần đủ bằng chứng của **cả 11 gói**. Milestone không có ngày đến hạn và nhóm chưa ghi thời lượng từng gói, nên chưa tính được đường găng theo thời gian. Sprint cho biết phạm vi bàn giao, không xác nhận issue đã đóng.

## 1.1 · Sprint 1 – Foundation & Cleanup

US-01 đến US-04. Đo phiên bản gốc, dọn mã thừa, tách backend và tổ chức lại màn hình Expo. [Milestone 1](https://github.com/X181125/AstraLingo_App/milestone/1).

| WBS | Issue | Gói bàn giao | Ưu tiên | Cần trước | Truy vết |
|---|---|---|---|---|---|
| 1.1.1 | [#11](https://github.com/X181125/AstraLingo_App/issues/11) | [Mốc so sánh và quy trình dựng sạch](docs/requirements/USER_STORIES.md#us-01) | P0 | — | [US-01 · 4 AC](docs/requirements/TRACEABILITY_MATRIX.md#us-01) |
| 1.1.2 | [#12](https://github.com/X181125/AstraLingo_App/issues/12) | [Biên bản dọn mã, bằng chứng Android](docs/requirements/USER_STORIES.md#us-02) | P0 | #11 | [US-02 · 4 AC](docs/requirements/TRACEABILITY_MATRIX.md#us-02) |
| 1.1.3 | [#13](https://github.com/X181125/AstraLingo_App/issues/13) | [Phiên, OTP, phân quyền và API tương thích](docs/requirements/USER_STORIES.md#us-03) | P0 | #11 | [US-03 · 4 AC](docs/requirements/TRACEABILITY_MATRIX.md#us-03) |
| 1.1.4 | [#14](https://github.com/X181125/AstraLingo_App/issues/14) | [Điều hướng Expo, hook và thành phần UI](docs/requirements/USER_STORIES.md#us-04) | P1 | #11 | [US-04 · 4 AC](docs/requirements/TRACEABILITY_MATRIX.md#us-04) |

## 1.2 · Sprint 2 – Business Logic Refactoring

US-05 đến US-10. Bảo toàn lộ trình, học liệu, bài nộp, chấm điểm, thi và ôn tập. [Milestone 2](https://github.com/X181125/AstraLingo_App/milestone/2).

| WBS | Issue | Gói bàn giao | Ưu tiên | Cần trước | Truy vết |
|---|---|---|---|---|---|
| 1.2.1 | [#15](https://github.com/X181125/AstraLingo_App/issues/15) | [Xếp lớp, Home và quy tắc mở chặng](docs/requirements/USER_STORIES.md#us-05) | P0 | #11 | [US-05 · 4 AC](docs/requirements/TRACEABILITY_MATRIX.md#us-05) |
| 1.2.2 | [#16](https://github.com/X181125/AstraLingo_App/issues/16) | [Học liệu, chú thích và điểm Đọc, Nghe](docs/requirements/USER_STORIES.md#us-06) | P1 | #11 | [US-06 · 4 AC](docs/requirements/TRACEABILITY_MATRIX.md#us-06) |
| 1.2.3 | [#17](https://github.com/X181125/AstraLingo_App/issues/17) | [Nộp Viết, Nói và xử lý khi AI lỗi](docs/requirements/USER_STORIES.md#us-07) | P0 | #11 | [US-07 · 4 AC](docs/requirements/TRACEABILITY_MATRIX.md#us-07) |
| 1.2.4 | [#18](https://github.com/X181125/AstraLingo_App/issues/18) | [Phiếu chấm, quyền nghe và công bố](docs/requirements/USER_STORIES.md#us-08) | P0 | #11 | [US-08 · 4 AC](docs/requirements/TRACEABILITY_MATRIX.md#us-08) |
| 1.2.5 | [#19](https://github.com/X181125/AstraLingo_App/issues/19) | [SAT và Mini Quiz theo đề đã giao](docs/requirements/USER_STORIES.md#us-09) | P1 | #11 | [US-09 · 4 AC](docs/requirements/TRACEABILITY_MATRIX.md#us-09) |
| 1.2.6 | [#20](https://github.com/X181125/AstraLingo_App/issues/20) | [Từ điển và lịch ôn theo học viên](docs/requirements/USER_STORIES.md#us-10) | P1 | #11 | [US-10 · 4 AC](docs/requirements/TRACEABILITY_MATRIX.md#us-10) |

## 1.3 · Sprint 3 – Infrastructure & Delivery

US-11 đến US-13. Rà tích hợp, bảo toàn dữ liệu, kiểm thử hồi quy và bàn giao. [Milestone 3](https://github.com/X181125/AstraLingo_App/milestone/3).

| WBS | Issue | Gói bàn giao | Ưu tiên | Cần trước | Truy vết |
|---|---|---|---|---|---|
| 1.3.1 | [#21](https://github.com/X181125/AstraLingo_App/issues/21) | [Cấu hình và kiểm soát dịch vụ ngoài](docs/requirements/USER_STORIES.md#us-11) | P1 | #11 | [US-11 · 4 AC](docs/requirements/TRACEABILITY_MATRIX.md#us-11) |
| 1.3.2 | [#22](https://github.com/X181125/AstraLingo_App/issues/22) | [Kiểm chứng migration và bảo toàn dữ liệu](docs/requirements/USER_STORIES.md#us-12) | P0 | #11 | [US-12 · 4 AC](docs/requirements/TRACEABILITY_MATRIX.md#us-12) |
| 1.3.3 | [#23](https://github.com/X181125/AstraLingo_App/issues/23) | [Hợp đồng, CI và hồ sơ bàn giao](docs/requirements/USER_STORIES.md#us-13) | P0 | #12–#22 | [US-13 · 4 AC](docs/requirements/TRACEABILITY_MATRIX.md#us-13) |
