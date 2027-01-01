import { api } from './api.js';
import { dateTime, encode, h, link, button, heading, section, messageBox, message, action, pageNumber, studentLink } from './ui.js';
import { timeline, reviewWithFeedback } from './review.js';
import { recordingPlayer } from './player.js';

function backToStudent(userId, skill, search) {
  return link('← Hồ sơ học viên', studentLink(userId, skill, search.get('list') ?? '', pageNumber(search)));
}

async function writing(main, id, search, signal) {
  const path = '/admin/writing/' + encode(id);
  const item = await api(path, { signal });
  if (signal.aborted) return;
  const box = messageBox();
  const { ai, review, update } = reviewWithFeedback(path, item, signal, false);
  const generate = !item.aiFeedback && item.available ? button('Tạo nhận xét AI', () => void action(generate, box, async () => {
    const result = await api(path + '/ai-feedback', { method: 'POST', signal });
    update(result.aiFeedback);
    generate.remove();
  }), true) : null;
  main.replaceChildren(backToStudent(item.userId, 'WRITING', search),
    heading(item.lesson.title, item.studentName + ' · ' + dateTime(item.submittedAt)),
    h('div', { class: 'grid' }, h('div', { class: 'stack' },
      item.assignment && section('Đề bài', h('p', { class: 'paper' }, item.assignment)),
      section('Bài viết đã nộp', h('p', { class: 'paper' }, item.text)),
      section('Nhận xét AI', ai, generate, !item.available && !item.aiFeedback && h('p', { class: 'muted' }, 'Cần cấu hình dịch vụ AI để tạo nhận xét.'), box)), review.panel));
}

async function speaking(main, id, search, signal) {
  const path = '/admin/speaking/' + encode(id);
  const item = await api(path, { signal });
  if (signal.aborted) return;
  const { audio, playback, play, loadAudio } = recordingPlayer(path, signal, item.hasAudio);
  const aiMessage = messageBox();
  const { ai, review, update } = reviewWithFeedback(path, item, signal, true, play);
  const analyze = item.available && item.hasAudio && !item.aiFeedback ? button('Phân tích bài nói', () => void action(analyze, aiMessage, async () => {
    const response = await api(path + '/ai-feedback', { method: 'POST', signal });
    update(response.aiFeedback);
    analyze.remove();
  })) : null;
  const transcript = h('div', { class: 'stack compact' });
  function putTranscript(value) {
    transcript.replaceChildren(value.segments.length
      ? timeline(value.segments.map((line) => ({ second: line.startSec, text: line.text })), play)
      : h('p', { class: 'paper' }, value.text || 'Bài này chưa có transcript.'));
  }
  putTranscript(item.transcript);
  const transcriptMessage = messageBox();
  const transcribe = item.available && item.hasAudio && !item.transcript.text && !item.transcript.segments.length
    ? button('Tạo transcript', () => void action(transcribe, transcriptMessage, async () => {
      const response = await api(path + '/transcript', { method: 'POST', signal });
      putTranscript(response.transcript);
      if (!response.transcript.text) message(transcriptMessage, 'AI chưa nhận diện được lời nói.');
      transcribe.remove();
    }), true) : null;
  const notes = item.notes.filter((note) => note?.message || note?.suggestion).map((note) => ({
    second: note.startSec, text: [note.message, note.suggestion].filter(Boolean).join(' · '),
  }));
  main.replaceChildren(backToStudent(item.userId, 'SPEAKING', search),
    heading(item.lessonTitle, item.studentName + ' · ' + dateTime(item.submittedAt)),
    item.assignment && section('Đề bài', h('p', { class: 'paper' }, item.assignment)),
    h('div', { class: 'grid' }, h('div', { class: 'stack' },
      section('Bản ghi', play ? [audio, button('Nghe bản ghi', () => play(), true), playback]
        : h('p', { class: 'muted' }, 'Bản ghi không còn khả dụng.')),
      section('Transcript', transcript, transcribe, transcriptMessage),
      section('Phân tích AI', ai, analyze,
      !item.available && !item.aiFeedback && h('p', { class: 'muted' }, 'Cần cấu hình dịch vụ AI để phân tích bài nói.'),
      notes.length > 0 && h('div', { class: 'stack compact' }, h('h3', null, 'Gợi ý phát âm'), timeline(notes, play)), aiMessage)), review.panel));
  if (play) void loadAudio().catch((error) => {
    if (error.name !== 'AbortError') message(playback, error.message, true);
  });
}

export { writing, speaking };
