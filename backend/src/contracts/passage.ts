import { bool, choice, date, deleted, id, int, list, model, nil, nullable, num, obj, str, text, type Register } from './schema.js';

const ref = { audioId: id, promptId: id, contentItemId: id };
const detail = model('LessonDetail', obj({
  id, contentItemId: id,
  contentItem: obj({ id, title: str, authorId: nullable(str), status: str, isPublic: bool, description: str }),
  transcriptJson: obj({ segments: list(obj({ startSec: num, text: str })) }),
}, { transcript: str, promptText: str, sampleAnswer: str, expectedPointsJson: {}, reason: str }));
const progress = model('LessonStats', obj({ ...ref, totalAttempts: int, totalCompletedAttempts: int,
  averageScore: nullable(num), bestScore: nullable(num) }));
const attempt = nullable(obj({ id, status: str, score: nullable(num), startedAt: date, finishedAt: nullable(date) }));
const state = model('LessonState', obj({
  ...ref, canSubmit: bool, canReplay: bool, maxReplays: nil, transcriptVisible: bool, transcriptAvailable: bool,
  completedAttempts: int, currentAttempt: nullable(obj({ id, status: str })), notes: int, bookmarks: int, highlights: int,
  allowTranscriptInput: bool, speakingTimeSec: int,
}));
const mark = choice('HIGHLIGHT', 'NOTE', 'BOOKMARK');
const offset = { ...int, minimum: 0 };
const fields = { rangeStart: offset, rangeEnd: offset, sentenceId: nullable({ anyOf: [text(80), int] }), noteText: nullable(text(1000)) };
const annotation = model('PersonalAnnotation', obj({
  id, userId: str, passageId: id, audioId: id, type: mark, rangeStart: nullable(offset), rangeEnd: nullable(offset),
  sentenceId: nullable(str), noteText: str, quote: str, pinned: bool, archived: bool, createdAt: date,
}));
const range = 'Ghi chú của phiên hiện tại. Hai biên phải nằm trong nội dung, đầu nhỏ hơn cuối, tối đa 500 ký tự.';
const wordFields = { languageCode: { const: 'en' }, meaningNative: nullable(text(500)), note: nullable(text(1000)), wordId: nullable(text(180)) };
const savedWord = model('PassageWord', obj({ ...wordFields, id, userId: str, passageId: id, surfaceForm: str, createdAt: date,
  word: nullable(obj({ id: str, definition: nullable(str) })) }));

export function passageContracts(add: Register) {
  const listening = '/listening-audios/{publicId}/';
  const speaking = '/speaking-prompts/{publicId}/';
  const reading = '/reading-passages/{publicId}/';
  const access = 'Chỉ bài có thể xem. Thống kê và ghi chú theo tài khoản hiện tại.';
  for (const prefix of [listening, speaking]) {
    add('get', prefix + 'detail', 'Đọc nội dung và các đoạn theo thời gian', detail, { access });
    add('get', prefix + 'my-progress-summary', 'Tổng hợp kết quả của mình', progress, { access });
    add('get', prefix + 'my-best-attempt', 'Lấy lượt có điểm cao nhất', obj({ ...ref, attempt }), { access });
    add('get', prefix + 'my-latest-attempt', 'Lấy lượt cập nhật gần nhất', obj({ ...ref, attempt }), { access });
    add('get', prefix + 'has-unfinished-attempt', 'Tìm nháp đang làm', obj({ ...ref, attempt, hasUnfinishedAttempt: bool }), { access });
    add('get', prefix + 'can-review-check', 'Kiểm tra đã có lượt nộp hoặc hoàn thành', obj({ ...ref, canReview: bool }), { access });
    add('get', prefix + 'can-submit-check', 'Kiểm tra trạng thái công bố trước khi nộp', state, { access });
    const listen = prefix === listening;
    add('get', prefix + (listen ? 'recommended' : 'related'),
      listen ? 'Gợi ý bài nghe đã công bố, ưu tiên cùng khóa rồi cùng mức' : 'Gợi ý đề nói cùng trình độ',
      obj({ items: list(detail), basePrompt: detail }), { access, query: { limit: { ...id, maximum: 30, default: 5 } } });
  }
  add('get', listening + 'stats', 'Xem số lượt và điểm trung bình bài nghe', progress, { access });
  add('get', listening + 'access-check', 'Kiểm tra quyền xem bài nghe', obj({
    ...ref, canAccess: bool, isOwner: bool, isPublic: bool, status: str, reason: nil,
  }), { access });
  for (const [suffix, name] of Object.entries({
    preview: 'Xem trước bài nghe', 'player-data': 'Dữ liệu phát bài nghe', transcript: 'Đọc transcript',
    'transcript/timed': 'Đọc transcript theo mốc giây',
  })) add('get', listening + suffix, name, detail, { access });
  add('get', speaking + 'sample-answer', 'Tra câu trả lời mẫu nếu có', detail, { access });
  add('get', speaking + 'expected-points', 'Xem ý chính cần trình bày nếu có', detail, { access });
  add('get', speaking + 'practice-config', 'Đọc thời gian nói và cấu hình bài', state, { access });
  for (const [suffix, name] of Object.entries({
    'transcript-visibility': 'Kiểm tra transcript có hiển thị', 'replay-policy': 'Xem giới hạn nghe lại',
    'my-learning-state': 'Xem lượt đang học', 'my-annotations-summary': 'Đếm ghi chú, đánh dấu và đoạn tô sáng',
  })) add('get', listening + suffix, name, state, { access });
  for (const skill of ['reading', 'listening']) {
    const base = skill === 'reading' ? reading : listening;
    const row = '/' + skill + '-annotations/{publicId}';
    add('get', base + 'annotations/mine', 'Liệt kê ghi chú chưa lưu trữ, ghim trước', list(annotation), { access });
    add('post', base + 'annotations', 'Tạo đánh dấu cá nhân', annotation, {
      input: obj({ type: mark }, fields), access: range, statuses: [201, 404],
    });
    add('patch', row, 'Đổi vị trí hoặc nội dung ghi chú', annotation, { input: obj({}, fields), access: range });
    add('delete', row, 'Xóa ghi chú của mình', deleted, { access });
  }
  for (const [suffix, name] of Object.entries({
    annotations: 'Toàn bộ ghi chú đang dùng', 'bookmarks/mine': 'Các dấu trang', 'notes/mine': 'Các ghi chép',
    'highlights/mine': 'Các đoạn đã tô sáng',
  })) add('get', listening + suffix, name, list(annotation), { access });
  const note = '/listening-annotations/{publicId}';
  add('get', note, 'Mở ghi chú nghe của mình', annotation, { access });
  for (const [op, name] of Object.entries({ pin: 'Ghim', unpin: 'Bỏ ghim', archive: 'Lưu trữ' })) {
    add('post', note + '/' + op, name + ' ghi chú nghe của mình', annotation, { access });
  }
  const word = '/reading-saved-words/{publicId}';
  const surfaceForm = text(120, 1);
  add('get', reading + 'saved-words/mine', 'Danh sách từ của mình trong bài đọc', list(savedWord), { access });
  add('post', reading + 'saved-words', 'Lưu hoặc cập nhật từ trong bài và sổ từ', savedWord,
    { input: obj({ surfaceForm }, wordFields), access, statuses: [201, 404] });
  add('patch', word, 'Sửa từ đã lưu của mình', savedWord, {
    input: obj({}, { surfaceForm, ...wordFields }), statuses: [200, 404, 409],
  });
  add('delete', word, 'Bỏ từ của mình khỏi bài đọc, giữ mục trong sổ từ', deleted);
}
