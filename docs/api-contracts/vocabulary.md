# Từ điển và ôn thẻ

[Words](../../API_CONTRACT.md#api-words) · [Decks](../../API_CONTRACT.md#api-flashcard-decks) · [Progress](../../API_CONTRACT.md#api-flashcard-progress) · [Quy tắc lịch ôn](../../backend/src/vocabulary/review.ts)

## Tra cứu

Dùng JWT. `GET /api/words?search=photosynthesis&page=1&limit=20` trả `data` là mảng từ và `metadata` gồm `page`, `limit`, `total`, `totalPages`. Để trống tìm kiếm vẫn có danh sách. Chọn tiếng Anh mặc định và bỏ bộ lọc `level` khi tra dữ liệu WordNet.

`GET /api/words/photosynthesis` trả đối tượng trực tiếp. Đoạn dưới chỉ minh họa các trường cần đọc.

```json
{"word":"photosynthesis","definition":"<nghĩa lấy từ từ điển>","languageCode":"en"}
```

`GET /api/learn/dictionary?q=garden&page=1` dùng dạng `data.items`, `total` và `hasMore`. Bỏ `page` thì `data` là mảng. Khi tra ảnh, gửi ảnh theo hợp đồng [visual-vocabulary](../../API_CONTRACT.md#api-ai) và để người học chọn từ trước khi lưu.

## Tạo thẻ và ghi nhận lịch ôn

1. Tạo bộ bằng `POST /api/flashcard-decks` với `{"title":"Biology"}`. Nếu chọn bộ công khai của người khác, dùng `POST /api/flashcard-decks/7/clone` và lấy ID của `data.newDeck`. Lịch ôn thuộc riêng từng tài khoản.
2. Với bộ số 12, gửi `POST /api/flashcards` cùng `{"deckId":12,"word":"leaf","translation":"lá cây"}`. Đọc `data.id` của thẻ mới.
3. Lấy thẻ đến hạn bằng `GET /api/flashcard-progress/deck/12`. Giả sử thẻ số 23, gửi `POST /api/flashcard-progress/answer` với `{"cardId":23,"quality":"good"}`. Đọc `boxNumber` và `nextReview`. Luồng `POST /api/learn/cards/:id/review` dùng mã chuỗi và trường `answer`.
4. Lấy lịch mới từ API. Ôn trước hạn có thể trả 409. Ghi nhận trên bộ chưa sao chép có thể trả 404.

| Mức nhớ | again | hard | good | easy |
|---|---:|---:|---:|---:|
| Số ngày chờ khi đang ở hộp 1 | 0 | 1 | 4 | 12 |

Bảng dùng cùng một thời điểm UTC ở hộp 1. [Test quy tắc](../../backend/test/rules.test.ts) cố định đồng hồ để so sánh được.
