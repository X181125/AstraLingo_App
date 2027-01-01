import { bool, cefr, choice, date, id, int, language, list, model, nullable, num, obj, pagination,
  str, text, type Register } from './schema.js';

const levelId = { ...id, maximum: 6 };
const level = model('UserLevel', obj({ id: levelId, code: cefr, name: str }));
const profile = model('LearnerProfile', obj({
  id: str, email: str, fullName: str, nativeLang: str, targetLang: str, avatarUrl: nullable(str), createdAt: date,
}, { level }));
const category = model('Topic', obj({ id, type: { const: 'TOPIC' }, title: str }));
const contentType = choice('READING', 'LISTENING', 'SPEAKING', 'WRITING');
const status = choice('DRAFT', 'PUBLISHED', 'ARCHIVED');
const brief = text(10000);
const detail = model('ContentDetail', obj({}, {
  plainText: brief, transcript: brief, promptText: brief, audioUrl: str, wordCount: { ...int, minimum: 0 },
  sampleAnswer: brief, accent: brief, speedLevel: brief, durationSec: { ...num, minimum: 0 },
  expectedPointsJson: {}, constraintsJson: {}, structuredJson: {}, transcriptJson: {},
}));
const required = { title: text(120, 2), categoryId: id, levelId, detail };
const editable = {
  description: nullable(brief), estimatedCefr: nullable(cefr), difficultyScore: nullable(num),
  sourceLang: language, targetLang: { const: 'en' }, status, isPublic: bool,
};
const item = model('ContentItem', obj({
  id, lessonId: str, title: str, description: str, contentType, status, isPublic: bool,
  category, categoryId: id, authorId: nullable(str), sourceLang: str, targetLang: str, difficultyScore: nullable(num),
}, { level, levelId, estimatedCefr: cefr, readingPassage: nullable(detail), listeningAudio: nullable(detail),
  speakingPrompt: nullable(detail), writingPrompt: nullable(detail) }));
const root = '/content-items';
const path = root + '/{publicId}';
const owner = 'Chỉ tác giả. Dùng ID số của học liệu.';
const visible = 'Bài của mình hoặc bài công khai.';
const query = { ...pagination(20), contentType, status, categoryId: id, levelId, q: text(120), isPublic: bool, includeDetail: bool };
const page = model('ContentPage', obj({ items: list(item), total: int, page: int, limit: int, totalPages: int }));

export function catalogContracts(add: Register) {
  add('get', '/user-levels', 'Liệt kê sáu mức từ A1 đến C2', list(level), { public: true });
  add('get', '/users/me', 'Đọc hồ sơ của phiên đăng nhập', profile);
  add('put', '/users/me', 'Cập nhật các trường hồ sơ được gửi', profile, {
    input: obj({}, { fullName: text(60, 2), nativeLang: choice('vi', 'en', 'other'), targetLang: { const: 'en' },
      avatarUrl: nullable({ ...text(2000), pattern: '^https://' }), levelId: nullable(levelId) }),
    access: 'Chọn levelId mới sẽ tách mức đang học khỏi kết quả đầu vào.',
  });
  add('get', '/content-categories', 'Liệt kê chủ đề có khóa tiếng Anh', list(category),
    { public: true, query: { type: str }, access: 'Bỏ qua type hoặc gửi TOPIC. Loại khác trả danh sách rỗng.' });
  add('get', '/content-categories/{publicId}', 'Đọc một chủ đề tiếng Anh', category, { public: true });
  add('get', root, 'Lọc học liệu được phép xem', page, { query, access: visible });
  add('get', root + '/mine', 'Lọc học liệu do mình tạo', page, { query, access: owner });
  add('get', root + '/explore', 'Khám phá học liệu đã công bố', page, { query, public: true });
  add('get', path, 'Xem nội dung bài học', item, { access: visible, query: { includeDetail: { ...bool, default: true } } });
  add('post', root, 'Tạo học liệu tiếng Anh', item, {
    input: obj({ ...required, contentType }, editable), statuses: [201],
    access: 'Trong detail, gửi plainText cho Đọc, transcript cho Nghe hoặc promptText cho Nói và Viết. Audio cần HTTPS hoặc đường dẫn bản ghi của mình.',
  });
  add('put', path, 'Sửa một phần nội dung, giữ nguyên loại bài', item,
    { input: obj({}, { ...required, ...editable }), access: owner });
  add('patch', path + '/status', 'Đặt trạng thái và chỉ công khai khi PUBLISHED', item, { input: obj({ status }), access: owner });
  add('patch', path + '/publish', 'Công bố học liệu', item, { access: owner });
  add('patch', path + '/unpublish', 'Chuyển bài về nháp', item, { access: owner });
  add('delete', path, 'Lưu trữ bài bằng trạng thái ARCHIVED', item, { access: owner });
  add('post', path + '/duplicate', 'Sao chép bài thành nháp riêng', item, { statuses: [201, 404], access: visible });
  add('post', path + '/report', 'Gửi hoặc thay thế báo cáo vi phạm', obj({ reported: { const: true } }),
    { input: obj({ reason: text(100, 2) }, { description: text(400) }), access: 'Chỉ bài công khai của tác giả khác.' });
}
