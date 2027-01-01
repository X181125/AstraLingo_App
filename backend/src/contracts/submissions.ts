import { bool, date, deleted, id, int, list, model, nullable, num, obj, pagination, str, text, type Register } from './schema.js';

const prompt = model('SubmissionPrompt', obj({
  id, promptText: str, constraintsJson: {}, sampleAnswer: nullable(str), contentItemId: id,
  contentItem: obj({ id, title: str, description: str, isPublic: bool, status: str }),
}));
const feedback = model('SkillFeedback', obj({ score: int, strengths: list(str), improvements: list(str),
  criteria: list(obj({ name: str, score: int, comment: str })), segments: list(obj({ second: num, comment: str })) }));
const submission = model('SkillSubmission', obj({
  id, attemptId: str, userId: str, promptId: id, status: str, originalText: nullable(str), audioId: nullable(str),
  feedbackJson: nullable(feedback), feedbackText: nullable(str), score: nullable(num), createdAt: date,
  submittedAt: nullable(date), completedAt: nullable(date), prompt,
}));
const detail = model('SubmissionStatus', { allOf: [submission, obj({ submissionId: id, submissionStatus: str, aiStatus: str })] });
const report = model('SubmissionFeedback', obj({
  submissionId: id, submissionStatus: str, overallScore: nullable(num), scale: str, generatedAt: nullable(date),
}, { score: int, strengths: list(str), improvements: list(str), criteria: list(obj({ name: str, score: int, comment: str })),
  segments: list(obj({ second: num, comment: str })) }));
const page = model('SubmissionPage', obj({ items: list(submission), total: int, page: int, limit: int, totalPages: int }));
const own = 'Chỉ chủ bài. Dùng id số của bài nộp, khác với chuỗi attemptId của API luyện nhanh.';
const locked = { access: own, statuses: [200, 404, 409] };
const create = { access: 'Chỉ đề đã công bố và được phép xem.', optional: true, statuses: [201, 404, 409] };
const draft = obj({}, { originalText: text(15000) });
const voice = obj({}, { originalText: text(15000), audioId: text(128) });
const ai = { ...locked, ai: true, access: own + ' Phải nộp trước. Lượt đã chấm trả lại kết quả cũ.' };

export function submissionContracts(add: Register) {
  add('get', '/writing-prompts/{publicId}/related', 'Đề viết khác ở mức đang học', obj({ basePrompt: prompt, items: list(prompt) }),
    { query: { limit: { ...id, maximum: 50, default: 6 } } });
  for (const skill of ['speaking', 'writing']) {
    const writing = skill === 'writing';
    const input = writing ? draft : voice;
    const root = '/' + skill + '-prompts/{publicId}/';
    const path = '/' + skill + '-submissions/{publicId}';
    const query = pagination(20);
    add('get', root + 'submissions/mine', 'Lịch sử bài nộp của mình theo đề', page, { query });
    add('get', root + 'my-latest-submission', 'Bài vừa sửa gần nhất, trả null nếu chưa có', nullable(submission), { query });
    add('post', root + 'submissions', 'Tạo nháp mới cho đề', submission, { ...create, input });
    add('get', path, 'Xem bài làm và trạng thái xử lý', detail, { access: own });
    add('get', path + '/status', 'Đọc trạng thái hiện tại của bài nộp', detail, { access: own });
    add('patch', path, 'Cập nhật bài khi còn DRAFT', submission, { ...locked, input, optional: true });
    add('patch', path + '/submit', 'Nộp bản nháp, gọi lại trả bài đã nộp', submission, {
      ...locked, input, optional: true, access: own + (writing ? ' Cần originalText trong nháp hoặc body.' : ' Cần audioId của mình đã lưu hoặc gửi kèm.'),
    });
    add('delete', path, 'Chỉ xóa bài còn ở trạng thái DRAFT', deleted, locked);
    add('post', path + '/duplicate', 'Sao chép nội dung thành lượt nháp mới', submission, { access: own, statuses: [201, 404] });
    add('post', path + '/reopen-as-draft', 'Mở bản sao để sửa, giữ nguyên lượt gốc', submission, { access: own, statuses: [201, 404] });
    add('post', path + '/retry-ai', 'Yêu cầu chấm lại bài đã nộp nếu chưa hoàn tất', submission, ai);
    if (writing) {
      add('post', path + '/ai/evaluate', 'Chấm bài viết đã nộp', submission, ai);
      add('get', path + '/ai/status', 'Trạng thái AI theo trạng thái bài viết', detail, { access: own });
      add('get', path + '/ai/feedback', 'Phản hồi AI của bài đã hoàn thành', report, locked);
      add('get', path + '/ai/rubric', 'Các tiêu chí chấm của bài đã hoàn thành', report, locked);
    } else {
      add('get', path + '/result', 'Xem bài nói và kết quả hiện có', detail, { access: own });
      add('get', path + '/feedback', 'Phản hồi cho bài nói đã chấm', report, locked);
      add('get', path + '/score-breakdown', 'Phân tích điểm bài nói đã chấm', report, locked);
    }
  }
  const promptPath = '/speaking-prompts/{publicId}/attempts';
  const root = '/speaking-attempts/{publicId}';
  const attempt = model('SpeakingAttempt', { allOf: [submission, obj({
    attempt: submission, canResume: bool, overallScore: nullable(num), feedback: nullable(feedback),
  })] });
  add('post', promptPath, 'Tạo lượt nói ở trạng thái nháp', submission, { ...create, input: voice });
  add('get', promptPath + '/mine', 'Tối đa 100 lượt nói của mình theo đề', obj({ promptId: id, attempts: list(submission, 100) }));
  for (const [suffix, title] of Object.entries({
    '': 'Xem lượt nói', '/resume-check': 'Kiểm tra có thể tiếp tục nháp', '/result': 'Xem kết quả hiện có',
    '/review': 'Xem lại bài nói', '/feedback': 'Xem góp ý hiện có', '/score-breakdown': 'Đọc điểm và nhận xét theo tiêu chí',
  })) add('get', root + suffix, title, attempt, { access: own });
  add('patch', root + '/progress', 'Lưu tiến độ bản nháp nói', submission, { ...locked, input: voice, optional: true });
  for (const suffix of ['/finish', '/submit']) {
    add('post', root + suffix, 'Hoàn tất lượt nói có bản ghi của mình', submission, { ...locked, input: voice, optional: true });
  }
  const state = obj({ id, status: str, promptId: id }, { transcript: nullable(str) });
  add('post', root + '/abandon', 'Đánh dấu nháp ABANDONED', state, locked);
  add('post', root + '/resume', 'Đọc nháp để tiếp tục', state, locked);
  add('post', root + '/retry', 'Tạo nháp trống cùng đề nói', state, { access: own, statuses: [201, 404] });
  const sub = '/speaking-submissions/{publicId}/';
  add('get', sub + 'attempts', 'Lượt nói của mình cùng đề với bài nộp', obj({
    submissionId: id, attempts: list(obj({ id, status: str, overallScore: nullable(num), startedAt: date })),
  }), { access: own });
  add('patch', sub + 'final-attempt', 'Chọn lượt có bản ghi cùng đề cho bản nháp', obj({ submissionId: id, finalAttemptId: id }),
    { ...locked, input: { anyOf: [obj({ finalAttemptId: id }), obj({ attemptId: id })] } });
  add('get', sub + 'final-recording', 'Đọc thông tin bản ghi gắn với bài nộp', obj({
    submissionId: id, recording: nullable(obj({ id: str, mimeType: str, audioUrl: str })),
  }), { access: own });
  const spoken = list(obj({ text: str, startSec: num, endSec: num }));
  add('get', sub + 'transcript', 'Transcript của bài nói và các đoạn', obj({
    submissionId: id, transcript: nullable(str), segments: spoken,
  }), { access: own });
  add('patch', root + '/transcript', 'Sửa transcript khi lượt nói còn nháp', obj({ attemptId: id, transcript: str }),
    { ...locked, input: obj({ transcript: text(15000) }) });
  const timeline = model('SpeakingTimeline', obj({
    attemptId: id, transcript: nullable(str), segments: spoken, feedbackSegments: list(obj({ second: num, comment: str })),
  }));
  add('get', root + '/timeline', 'Xem các mốc transcript và phản hồi', timeline, { access: own });
  add('get', root + '/transcript', 'Đọc transcript và các mốc của lượt nói', timeline, { access: own });
}
