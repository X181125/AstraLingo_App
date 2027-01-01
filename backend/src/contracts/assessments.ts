import { bool, choice, date, deleted, id, int, list, model, nullable, num, obj, str, text, type Register } from './schema.js';

const owner = 'Chỉ tác giả học liệu.';
const learner = 'Chỉ chủ lượt làm. Sử dụng mã lượt, không dùng mã bài hoặc mã bộ câu hỏi.';
const title = text(120, 1);
const option = obj({ optionText: text(500, 1), isCorrect: bool }, { id });
const authored = model('AuthoredQuestion', obj({
  questionText: text(1000, 1), questionType: choice('MCQ', 'TF', 'FILL', 'SHORT', 'ORDERING'),
}, { id, options: { ...list(option, 8), minItems: 2 }, explanation: nullable(text(1000)), answerText: text(500, 1) }));
const questions = { ...list(authored, 40), minItems: 1 };
const safeKey = { ...int, minimum: 1, maximum: Number.MAX_SAFE_INTEGER };
const bankOption = model('BankOption', obj({ id: safeKey, optionText: str }, { isCorrect: bool }));
const bankOptionInput = obj({ optionText: text(1000, 1) }, { isCorrect: bool });
const limits = { prepTimeSec: nullable(safeKey), timeLimitSec: nullable(safeKey) };
const extras = { ...limits, questionType: text(60), explanation: nullable(text(1000)), sampleAnswer: nullable(text(3000)),
  expectedAnswerJson: {}, hintsJson: {}, orderNo: safeKey };
const questionText = text(1000, 1);
const bankFields = { ...extras, options: list(bankOptionInput, 8) };
const question = model('BankQuestion', obj({ id: safeKey, questionText, options: list(bankOption) }, { ...extras, answerText: str }));
const header = { id, title, isActive: bool, createdAt: date, questionCount: int, audioId: id };
const summary = model('AssessmentSummary', obj({ ...header, passageId: id }));
const detail = model('AssessmentDetail', obj({ ...header, passageId: id, questions: list(question) }, { assessmentId: id }));
const settings = { ...limits, title, instructions: nullable(text(3000)), scoringRubricJson: {}, isActive: bool };
const speaking = model('SpeakingAssessment', obj({ ...header, assessmentId: id, promptId: id, questions: list(question) }, settings));
const answer = obj({ questionId: id }, { selectedOptionId: id, optionId: id, answerText: text(500) });
const answers = { anyOf: [list(answer, 40), { type: 'object', additionalProperties: nullable({ anyOf: [str, int] }) }] };
export const answersInput = model('AssessmentAnswers', obj({}, { answers, answersJson: answers }));
export const run = model('AssessmentAttempt', obj({
  id, userId: str, passageId: id, audioId: id, assessmentId: id, startedAt: date, finishedAt: nullable(date),
  score: nullable(num), timeSpentSec: nullable(int), answersJson: list(answer), questions: list(question),
}));
const graded = { assessmentId: id, totalGradable: int, correctCount: int, score: int, questions: list(obj({
  questionId: id, questionType: str, selectedOptionId: nullable(id), correctOptionIds: list(id), isCorrect: bool, explanation: nullable(str),
})) };
export const result = model('AssessmentResult', obj({ attempt: run, result: nullable(obj(graded)) }));
export const progress = { anyOf: [run, result] };
const score = model('AssessmentScore', obj({ attemptId: id, ...graded }));
const finished = { statuses: [200, 404, 409], access: learner };

export function assessmentContracts(add: Register) {
  for (const skill of ['reading', 'listening']) {
    const reading = skill === 'reading';
    const root = '/' + (reading ? 'reading-passages' : 'listening-audios') + '/{publicId}/assessments';
    const item = '/' + skill + '-assessments/{publicId}';
    const access = owner + ' MCQ và TF có đúng một đáp án đúng. Dạng khác cần answerText hoặc một lựa chọn đúng.';
    add('get', root + '/active', 'Đọc bộ đang bật, trả null nếu chưa có', nullable(detail));
    add('post', root, 'Soạn bộ câu hỏi ' + (reading ? 'đọc' : 'nghe'), detail, {
      statuses: [201, 404], access, optional: !reading,
      input: reading ? obj({ questions }, { title, isActive: bool }) : obj({}, { questions, title, isActive: bool }),
    });
    for (const action of reading ? ['generate'] : ['generate', 'regenerate']) {
      add('post', root + '/' + action, 'Tạo bộ mới bằng AI từ ' + (reading ? 'bài đọc' : 'transcript'), detail,
        { input: obj({}, { isActive: bool }), optional: true, statuses: [201, 404], access: owner, ai: true });
    }
    add('get', item, 'Xem bộ câu hỏi, chỉ tác giả thấy đáp án', detail);
    add('patch', item, 'Sửa tiêu đề hoặc thay bộ câu hỏi', detail, { input: obj({}, { title, questions }), access });
    add('delete', item, 'Xóa bộ chưa có lịch sử làm bài', obj({ deleted: bool, assessmentId: id }),
      { statuses: [200, 404, 409], access: owner });
    for (const action of reading ? ['active'] : ['activate', 'deactivate']) {
      add('patch', item + '/' + action, action === 'deactivate' ? 'Tắt bộ câu hỏi' : 'Kích hoạt bộ và tắt bộ khác cùng bài',
        summary, { access: owner });
    }
  }
  const audio = '/listening-audios/{publicId}';
  add('get', audio + '/assessment-active', 'Bộ câu hỏi nghe đang bật theo ID bài', nullable(detail));
  add('get', audio + '/assessments/latest', 'Bộ câu hỏi nghe mới nhất', nullable(detail));
  const prompt = '/speaking-prompts/{publicId}';
  add('get', prompt + '/assessments', 'Liệt kê bộ câu hỏi nói', list(speaking));
  for (const suffix of ['/active-assessment', '/assessments/active', '/assessments/latest']) {
    add('get', prompt + suffix, suffix.endsWith('latest') ? 'Bộ câu hỏi nói mới nhất' : 'Bộ câu hỏi nói đang bật', nullable(speaking));
  }
  add('post', prompt + '/assessments', 'Tạo bộ câu hỏi nói', speaking, {
    input: obj({}, settings), access: owner, statuses: [201, 404],
  });
  const speech = '/speaking-assessments/{publicId}';
  add('get', speech, 'Mở bộ câu hỏi nói theo quyền xem bài', speaking);
  for (const [action, name] of Object.entries({ '': 'Sửa', '/activate': 'Bật', '/deactivate': 'Tắt' })) {
    add('patch', speech + action, name + ' bộ câu hỏi nói', speaking, { input: obj({}, settings), optional: true, access: owner });
  }
  add('delete', speech, 'Xóa bộ câu hỏi nói', deleted, { access: owner });
  for (const kind of ['listening', 'speaking']) {
    const base = '/' + kind + '-assessments/{publicId}';
    const single = '/' + kind + '-questions/{publicId}';
    const listen = kind === 'listening';
    add('get', base + '/review-data', 'Xem dữ liệu ôn tập', listen ? detail : speaking,
      { access: listen ? owner : 'Đáp án chỉ hiện cho tác giả.' });
    add('get', base + '/answer-key', 'Xem đáp án của bộ do mình soạn', listen ? detail : speaking, { access: owner });
    add('post', base + '/duplicate', 'Nhân bản bộ câu hỏi ở trạng thái tắt', listen ? summary : speaking,
      { access: owner, statuses: [201, 404] });
    add('get', base + '/questions', 'Đọc danh sách câu hỏi theo quyền', list(question));
    add('post', base + '/questions', 'Thêm câu hỏi, tối đa 40 câu trong bộ', question, {
      input: obj({ questionText }, bankFields), access: owner, statuses: [201, 404, 409],
    });
    add('patch', single, 'Sửa câu hỏi hoặc thay toàn bộ lựa chọn', question, {
      input: obj({}, { questionText, ...bankFields }), access: owner, statuses: [200, 404, 409],
    });
    add('delete', single, 'Xóa câu hỏi khỏi bộ', obj({ id: safeKey, deleted: bool }), { access: owner });
  }
  add('get', '/speaking-questions/{publicId}', 'Đọc một câu hỏi nói', question);
  add('patch', '/speaking-questions/{publicId}/reorder', 'Gửi orderNo từ 1 để đổi vị trí', question,
    { input: obj({}, { questionText, ...bankFields }), access: owner });
  const opt = '/listening-question-options/{publicId}';
  const q = '/listening-questions/{publicId}';
  add('post', q + '/options', 'Thêm lựa chọn, tối đa tám lựa chọn', bankOption, {
    input: bankOptionInput, statuses: [201, 404, 409], access: owner,
  });
  add('patch', opt, 'Sửa lựa chọn, khi đánh đúng sẽ bỏ cờ đúng của lựa chọn khác', bankOption,
    { input: obj({}, { optionText: text(1000, 1), isCorrect: bool }), access: owner });
  add('delete', opt, 'Xóa lựa chọn', deleted, { access: owner });
  add('post', q + '/regenerate-options', 'AI cập nhật câu hỏi và các lựa chọn', question, { ai: true, access: owner });
  add('post', '/listening-assessments/{publicId}/questions/regenerate', 'AI thay toàn bộ câu hỏi nghe', list(question),
    { ai: true, access: owner });

  const attempt = '/listening-attempts/{publicId}/';
  add('get', attempt + 'review', 'Mở lại đề và kết quả nếu đã chấm', result, { access: learner });
  add('get', attempt + 'result', 'Tra cứu lượt và điểm nghe', result, { access: learner });
  add('get', attempt + 'resume-check', 'Kiểm tra khả năng tiếp tục', obj({ attemptId: id, canResume: bool }), { access: learner });
  add('get', attempt + 'feedback', 'Xem phản hồi sau khi nộp', score, finished);
  add('get', attempt + 'score-breakdown', 'Xem điểm từng câu', score, finished);
  add('post', attempt + 'abandon', 'Dừng lượt chưa nộp', obj({ attemptId: id, status: { const: 'ABANDONED' } }), finished);
  add('post', attempt + 'resume', 'Tiếp tục lượt còn mở', run, finished);
  for (const action of ['retry', 'replay']) {
    add('post', attempt + action, 'Tạo lượt mới từ bản đề cũ', run, { statuses: [201, 404], access: learner });
  }
  add('patch', attempt + 'progress', 'Lưu tiến độ, trả kết quả nếu đã kết thúc', progress,
    { ...finished, input: answersInput, optional: true });
  for (const action of ['submit', 'finish']) {
    add('post', attempt + action, 'Nộp và chấm đáp án theo đề đã nhận', result,
      { ...finished, input: answersInput, optional: true });
  }
  const after = { ...finished, statuses: [200, 404, 409, 429] };
  add('post', attempt + 'score/generate', 'Đọc điểm đã lưu sau khi nộp', score, after);
  add('post', attempt + 'review/generate', 'Đọc đáp án đã chấm theo từng câu', score, after);
  add('post', attempt + 'feedback/generate', 'Nhờ AI phân tích câu trả lời sai', obj({ attemptId: id, text: str }),
    { ...after, ai: true });
  add('post', attempt + 'recommend-next', 'Gợi ý tối đa ba bài khác cùng mức',
    obj({ attemptId: id, recommendations: list(obj({ publicId: id, title: str, preview: str }), 3) }), after);
}
