import { bool, choice, date, deleted, id, int, json, language, list, model, nil, nullable,
  obj, pagination, str, text, type Register } from './schema.js';

const note = nullable(text(500));
const https = nullable({ ...str, pattern: '^https://' });
const title = text(100, 2);
const deckFields = { description: note, sourceLang: language, targetLang: language, isPublic: bool };
const deck = model('VocabularyDeck', obj({ ...deckFields, id, userId: str, title, createdAt: date }));
const word = text(180, 1);
const cardFields = { translation: text(500, 1), definition: note, phonetic: note, pos: note,
  exampleSentence: note, imageUrl: https, audioUrl: https };
const draft = model('NewCard', { ...obj({ word }, cardFields),
  anyOf: [{ required: ['translation'] }, { required: ['definition'], properties: { definition: text(500, 1) } }] });
const card = model('VocabularyCard', obj({ ...cardFields, word, id, deckId: id, translation: str, definition: str }));
const progress = model('CardProgress', obj({ id, cardId: id, userId: str, boxNumber: int, nextReview: date, lastPracticed: nullable(date) }));
const stats = model('CardStats', obj({
  totalCards: int, learned: int, newCards: int, toReview: int, dueToday: int, remembered: int, asOf: date, todayVn: str,
}, { deck }));
const own = 'Chỉ chủ bộ thẻ. Sao chép bộ công khai trước khi sửa hoặc ôn.';
const deckRoot = '/flashcard-decks';
const deckPath = deckRoot + '/{publicId}';
const cards = '/flashcards';
const cardPath = cards + '/{publicId}';
const deckCards = cards + '/deck/{publicId}';

export function vocabularyContracts(add: Register) {
  const entry = model('DictionaryEntry', obj({ id: str, word: str, definition: str, exampleSentence: nullable(str),
    ipa: nil, imageUrl: nil, audioUrl: nil, level: nil, languageCode: { const: 'en' } }));
  add('get', '/words/{id}', 'Tra chính xác từ tiếng Anh, bỏ qua hoa thường', entry, {
    raw: json(entry), statuses: [200, 404], access: 'id là từ cần tra. Trả trực tiếp đối tượng từ vựng.',
  });
  const counted = { success: { const: true }, count: int };
  const publicInfo = { flashcardsCount: int, author: obj({ id: str, fullName: str, avatarUrl: nullable(str) }) };
  const results = list({ allOf: [deck, obj(publicInfo)] });
  add('get', deckRoot, 'Liệt kê bộ thẻ của mình', list(deck), { raw: json(obj({ ...counted, data: list(deck) })) });
  add('get', deckRoot + '/explore', 'Tìm bộ thẻ công khai theo tiêu đề', results, {
    query: { ...pagination(24), q: text(100) }, raw: json(obj({ ...counted, page: int, limit: int, data: results })),
  });
  add('get', deckRoot + '/explore/{publicId}', 'Xem bộ công khai và toàn bộ thẻ', {
    allOf: [deck, obj({ flashcardsCount: int, flashcards: list(card) })],
  }, { public: true });
  add('get', deckPath, 'Đọc thông tin bộ thẻ', deck, { access: own });
  add('post', deckRoot, 'Tạo bộ thẻ có ít nhất một ngôn ngữ tiếng Anh', deck,
    { statuses: [201], input: obj({ title }, deckFields) });
  add('put', deckPath, 'Sửa bộ thẻ, giữ ít nhất một ngôn ngữ tiếng Anh', deck,
    { input: obj({}, { ...deckFields, title }), access: own });
  add('put', deckPath + '/public', 'Đặt chế độ công khai của bộ thẻ', deck,
    { input: obj({ isPublic: bool }), access: own });
  add('delete', deckPath, 'Xóa bộ thẻ của mình', deleted, { access: own });
  add('post', deckPath + '/clone', 'Chép thẻ công khai, tạo lịch ôn riêng', obj({ newDeck: deck, clonedCardCount: int }), {
    input: obj({}, { title: text(100, 1), description: note, makePrivate: { ...bool, default: true } }),
    optional: true, statuses: [201, 404],
  });
  for (const path of [cards, deckCards]) {
    const scope = path === cards ? 'của tài khoản' : 'trong bộ đã chọn';
    add('get', path, 'Liệt kê thẻ ' + scope, list(card), {
      access: own, raw: json(obj({ ...counted, data: list(card) }, { sourceLang: language })),
    });
    add('get', path + '/stats', 'Thống kê tiến độ ' + scope, stats, { access: own });
  }
  const access = own + ' Mỗi thẻ cần translation hoặc definition. Tối đa 300 thẻ mỗi bộ.';
  add('post', cards, 'Thêm một thẻ', card, { input: { allOf: [obj({ deckId: id }), draft] }, statuses: [201, 404], access });
  add('post', cards + '/bulk', 'Thêm một lần từ 1 đến 40 thẻ', obj({ created: int, items: list(card) }),
    { input: obj({ deckId: id, items: { ...list(draft, 40), minItems: 1 } }), statuses: [201, 404], access });
  add('put', cardPath, 'Cập nhật nội dung thẻ', card, { input: obj({}, { ...cardFields, word }), access: own });
  add('delete', cardPath, 'Xóa thẻ khỏi bộ', deleted, { access: own });
  add('get', '/flashcard-progress/deck/{publicId}', 'Lấy thẻ mới và thẻ đến hạn', list(obj({
    id, deckId: id, front: str, back: str, imageUrl: nullable(str), example: nullable(str),
    deck: obj({ sourceLang: language, targetLang: language }), progress: list(progress),
  })), { access: own });
  add('post', '/flashcard-progress/answer', 'Ghi nhận mức nhớ và tính lần ôn tới', progress, {
    input: obj({ cardId: id, quality: choice('again', 'hard', 'good', 'easy') }),
    statuses: [200, 404, 409], access: own + ' Trả 409 nếu chưa đến hạn.',
  });
}
