import { api } from './api.js';
import { dateTime, minutes, h, button, section, messageBox, message, action, input, textarea, grade, tag } from './ui.js';

let activeReview;
export function clearReview() {
  activeReview = undefined;
}

function feedbackView(feedback, onSeek) {
  if (!feedback) return h('p', { class: 'muted' }, 'Bài này chưa có nhận xét AI.');
  return h('div', { class: 'stack compact' },
    h('p', { class: 'metric' }, grade(feedback.score)),
    (feedback.criteria ?? []).map((item) => h('div', { class: 'criterion' },
      h('strong', null, item.name + ' · ' + grade(item.score)), h('p', { class: 'reading' }, item.comment))),
    (feedback.strengths?.length > 0) && h('div', null, h('strong', null, 'Điểm mạnh'), h('ul', null, feedback.strengths.map((item) => h('li', null, item)))),
    (feedback.improvements?.length > 0) && h('div', null, h('strong', null, 'Cần cải thiện'), h('ul', null, feedback.improvements.map((item) => h('li', null, item)))),
    onSeek && feedback.segments?.length > 0 && h('div', { class: 'stack compact' },
      h('strong', null, 'Nhận xét theo mốc âm thanh'), timeline(feedback.segments.map(({ second, comment }) => ({ second, text: comment })), onSeek)));
}

function timeline(lines, seek) {
  return h('ul', { class: 'timeline' }, lines.map(({ second, text }) => h('li', null,
    seek && Number.isFinite(second) ? button(minutes(second) + ' · ' + text, () => seek(second), true)
      : h('p', { class: 'reading' }, (second == null ? '' : minutes(second) + ' · ') + text))));
}

function publishedReview(review, speaking) {
  return section('Kết quả đã gửi', h('p', { class: 'metric' }, grade(review.score)),
    review.placementBand && tag('Xếp trình độ · ' + review.placementBand, true),
    h('p', { class: 'muted' }, dateTime(review.publishedAt)),
    h('p', { class: 'paper' }, review.comment),
    review.criteria.map((item) => h('div', { class: 'criterion' },
      h('strong', null, item.name + ' · ' + grade(item.score)), h('p', { class: 'paper' }, item.comment))),
    review.suggestedText && h('div', { class: 'stack compact' }, h('h3', null, speaking ? 'Mẫu nói gợi ý' : 'Bản viết gợi ý'), h('p', { class: 'paper' }, review.suggestedText)));
}

function reviewForm(path, originalReview, signal, speaking, isPlacement) {
  let review = originalReview;
  let copyButton;
  const panel = h('div');
  const status = messageBox();
  const score = input('score', 'Điểm chính thức trên 100', { type: 'number', min: 0, max: 100, step: 1, required: true, value: review?.score });
  const descriptors = speaking
    ? ['Dùng từ, cụm từ quen thuộc', 'Nối câu ngắn về việc quen thuộc', 'Kể chuyện và giải thích lý do', 'Trình bày lập luận rõ, xét nhiều lựa chọn']
    : ['Viết từ và câu đơn giản', 'Nối câu ngắn về việc quen thuộc', 'Viết đoạn liền mạch có lý do', 'Phát triển lập luận với chi tiết hỗ trợ'];
  const band = isPlacement && h('select', { name: 'placementBand' },
    h('option', { value: '' }, 'Chọn mức phù hợp'),
    ['A1', 'A2', 'B1', 'B2'].map((level, index) => h('option', {
      value: level, selected: review?.placementBand === level,
    }, level + ' · ' + descriptors[index])));
  const comment = textarea('comment', 'Góp ý gửi học viên', review?.comment);
  comment.control.required = true;
  const suggested = textarea('suggested', speaking ? 'Mẫu nói gợi ý (tùy chọn)' : 'Bản viết gợi ý (tùy chọn)', review?.suggestedText ?? '', 15000);
  const rubric = h('div', { class: 'grid' });
  let criteria = [];
  function setCriteria(items) {
    const defaultCriteria = speaking ? ['Phát âm', 'Độ trôi chảy', 'Ngữ pháp', 'Từ vựng', 'Đáp ứng đề']
      : ['Đáp ứng đề', 'Mạch lạc', 'Ngữ pháp', 'Từ vựng'];
    // Only scored criteria are stored. Keep the rest available when reopening a partial draft.
    const byName = new Map(items.map(item => [!speaking && item.name === 'Đáp ứng đề bài' ? 'Đáp ứng đề' : item.name, item]));
    const standard = byName.size === items.length && [...byName.keys()].every(name => defaultCriteria.includes(name));
    const rows = standard ? defaultCriteria.map(name => byName.get(name) ?? { name }) : items;
    criteria = rows.slice(0, 8).map((item, index) => {
      const name = item.name?.trim().slice(0, 120) || 'Tiêu chí ' + (index + 1);
      const gradeField = input('criterion-' + index, 'Điểm ' + name,
        { type: 'number', min: 0, max: 100, step: 1, value: item.score });
      const note = textarea('note-' + index, 'Góp ý ' + name, item.comment?.slice(0, 500) ?? '', 500);
      return { name, gradeField, note };
    });
    rubric.replaceChildren(...criteria.map(({ name, gradeField, note }) =>
      h('fieldset', { class: 'stack compact' }, h('legend', null, name), gradeField.field, note.field)));
  }
  setCriteria(review?.criteria ?? []);
  const summary = h('p', { class: 'muted' }, review ? 'Nháp lưu lúc ' + dateTime(review.updatedAt) : 'Chưa có phiếu chấm.');
  const confirmation = h('div', { class: 'stack compact', hidden: true });
  const draft = button('Lưu nháp', () => void action(draft, status, () => save(false)), true);
  const publish = button('Gửi kết quả', () => {
    if (!validate(true)) return;
    confirmation.hidden = false;
    send.focus();
  });
  const send = button('Xác nhận gửi', () => void action(send, status, () => save(true)));
  const cancel = () => { confirmation.hidden = true; publish.focus(); };
  confirmation.append(h('p', null, 'Gửi điểm và góp ý này vào hồ sơ của học viên?'), h('div', { class: 'inline' }, send,
    button('Tiếp tục chỉnh sửa', cancel, true)));
  function edited() {
    confirmation.hidden = true;
    message(status, '');
  }
  const form = h('form', { class: 'stack', onsubmit: (event) => { event.preventDefault(); }, oninput: edited,
    onkeydown: (event) => { if (event.key === 'Escape' && !confirmation.hidden && !state.saving) cancel(); } },
    summary, band && h('label', null, 'Mức xếp lớp của kỹ năng này', band),
    score.field, comment.field, h('h3', null, 'Điểm theo tiêu chí (tùy chọn)'), rubric, suggested.field,
    h('div', { class: 'inline' }, draft, publish), confirmation, status);
  const snapshot = () => JSON.stringify(Array.from(new FormData(form)));
  const state = { saved: snapshot(), changed: () => snapshot() !== state.saved, saving: false };
  function validate(sendResult) {
    if (band) band.required = sendResult;
    for (const { gradeField, note } of criteria) gradeField.control.required = Boolean(note.control.value.trim());
    comment.control.setCustomValidity(comment.control.value.trim() ? '' : 'Nhập góp ý cho học viên.');
    return form.reportValidity();
  }
  async function save(sendResult) {
    if (state.saving || !validate(sendResult)) return;
    const filled = criteria.filter(({ gradeField }) => gradeField.control.value);
    const values = snapshot();
    state.saving = true;
    form.setAttribute('aria-busy', 'true');
    for (const field of form.elements) field.disabled = true;
    if (copyButton) copyButton.disabled = true;
    message(status, sendResult ? 'Đang gửi kết quả…' : 'Đang lưu nháp…');
    try {
      review = await api(path + '/review', { method: 'PUT', signal, body: {
        score: Number(score.control.value), comment: comment.control.value, suggestedText: suggested.control.value,
        ...(band && band.value ? { placementBand: band.value } : {}),
        criteria: filled.map(({ name, gradeField, note }) => ({ name, score: Number(gradeField.control.value), comment: note.control.value })),
        revision: review?.revision ?? 0, publish: sendResult,
      } });
      if (signal.aborted) return;
      state.saved = values;
      confirmation.hidden = true;
      if (review.publishedAt) {
        activeReview = undefined;
        panel.replaceChildren(publishedReview(review, speaking));
        const result = panel.querySelector('h2');
        result.tabIndex = -1;
        result.focus();
        copyButton?.remove();
        return;
      }
      summary.textContent = 'Nháp lưu lúc ' + dateTime(review.updatedAt);
      message(status, 'Đã lưu nháp phiếu chấm.');
    } finally {
      state.saving = false;
      form.removeAttribute('aria-busy');
      for (const field of form.elements) field.disabled = false;
      if (copyButton) copyButton.disabled = false;
    }
  }
  if (!review?.publishedAt) activeReview = state;
  panel.append(review?.publishedAt ? publishedReview(review, speaking) : section('Phiếu chấm', form));
  function copy(feedback) {
    if (state.saving || review?.publishedAt) return;
    if ((review || state.changed()) && !window.confirm('Thay điểm, góp ý và tiêu chí hiện tại bằng nhận xét AI?')) return;
    edited();
    score.control.value = feedback.score;
    comment.control.value = [
      feedback.strengths?.length && 'Điểm mạnh\n' + feedback.strengths.join('\n'),
      feedback.improvements?.length && 'Cần cải thiện\n' + feedback.improvements.join('\n'),
    ].filter(Boolean).join('\n\n').slice(0, 4000);
    setCriteria(feedback.criteria ?? []);
    score.control.focus();
  }
  function addCopyButton(ai, feedback) {
    if (review?.publishedAt) return;
    copyButton = button('Chép AI vào phiếu chấm', () => copy(feedback), true);
    copyButton.disabled = state.saving;
    ai.append(copyButton);
  }
  return { panel, addCopyButton };
}

function reviewWithFeedback(path, item, signal, speaking, play) {
  const ai = h('div', { class: 'stack compact' });
  const review = reviewForm(path, item.review, signal, speaking, item.isPlacement);
  function update(feedback) {
    ai.replaceChildren(feedbackView(feedback, play));
    if (feedback) review.addCopyButton(ai, feedback);
  }
  update(item.aiFeedback);
  return { ai, review, update };
}

export { timeline, reviewWithFeedback, activeReview };
