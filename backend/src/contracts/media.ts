import { binary, bool, clipMime, date, id, int, list, model, nullable, num, obj, str, text, type Register } from './schema.js';

const own = 'Chỉ chủ lượt nói.';
const draft = { access: own + ' Lượt phải còn nháp.', statuses: [200, 404, 409] };
const durationSec = nullable({ ...num, minimum: 0, maximum: 3600 });
const waveformJson = nullable(list(num, 2048));
const fields = { source: text(40), durationSec, waveformJson, isPrimary: bool };
const clip = model('SpeechClip', obj({
  id, attemptId: id, userId: str, source: str, audioUrl: nullable(str), mimeType: clipMime,
  durationSec, waveformJson, isPrimary: bool, createdAt: date,
}));
const playback = model('ClipPlayback', { allOf: [clip, obj({
  recordingId: id, signedUrl: nullable(str), expiresIn: { const: 300 }, storagePath: nullable(str),
})] });
const second = nullable({ ...num, minimum: 0 });
const edits = { text: text(1500), normalizedText: nullable(text(1500)), startSec: second, endSec: second,
  issueType: text(60), message: text(1500), suggestion: nullable(text(1500)), segmentIndex: { ...int, minimum: 0 } };
const segment = model('SpeechSegment', obj({ id, attemptId: id, segmentIndex: int }, edits));
const segments = model('SpeechSegments', obj({ attemptId: id, segments: list(segment), transcript: nullable(str) }));

export function mediaContracts(add: Register) {
  add('get', '/exams/audio/{id}', 'Phát âm thanh của câu hỏi, dùng WAV cục bộ nếu nguồn MP3 lỗi', binary, {
    public: true, statuses: [200, 404], plain404: true,
    raw: { 'audio/mpeg': { schema: binary }, 'audio/wav': { schema: binary } },
    access: 'Dùng khóa từ recording.audio của câu hỏi. Khóa lạ trả 404 dạng văn bản.',
  });
  add('post', '/content-items/upload-audio', 'Tải một tệp audio cho học liệu, tối đa 4 MiB', obj({
    id: str, path: str, audioUrl: str, mimeType: clipMime, size: int, originalName: str,
  }), { contentType: 'multipart/form-data', input: obj({ file: binary }), statuses: [201, 413, 429, 502, 503] });
  const attempt = '/speaking-attempts/{publicId}/';
  const recordings = attempt + 'recordings';
  const row = '/speaking-recordings/{publicId}';
  add('get', recordings, 'Danh sách bản ghi của lượt, bao gồm bản chính đã tải lên', list(clip), { access: own });
  const mediaId = text(160, 1);
  add('post', recordings, 'Gắn media đã tải lên vào bản nháp', clip, {
    ...draft, statuses: [201, 404, 409], input: { ...obj({}, { ...fields, mediaId, audioUrl: mediaId }),
      anyOf: [{ required: ['mediaId'] }, { required: ['audioUrl'] }] },
  });
  add('post', recordings + '/upload-url', 'Cấp URL tải tệp trong 300 giây', obj({
    id, recordingId: id, attemptId: id, bucketName: str, storagePath: str, fileName: str, mimeType: clipMime,
    isPrimary: bool, uploadUrl: str, token: str,
  }), { ...draft, statuses: [201, 404, 409, 429], input: obj({ fileName: text(150, 1), mimeType: clipMime },
    { fileSize: nullable({ ...int, minimum: 0, maximum: 4194304 }), source: text(40), isPrimary: bool }) });
  for (const [suffix, title] of Object.entries({
    '': 'Đọc bản ghi', '/signed-url': 'Lấy URL tạm để phát', '/waveform': 'Xem dạng sóng nếu có',
    '/playback-meta': 'Đọc thời lượng, MIME và nguồn âm thanh',
  })) add('get', row + suffix, title, playback, { access: own });
  add('patch', row, 'Đổi nguồn, dạng sóng, thời lượng hoặc chọn làm bản chính', clip, { ...draft, input: obj({}, fields) });
  add('delete', row, 'Gỡ bản ghi khỏi nháp', obj({ deleted: bool, id, attemptId: id }), draft);
  add('post', row + '/upload-complete', 'Xác nhận tệp đã tải lên', clip,
    { ...draft, optional: true, input: obj({}, { isPrimary: bool }) });
  add('post', row + '/set-primary', 'Chọn làm bản ghi chính', clip, draft);
  add('post', row + '/reprocess', 'Tính lại thời lượng và dạng sóng với WAV PCM 16 bit được hỗ trợ', clip,
    { access: own, statuses: [200, 404, 409, 502, 503] });
  for (const kind of ['transcript', 'feedback']) {
    const name = kind === 'transcript' ? 'lời nói' : 'phản hồi';
    const root = attempt + kind + '-segments';
    const entity = '/speaking-' + kind + '-segments/{publicId}';
    add('get', root, 'Danh sách đoạn ' + name + ' theo thứ tự', segments, { access: own });
    const generate = { ai: true, access: own + ' Lượt phải có bản ghi.', statuses: [200, 404, 409] };
    add('post', root + '/generate', 'Tạo các đoạn ' + name + ' nếu chưa lưu', segments, generate);
    add('post', root + '/regenerate', 'Thay các đoạn ' + name + ' bằng phân tích mới', segments, generate);
    add('get', entity, 'Xem đoạn ' + name, segment, { access: own });
    add('patch', entity, 'Sửa đoạn ' + name + ', endSec không nhỏ hơn startSec', segment,
      { access: own, input: obj({}, edits), optional: true });
    add('delete', entity, 'Xóa đoạn ' + name, obj({ id, deleted: bool }), { access: own });
  }
  for (const [key, label] of Object.entries({
    pronunciation: 'phát âm', fluency: 'độ trôi chảy', grammar: 'ngữ pháp', vocabulary: 'từ vựng',
  })) {
    add('get', attempt + 'issues/' + key, 'Lọc góp ý về ' + label,
      obj({ attemptId: id, issueType: { const: key }, issues: list(segment) }), { access: own });
  }
}
