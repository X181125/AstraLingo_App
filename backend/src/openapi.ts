import { models, model, date, nullable, text, bool, obj, pagination, type Method, type Register, type Schema } from './contracts/schema.js';
import { adminContracts } from './contracts/admin.js';
import { catalogContracts } from './contracts/catalog.js';
import { vocabularyContracts } from './contracts/vocabulary.js';
import { assessmentContracts, answersInput, run, result, progress } from './contracts/assessments.js';
import { passageContracts } from './contracts/passage.js';
import { submissionContracts } from './contracts/submissions.js';
import { mediaContracts } from './contracts/media.js';
import { tutorContracts } from './contracts/tutor.js';
import { cefrLevels } from './progress/learner-level.js';
import { placementBands } from './progress/placement-bank.js';

type Operation = {
  access?: string;
  contentType?: string;
  plain404?: boolean;
  summary: string;
  public?: boolean;
  body?: { schema: Schema; required?: boolean };
  response?: Schema;
  raw?: Record<string, unknown>;
  parameters?: Record<string, unknown>[];
  statuses?: number[];
  ai?: boolean;
};
const object = (properties: Record<string, Schema>, required = Object.keys(properties)): Schema => ({
  type: 'object',
  properties,
  required,
});
const string = { type: 'string' };
const integer = { type: 'integer' };
const positiveId = { type: 'integer', minimum: 1, maximum: 2147483647 };
const sampleObject = { type: 'object', additionalProperties: true };
const array = (items: Schema) => ({ type: 'array', items });
const choice = (...values: string[]) => ({ type: 'string', enum: values });
const reference = (name: string) => ({ $ref: '#/components/schemas/' + name });
const requestBody = (schema: Schema) => ({ schema });
const json = (schema: Schema) => ({ 'application/json': { schema } });
const page = { in: 'query', name: 'page', schema: { type: 'integer', minimum: 1, default: 1 } };
const query = { in: 'query', name: 'q', schema: { type: 'string', maxLength: 100 } };

const preparation = [
  'brainstorm',
  'outline',
  'analyze',
  'vocab-pack',
  'translate',
  'simplify',
  'thesis',
  'topic-sentences',
  'examples',
  'phrase-bank',
  'checklist',
];
const revision = [
  'grammar-check',
  'spell-check',
  'coherence-check',
  'improve',
  'lexical-upgrade',
  'task-response-check',
  'sentence-rewrite',
  'paragraph-feedback',
  'change-tone',
  'expand',
  'shorten',
  'coach-chat',
];
const paths: Record<string, Record<string, unknown>> = {};
function document(method: Method, path: string, operation: Operation) {
  const parameters = [...path.matchAll(/\{([^}]+)\}/g)].map(([, name]) => ({
    in: 'path',
    name,
    required: true,
    schema:
      name === 'publicId'
        ? /^(?:\/listening-questions|\/speaking-questions|\/listening-question-options)\//.test(path)
          ? { ...positiveId, maximum: Number.MAX_SAFE_INTEGER }
          : positiveId
        : name === 'draftTask'
          ? choice(...revision)
          : name === 'preparationTask'
            ? choice(...preparation)
            : name === 'analysis'
              ? choice(
                  'band-estimate',
                  'error-map',
                  'improved-version',
                  'paragraph-breakdown',
                  'vocab-analysis',
                  'grammar-analysis',
                  'cohesion-analysis',
                  'task-achievement',
                )
              : string,
  }));
  const response = object({ success: { const: true }, data: operation.response ?? sampleObject });
  const statuses = new Set([
    ...(operation.statuses ?? [200]),
    400,
    ...(operation.public ? [] : [401]),
    ...(operation.ai ? [429, 502, 503] : []),
  ]);
  paths[path] ??= {};
  if (paths[path][method]) throw new Error(`Duplicate operation: ${method} ${path}`);
  paths[path][method] = {
    summary: operation.summary,
    ...(operation.access && { description: operation.access }),
    ...(operation.public && { security: [] }),
    parameters: [...parameters, ...(operation.parameters ?? [])],
    ...(operation.body && {
      requestBody: { required: operation.body.required !== false, content: { [operation.contentType ?? 'application/json']: { schema: operation.body.schema } } },
    }),
    responses: Object.fromEntries(
      [...statuses].map((status) => [
        String(status),
        status < 400
          ? { description: status === 201 ? 'Đã tạo' : 'Thành công', content: operation.raw ?? json(response) }
          : status === 404 && operation.plain404
            ? { description: 'Không có bản ghi', content: { 'text/plain': { schema: string } } }
            : { $ref: '#/components/responses/Error' },
      ]),
    ),
  };
}

const email = { type: 'string', format: 'email' };
const profile = model('Account', obj({
  id: string, name: string, email, role: choice('LEARNER', 'ADMIN'), level: string,
  nativeLang: string, targetLang: string, createdAt: date, preferences: {}, onboardedAt: nullable(date),
}, { fullName: string }));
const credentials = object(
  {
    email,
    password: { type: 'string', format: 'password' },
    supportsRefresh: { type: 'boolean', default: false },
  },
  ['email', 'password'],
);
document('get', '/health', {
  summary: 'Kiểm tra kết nối cơ sở dữ liệu',
  public: true,
  response: object({ status: string, app: string, database: string }),
});
document('post', '/auth/login', {
  summary: 'Đăng nhập',
  public: true,
  statuses: [200, 401, 429],
  body: requestBody(credentials),
  response: reference('Session'),
});
document('post', '/auth/register', {
  summary: 'Đăng ký',
  public: true,
  statuses: [201, 409, 429],
  body: requestBody({
    ...obj({ email, password: { ...string, minLength: 8 } }, {
      name: text(60, 2), fullName: text(60, 2), supportsRefresh: bool,
    }),
    anyOf: [{ required: ['name'] }, { required: ['fullName'] }],
  }),
  access: 'Tên lấy từ name hoặc fullName. Mật khẩu tối đa 72 byte UTF-8.',
  response: reference('Session'),
});
document('post', '/auth/forgot-password', {
  summary: 'Yêu cầu mã đặt lại mật khẩu',
  public: true,
  statuses: [200, 429],
  response: obj({ message: string }),
  body: requestBody(object({ email: { ...string, format: 'email' } })),
});
document('post', '/auth/reset-password', {
  summary: 'Đặt lại mật khẩu bằng mã xác nhận',
  public: true,
  statuses: [200, 429],
  response: obj({ message: string }),
  body: requestBody(
    object({
      email: { ...string, format: 'email' },
      code: { ...string, pattern: '^[0-9]{6}$' },
      password: { ...string, minLength: 8 },
    }),
  ),
});
document('post', '/auth/refresh', {
  summary: 'Làm mới phiên và thay refresh token',
  public: true,
  statuses: [200, 401, 429],
  body: requestBody(object({ refreshToken: string })),
  response: reference('Session'),
});
document('get', '/categories', { summary: 'Danh mục khóa học', public: true, response: array(sampleObject) });
document('get', '/courses', {
  summary: 'Tìm khóa học tiếng Anh',
  public: true,
  parameters: [
    page,
    query,
    { in: 'query', name: 'category', schema: string },
    { in: 'query', name: 'level', schema: choice('A1', 'A2', 'B1', 'B2') },
  ],
  response: object({
    items: array(sampleObject),
    total: integer,
    page: integer,
    hasMore: { type: 'boolean' },
  }),
});
document('get', '/courses/{id}', { summary: 'Chi tiết khóa học', public: true, statuses: [200, 404] });
document('post', '/courses/{id}/enroll', { summary: 'Ghi danh khóa học', statuses: [200, 404] });
document('get', '/account/progress', { summary: 'Xem tiến độ và chuỗi ngày học' });
document('get', '/study/lessons', {
  summary: 'Danh sách bài luyện',
  parameters: [
    page,
    query,
    { in: 'query', name: 'skill', schema: choice('READING', 'LISTENING', 'SPEAKING', 'WRITING') },
  ],
  response: reference('Page'),
});
document('get', '/study/lessons/{id}', {
  summary: 'Chi tiết bài luyện theo mã số hoặc slug',
  statuses: [200, 404],
});
document('get', '/listening-audios/{publicId}/related', {
  summary: 'Gợi ý bài nghe đã xuất bản theo khóa học và trình độ',
  statuses: [200, 404],
  parameters: [{ in: 'query', name: 'limit', schema: { ...positiveId, maximum: 30, default: 5 } }],
  response: object({
    items: array(
      object({
        id: positiveId,
        reason: choice('SAME_COURSE', 'SAME_LEVEL', 'MORE_LISTENING'),
        contentItem: object({ title: string, description: string }),
      }),
    ),
    basePrompt: sampleObject,
  }),
});
document('post', '/listening-attempts/{publicId}/weakness-analysis', {
  summary: 'Phân tích lỗi sau khi nộp bài nghe',
  ai: true,
  statuses: [200, 404, 409],
  response: object({ attemptId: positiveId, text: string }),
});
document('get', '/learn/ai/capabilities', {
  summary: 'Trạng thái cấu hình dịch vụ AI',
  response: object({
    available: { type: 'boolean' },
    provider: { type: ['string', 'null'], enum: ['openai', 'gemini', null] },
    gemini: { type: 'boolean', deprecated: true, description: 'Cờ tương thích với các phiên bản ứng dụng cũ.' },
  }),
});
document('post', '/writing-prompts/{publicId}/ai/{preparationTask}', {
  summary: 'Hỗ trợ chuẩn bị bài viết',
  ai: true,
  statuses: [200, 404],
  body: { schema: sampleObject, required: false },
  response: reference('TutorReply'),
});
document('post', '/writing-prompts/{publicId}/ai/draft/{draftTask}', {
  summary: 'Góp ý bản nháp đang soạn. Đổi giọng văn và hỏi trợ lý cần trường context.',
  ai: true,
  statuses: [200, 404, 413],
  body: requestBody(
    object({ text: { ...string, minLength: 1, maxLength: 15000 }, context: { ...string, maxLength: 1500 } }, [
      'text',
    ]),
  ),
  response: reference('TutorReply'),
});
document('get', '/writing-submissions/{publicId}/ai/{analysis}', {
  summary: 'Xem phân tích bài viết đã chấm',
  ai: true,
  statuses: [200, 404, 409],
});
document('post', '/study/attempts/{id}/feedback', {
  summary: 'Chấm bài nói hoặc bài viết đã nộp',
  ai: true,
  statuses: [200, 409],
});
const placementBand = choice(...placementBands);
const productivePlacement = object({
  status: choice('missing', 'pending', 'reviewed'),
  level: { oneOf: [placementBand, { type: 'null' }] },
  attemptId: { type: ['string', 'null'] },
});
const placementResult = object({
  level: placementBand, reading: placementBand, listening: placementBand,
  readingBelowA1: { type: 'boolean' }, listeningBelowA1: { type: 'boolean' },
  writing: productivePlacement, speaking: productivePlacement,
});
document('get', '/placement', {
  summary: 'Lấy đề đầu vào và kết quả hiện có của học viên',
  response: object({
    version: string, writingPrompt: string, speakingPrompt: string,
    questions: array(object({
      id: string, skill: choice('READING', 'LISTENING'), level: placementBand, text: string,
      passage: string, audioUrl: string, options: array(string),
    }, ['id', 'skill', 'level', 'text', 'options'])),
    result: { oneOf: [placementResult, { type: 'null' }] },
  }),
});
document('post', '/placement/submit', {
  summary: 'Nộp bài đầu vào và nhận cấp khởi đầu. Có thể bổ sung bản ghi sau.',
  statuses: [200, 409],
  body: requestBody(object({
    version: string, answers: { type: 'object', additionalProperties: { ...integer, minimum: 0 } },
    writingText: { ...string, minLength: 10, maxLength: 5000 }, audioId: string,
  }, ['version', 'answers', 'writingText'])),
  response: placementResult,
});
document('post', '/placement/speaking', {
  summary: 'Bổ sung bản ghi Speaking đã tải lên bằng tài khoản này',
  statuses: [200, 409], body: requestBody(object({ audioId: string })), response: placementResult,
});
document('get', '/learn/dictionary', {
  summary: 'Tra từ tiếng Anh. Khi có page, trả về danh sách phân trang.',
  parameters: [query, page],
  response: {
    oneOf: [
      array(reference('Word')),
      object({ items: array(reference('Word')), total: integer, hasMore: { type: 'boolean' } }),
    ],
  },
});
document('get', '/learn/decks', {
  summary: 'Danh sách bộ thẻ',
  parameters: [page, query, { in: 'query', name: 'view', schema: choice('mine', 'explore') }],
  response: reference('Page'),
});
document('post', '/learn/cards/{id}/review', {
  summary: 'Lưu kết quả ôn thẻ',
  statuses: [200, 404, 409],
  body: requestBody(object({ answer: choice('again', 'hard', 'good', 'easy') })),
});
const examSummary = model('ExamSummary', obj({
  id: string, title: string, tags: array(string), durationMin: integer, questions: integer,
}, { paper: sampleObject }));
const examAttempt = model('ExamAttempt', obj({
  id: string, examId: string, title: string, savedSet: bool, audio: nullable(string), passage: string,
  answers: array(integer), revision: integer, expiresAt: date, serverTime: date,
  correct: nullable(integer), submittedAt: nullable(date),
  questions: array(obj({ prompt: string, options: array(string) }, {
    recording: obj({ audio: string, sourceUrl: string, license: obj({ name: string, url: string }) }),
    context: string, correct: integer, explanation: string,
  })),
}, { paper: sampleObject }));
document('get', '/exams', {
  summary: 'Danh sách đề thi và quiz',
  public: true,
  response: array(examSummary),
});
document('post', '/exams/{id}/start', { summary: 'Bắt đầu hoặc mở lại lượt thi', response: examAttempt, statuses: [200, 404, 503] });
document('put', '/exams/attempts/{id}/answers', {
  summary: 'Lưu đáp án. Nếu revision đã cũ, trả lại lượt hiện tại',
  statuses: [200, 404],
  access: 'Chỉ số câu hỏi và lựa chọn bắt đầu từ 0. Lấy revision từ lượt gần nhất.',
  response: examAttempt,
  body: requestBody(object({ question: integer, choice: integer, revision: integer })),
});
document('post', '/exams/attempts/{id}/submit', {
  summary: 'Nộp đề và nhận điểm', response: examAttempt,
  statuses: [200, 404],
});

const journeyLevel = choice(...cefrLevels);
const journeyLesson = object({
  id: string, title: string, skill: choice('reading', 'listening', 'speaking', 'writing'),
  minutes: integer, status: choice('locked', 'available', 'completed', 'in_review'),
});
const journey = object({
  level: journeyLevel, nextLevel: { oneOf: [journeyLevel, { type: 'null' }] }, canAdvance: { type: 'boolean' },
  masteryScore: integer, nextLesson: { oneOf: [journeyLesson, { type: 'null' }] },
  milestones: array(object({ id: string, title: string, description: string,
    status: choice('locked', 'current', 'completed'), lessons: array(journeyLesson) })),
});
document('get', '/journey', { summary: 'Lộ trình và tiến độ theo trình độ hiện tại', response: journey });
document('post', '/journey/advance', { summary: 'Mở trình độ kế tiếp sau khi đạt tất cả các chặng', statuses: [200, 409],
  body: requestBody(object({ level: journeyLevel })), response: journey });
document('get', '/me/courses', { summary: 'Tìm khóa học ở trình độ hiện tại', parameters: [query, page] });
document('get', '/me/categories', { summary: 'Danh mục có khóa học ở trình độ hiện tại' });

document('get', '/auth/me', { summary: 'Hồ sơ của phiên đăng nhập hiện tại', response: profile });
document('post', '/auth/logout', { summary: 'Thu hồi phiên làm mới', public: true,
  body: requestBody(object({ refreshToken: string })), response: object({ signedOut: { const: true } }) });
document('get', '/auth/social/providers', { summary: 'Các nhà cung cấp OAuth đang bật', public: true, response: array(string) });
document('get', '/me/enrollments', { summary: 'Các khóa tiếng Anh đã ghi danh', response: array(sampleObject) });
document('get', '/study/lessons/{id}/attempts', {
  summary: 'Lịch sử bài luyện và điểm đã công bố của người dùng hiện tại', response: array(sampleObject), statuses: [200, 404],
});
document('post', '/study/lessons/{id}/assessment', {
  summary: 'Nộp bài luyện nhanh theo thứ tự câu hỏi', statuses: [201, 404],
  body: requestBody(object({ answers: array({ ...integer, minimum: -1, maximum: 4 }) })),
});
document('post', '/study/lessons/{id}/submission', {
  summary: 'Lưu nháp hoặc nộp Writing (text) hay Speaking (audioId). Gửi attemptId khi cập nhật nháp.',
  statuses: [200, 201, 404, 409, 413],
  access: 'Khi nộp cần text cho Writing hoặc audioId thuộc người nộp cho Speaking. Chỉ sửa được nháp của mình.',
  response: model('StudySubmission', obj({
    id: string, publicId: positiveId, lessonId: string, userId: string, state: choice('DRAFT', 'SUBMITTED'),
    mode: choice('SPEAKING', 'WRITING'), response: obj({ text: string }, { audioId: string, assignment: string }),
    score: nullable(integer), submittedAt: nullable(date), completedAt: nullable(date), createdAt: date, updatedAt: date,
  })),
  body: requestBody(object({ text: { ...string, maxLength: 15000 }, audioId: string,
    attemptId: string, submit: { type: 'boolean' } }, ['submit'])),
});
document('post', '/study/audio', {
  summary: 'Tải bản ghi riêng trước khi nộp bài', statuses: [201, 413, 429, 502],
  body: requestBody(object({ mimeType: choice('audio/mp4', 'audio/m4a', 'audio/x-m4a', 'audio/mpeg', 'audio/wav', 'audio/webm', 'audio/ogg'),
    data: { ...string, contentEncoding: 'base64' } })),
  response: object({ id: string, mimeType: string, provider: choice('database', 'supabase') }),
});
document('get', '/study/audio/{id}', {
  summary: 'Nghe audio được cấp quyền', statuses: [200, 404, 502, 503],
  response: { oneOf: [object({ mimeType: string, data: string }), object({ mimeType: string, url: string })] },
});
for (const skill of ['reading', 'listening']) {
  const root = skill === 'reading' ? '/reading-passages/{publicId}' : '/listening-audios/{publicId}';
  document('get', root + '/assessments', { summary: 'Danh sách bộ câu hỏi ' + skill, response: array(reference('AssessmentSummary')), statuses: [200, 404] });
  document('get', root + '/attempts/mine', { summary: 'Lịch sử lượt làm ' + skill, response: array(run),
    parameters: [{ in: 'query', name: 'limit', schema: pagination(30).limit }], statuses: [200, 404] });
  document('post', root + '/attempts', { summary: 'Tạo lượt với bản chụp bộ câu hỏi ' + skill, response: run,
    statuses: [201, 404, 409], body: { required: false, schema: object({ assessmentId: positiveId }, []) } });
  const attempt = '/' + skill + '-attempts/{publicId}';
  document('get', attempt, { summary: 'Đọc lượt làm ' + skill + ' của người đăng nhập', response: result, statuses: [200, 404] });
  for (const action of ['answers', 'submit']) {
    document('patch', attempt + '/' + action, {
      summary: (action === 'answers' ? 'Lưu lựa chọn ' : 'Nộp và chấm theo bản chụp ') + skill,
      statuses: [200, 404, 409], body: { required: false, schema: answersInput },
      response: action === 'answers' ? progress : result,
    });
  }
}
document('get', '/exams/history', { summary: 'Lịch sử đề thi và Mini Quiz',
  response: array(obj({ id: string, examId: string, title: string, correct: nullable(integer), total: integer, startedAt: date })) });
document('get', '/exams/{id}', { summary: 'Thông tin đề trước khi làm', response: examSummary, public: true, statuses: [200, 404] });
document('get', '/exams/attempts/{id}', { summary: 'Tiếp tục lượt thi và chấm khi quá hạn', response: examAttempt, statuses: [200, 404] });
document('get', '/learn/decks/{id}', { summary: 'Thẻ và lịch ôn của tài khoản hiện tại', statuses: [200, 404] });
document('post', '/learn/decks/{id}/clone', { summary: 'Sao chép thẻ sang bộ riêng, không sao chép lịch ôn', statuses: [201, 404] });
document('get', '/words', {
  summary: 'Tra từ tiếng Anh trong WordNet', parameters: [
    { in: 'query', name: 'page', schema: { ...pagination(20).page, maximum: 200000 } },
    { in: 'query', name: 'limit', schema: pagination(20).limit },
    { in: 'query', name: 'search', schema: text(120) },
    { in: 'query', name: 'languageCode', schema: { ...string, default: 'en' } },
    { in: 'query', name: 'level', schema: integer },
  ],
  access: 'Chọn en và bỏ qua level để nhận danh sách từ.',
  raw: json(object({ data: array(reference('DictionaryEntry')), metadata: object({ page: integer, limit: integer, total: integer, totalPages: integer }) })),
});
document('post', '/ai/visual-vocabulary', { summary: 'Nhận dạng từ vựng trong ảnh JPEG', ai: true,
  body: requestBody(object({ image: string })), response: object({ items: array(sampleObject) }) });

const add: Register = (method, path, summary, response, opts = {}) => {
  document(method, path, {
    summary, response, public: opts.public, access: opts.access, ai: opts.ai,
    statuses: opts.statuses ?? (path.includes('{publicId}') ? [200, 404] : [200]),
    parameters: Object.entries(opts.query ?? {}).map(([name, schema]) => ({ in: 'query', name, schema })),
    body: opts.input && { schema: opts.input, required: !opts.optional },
    contentType: opts.contentType, raw: opts.raw, plain404: opts.plain404,
  });
};
adminContracts(add);
catalogContracts(add);
vocabularyContracts(add);
assessmentContracts(add);
passageContracts(add);
submissionContracts(add);
mediaContracts(add);
tutorContracts(add);

export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'AstraLingo API',
    version: '1.0.0',
    description:
      'Hợp đồng API học viên, giáo viên và các tài nguyên di động. Danh sách đầy đủ đường dẫn tương thích di động nằm trong backend/test/mobile-routes.json.',
  },
  servers: [{ url: '/api' }],
  security: [{ bearerAuth: [] }],
  paths,
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      ...models,
      Session: obj({
        user: profile, token: string, refreshToken: string, expiresAt: integer,
      }, { id: string }),
      Page: object({ items: array(sampleObject), hasMore: { type: 'boolean' } }),
      TutorReply: object({ text: string }),
      Word: object({ word: string, meaning: string, example: { type: ['string', 'null'] } }, [
        'word',
        'meaning',
      ]),
    },
    responses: {
      Error: {
        description: 'Yêu cầu thất bại',
        content: json(object({ error: object({ status: integer, message: string }) })),
      },
    },
  },
};
