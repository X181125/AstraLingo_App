import { bool, id, int, list, model, nullable, num, obj, str, text, type Register } from './schema.js';

const term = text(1500, 1);
const dictionary = { ai: true, input: { anyOf: [obj({ word: term }), obj({ sentence: term }), obj({ text: term })] },
  access: 'Gửi một trong ba trường. Thứ tự ưu tiên là word, sentence, text.' };
const reply = { $ref: '#/components/schemas/TutorReply' };
const options = model('LearnerOptions', { type: 'object', additionalProperties: true,
  description: 'Tùy chọn JSON được chuyển nguyên dạng vào learnerOptions của tác vụ.' });
const generate = { ai: true, optional: true, input: options };
const writing = { ...generate, access: 'Chỉ chủ bài có văn bản đã lưu. Tùy chọn được gửi kèm nội dung bài cho AI.' };

export function tutorContracts(add: Register) {
  add('post', '/ai/explain', 'Tra nghĩa từ và ví dụ bằng AI',
    obj({ word: str, phonetic: nullable(str), translation: str, definition: str, example: str }), dictionary);
  add('post', '/ai/translate', 'Dịch sang tiếng Việt', obj({ original: str, translated: str, nativeLang: { const: 'vi' } }), dictionary);
  add('post', '/ai/explain-sentence', 'Giải thích câu bằng tiếng Việt', reply, dictionary);
  add('post', '/ai/generate-flashcards', 'Tạo và tùy chọn lưu thẻ từ văn bản hoặc chủ đề', obj({
    deckId: nullable(id), created: int, skipped: int, skippedReasons: list(obj({ word: str, reason: str })),
    items: list(obj({ word: str, translation: str, definition: str }), 12),
  }), {
    ai: true, statuses: [200, 404], access: 'text ưu tiên hơn topic. Chỉ lưu khi saveToDeck bật. Nếu gửi deckId, bộ thẻ phải thuộc tài khoản.',
    input: { ...obj({}, {
      text: term, topic: term, count: { ...id, maximum: 12, default: 8 }, saveToDeck: { ...bool, default: false }, deckId: id,
      deckTitle: text(100, 2), deckDescription: text(500), deckIsPublic: { ...bool, default: false }, dedupeInDeck: { ...bool, default: true },
    }), anyOf: [{ required: ['text'] }, { required: ['topic'] }] },
  });

  const submission = '/writing-submissions/{publicId}/ai/';
  for (const [action, name] of Object.entries({
    'grammar-check': 'Giải thích lỗi ngữ pháp', 'spell-check': 'Soát chính tả', 'coherence-check': 'Phân tích liên kết đoạn văn',
    improve: 'Đề xuất cách chỉnh bài', 'lexical-upgrade': 'Đề xuất từ sát nghĩa hơn', 'task-response-check': 'Đối chiếu yêu cầu đề',
    'sentence-rewrite': 'Gợi ý viết lại câu', 'paragraph-feedback': 'Góp ý cho đoạn văn', 'change-tone': 'Điều chỉnh giọng văn',
    expand: 'Mở rộng lập luận', shorten: 'Rút gọn nội dung', 'coach-chat': 'Trao đổi với trợ lý về bài viết',
  })) add('post', submission + action, name + ' trên bài đã lưu', reply, writing);
  add('post', submission + 'generate-practice', 'Sinh câu luyện tập từ bài viết, chỉ số đáp án bắt đầu từ 0', obj({
    questions: { ...list(obj({ prompt: text(400, 1), options: { ...list(text(200, 1), 5), minItems: 2 },
      answer: { ...int, minimum: 0 }, explanation: text(500) }), 5), minItems: 1 },
  }), writing);
  add('post', submission + 'create-flashcards', 'Sinh thẻ từ bài viết để xem trước',
    obj({ cards: { ...list(obj({ front: text(180, 1), back: text(500, 1) }), 12), minItems: 1 } }), writing);

  const root = '/listening-audios/{publicId}/';
  for (const [action, name] of Object.entries({
    'transcript/clean': 'Chỉnh dấu câu và xuống dòng', 'transcript/summarize': 'Tóm tắt transcript',
    'transcript/translate': 'Dịch transcript sang tiếng Việt', 'transcript/explain': 'Giải thích nội dung hội thoại',
    'transcript/simplify': 'Diễn đạt lại bằng tiếng Anh đơn giản', 'transcript/keywords-extract': 'Trích từ khóa',
    'transcript/vocabulary-extract': 'Giải nghĩa từ vựng trong bài nghe', 'transcript/chunk-explain': 'Giải thích một cụm trong ngữ cảnh',
    'pre-listening/generate': 'Tạo câu hỏi khởi động', 'post-listening/generate': 'Gợi ý bài tập sau khi nghe',
    'discussion-questions/generate': 'Tạo câu hỏi thảo luận', 'shadowing-script/generate': 'Chia lời thoại để luyện nhại',
    'pronunciation-focus/generate': 'Gợi ý trọng âm và nối âm',
  })) add('post', root + action, name, reply, { ...generate, access: 'Bài nghe phải thuộc người dùng hoặc đã công khai.' });

  const segments = { ...list(obj({ startSec: { ...num, minimum: 0 }, text: text(500, 1) }), 80), minItems: 1 };
  const transcript = model('TimedTranscript', obj({ id, audioId: id, transcript: text(10000), transcriptJson: obj({ segments }) }));
  const author = { ai: true, statuses: [200, 404, 409],
    access: 'Chỉ tác giả. Cần audio đã lưu. Ghi transcript mới và mốc thời gian tăng dần, tối đa 10.000 ký tự.' };
  for (const [action, name] of Object.entries({
    generate: 'Chép lời bài nghe', regenerate: 'Chép lại và thay transcript', 'timing-generate': 'Tạo lại transcript kèm mốc giây',
  })) add('post', root + 'transcript/' + action, name, transcript, author);
  add('post', root + 'transcript/segment', 'Gửi phân đoạn thủ công hoặc lấy mốc hiện tại',
    { anyOf: [transcript, obj({ audioId: id, segments })] }, {
      ...author, input: obj({}, { segments }), optional: true,
      access: 'Chỉ tác giả. Mốc gửi lên phải tăng dần. Nếu không gửi, trả mốc đã lưu hoặc dùng AI khi chưa có mốc.',
    });
}
