import { placementBands } from '../progress/placement-bank.js';
import { binary, bool, choice, date, id, int, list, model, nullable, num, obj, str, text, type Register } from './schema.js';

const page = { ...int, minimum: 1, maximum: 10000, default: 1 };
const skill = choice('WRITING', 'SPEAKING');
const learner = { id: str, name: str, email: str, level: str, createdAt: date };
const score = { ...int, minimum: 0, maximum: 100 };
const placementBand = choice(...placementBands);
const attempt = { id: str, publicId: id, lesson: obj({ id: str, title: str }), submittedAt: date };
const mark = nullable(obj({ score, revision: int, publishedAt: nullable(date) }));
const criteria = list(obj({ name: text(120, 1), score, comment: text(500) }), 8);
const review = { score, comment: text(4000, 1), criteria, suggestedText: nullable(str) };
const teacherReview = model('TeacherReview', obj({
  ...review, placementBand: nullable(placementBand), revision: int, updatedAt: date, publishedAt: nullable(date),
}));
const transcript = model('Transcript', obj({ text: str,
  segments: list(obj({ startSec: { ...num, minimum: 0 }, text: str }, { endSec: num })),
}));
const feedback = { $ref: '#/components/schemas/SkillFeedback' };
const submission = {
  id: str, userId: str, submittedAt: date, studentName: str, isPlacement: bool, aiFeedback: nullable(feedback),
  review: nullable(teacherReview), available: bool, gemini: bool, provider: nullable(str),
};
const restricted = { statuses: [200, 403, 404] };
const analyze = { ...restricted, ai: true, access: 'Phân tích nội bộ. Trả lại bản đã có nếu đã xử lý.' };

export function adminContracts(add: Register) {
  add('get', '/admin/learners', 'Giáo viên lọc học viên', obj({
    items: list(obj({ ...learner, writingCount: int, speakingCount: int })), total: int, hasMore: bool,
  }), { statuses: [200, 403], query: { q: text(120), page, skill } });
  add('get', '/admin/learners/{id}', 'Hồ sơ và các lượt đã nộp của học viên', obj({
    user: obj(learner), hasMore: bool, counts: obj({ WRITING: int, SPEAKING: int }),
    enrollments: list(obj({ createdAt: date, id: str, title: str, level: str, skills: list(skill) })),
    items: list(obj({ id: str, submittedAt: date, lesson: obj({ title: str }), score: nullable(num) },
      { writingReview: mark, speakingReview: mark, aiScore: num })),
  }), { ...restricted, query: { page, skill: { ...skill, default: 'WRITING' } } });

  for (const mode of ['writing', 'speaking']) {
    const title = mode === 'writing' ? 'Writing' : 'Speaking';
    const queue = '/admin/' + mode;
    const item = queue + '/{id}';
    add('get', queue, 'Hàng chấm ' + title, obj({
      items: list(obj({ ...attempt, userId: str, studentName: str, reviewState: choice('PENDING', 'DRAFT', 'PUBLISHED') })),
      hasMore: bool,
    }), { statuses: [200, 403], query: { page, status: { ...choice('pending', 'published'), default: 'pending' } } });
    add('get', item, 'Bài ' + title + ' và đánh giá nội bộ', mode === 'writing'
      ? obj({ ...submission, ...attempt, text: str }, { assignment: str })
      : obj({ ...submission, lessonTitle: str, hasAudio: bool, transcript, notes: list({}) },
        { assignment: nullable(str) }), restricted);
    add('post', item + '/ai-feedback', 'Lấy nhận xét AI cho bài ' + title, obj({ aiFeedback: feedback }), analyze);
    add('put', item + '/review', 'Lưu nháp hoặc công bố phiếu ' + title, teacherReview, {
      statuses: [200, 403, 404, 409],
      access: 'Dùng revision 0 khi tạo. Chỉ bài đầu vào mới cho phép placementBand và bắt buộc chọn khi công bố.',
      input: obj({ score, comment: text(4000, 1), revision: { ...int, minimum: 0, maximum: 1_000_000_000 } },
        { criteria, suggestedText: text(15000), placementBand, publish: { ...bool, default: false } }),
    });
    const results = '/' + mode + '/results';
    add('get', results, 'Kết quả ' + title + ' của mình đã công bố', obj({
      items: list(obj({ attempt: obj(attempt), score, publishedAt: date })), hasMore: bool,
    }), { query: { page } });
    const published = { attempt: obj(attempt), review: obj({ ...review, publishedAt: date }) };
    add('get', results + '/{id}', 'Xem phiếu ' + title + ' theo mã lượt đã nộp', mode === 'writing'
      ? obj({ ...published, text: str }) : obj(published, { audioId: str }), { statuses: [200, 404] });
  }

  add('post', '/admin/speaking/{id}/transcript', 'Chuyển bài nói thành văn bản theo mốc thời gian',
    obj({ transcript }), analyze);
  add('get', '/admin/speaking/{id}/audio', 'Giáo viên nghe bản ghi đã nộp', binary, {
    statuses: [200, 403, 404, 502, 503], raw: { 'audio/*': { schema: binary } },
  });
}
