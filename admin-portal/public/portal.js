const app = document.querySelector('#app');
const date = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
const dateTime = (value) => value ? date.format(new Date(value)) : '—';
const encode = encodeURIComponent;
const minutes = (value) => {
  const second = Math.max(0, Math.floor(value));
  return Math.floor(second / 60) + ':' + String(second % 60).padStart(2, '0');
};
let account;
let refreshing;
let navigation;
let mediaUrl;
let playingAudio;
let activeReview;
let signingOut = false;

function h(tag, attributes, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(attributes ?? {})) {
    if (key.startsWith('on')) element.addEventListener(key.slice(2), value);
    else if (value !== null && value !== undefined && value !== false) element.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat(Infinity)) {
    if (child !== null && child !== undefined && child !== false) element.append(child);
  }
  return element;
}

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
async function api(path, { method = 'GET', body, signal, binary = false } = {}, retry = true) {
  const response = await fetch('/portal-api' + path, {
    method, signal,
    ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  }).catch((error) => {
    if (signal?.aborted) throw error;
    throw new RequestError(0, 'Không kết nối được máy chủ. Kiểm tra kết nối mạng rồi thử lại.');
  });
  if (response.ok && binary) return response.blob();
  const payload = await response.json().catch(() => null);
  if (response.status === 401 && retry && !signingOut && !signal?.aborted && !path.startsWith('/session/')) {
    if (!refreshing) {
      refreshing = api('/session/refresh', { method: 'POST' }, false).finally(() => { refreshing = undefined; });
    }
    const session = await refreshing;
    if (path === '/session') return session;
    return api(path, { method, body, signal, binary }, false);
  }
  if (!response.ok || payload?.data == null) {
    throw new RequestError(response.status, payload?.error?.message ?? 'Máy chủ chưa xử lý được yêu cầu. Vui lòng thử lại.');
  }
  return payload.data;
}

const link = (label, href, props) => h('a', { href, ...props }, label);
const button = (label, onClick, secondary = false) => h('button', { type: 'button', class: secondary ? 'secondary' : '', onclick: onClick }, label);
const heading = (title, note) => h('header', { class: 'page-heading' }, h('h1', null, title), note && h('p', { class: 'muted' }, note));
const section = (title, ...children) => h('section', { class: 'card stack compact' }, h('h2', null, title), children);
const messageBox = () => h('p', { class: 'notice', role: 'status' });
function message(box, text, error = false) {
  box.classList.toggle('error', error);
  box.setAttribute('role', error ? 'alert' : 'status');
  box.textContent = text;
}
async function action(control, box, fn) {
  if (control.disabled) return;
  const hadFocus = document.activeElement === control;
  control.disabled = true;
  control.setAttribute('aria-busy', 'true');
  message(box, '');
  try { await fn(); }
  catch (error) {
    if (error.name === 'AbortError' || !box.isConnected) return;
    if (error.status === 401 && account) { abandonPage(); showLogin('Phiên đã hết hạn. Bạn hãy đăng nhập lại.'); }
    else message(box, error.message, true);
  } finally {
    control.disabled = false;
    control.removeAttribute('aria-busy');
    if (hadFocus && control.isConnected && document.activeElement === document.body) control.focus();
  }
}
function input(name, label, attrs = {}) {
  const control = h('input', { name, ...attrs });
  return { field: h('label', null, label, control), control };
}
function textarea(name, label, value = '', maxLength = 4000) {
  const control = h('textarea', { name, maxlength: maxLength }, value);
  control.value = value;
  return { field: h('label', null, label, control), control };
}
function brand() {
  return h('div', { class: 'brand' }, h('span', { class: 'brand-mark', 'aria-hidden': 'true' }, 'A'), 'AstraLingo');
}
function showLogin(note = '') {
  account = undefined;
  const email = input('email', 'Email', { type: 'email', required: true, autocomplete: 'username' });
  const password = input('password', 'Mật khẩu', { type: 'password', required: true, autocomplete: 'current-password' });
  const box = messageBox();
  message(box, note, Boolean(note));
  const submit = h('button', { type: 'submit' }, 'Đăng nhập');
  const form = h('form', { class: 'card stack', onsubmit: (event) => {
    event.preventDefault();
    void action(submit, box, async () => {
      email.control.readOnly = password.control.readOnly = true;
      try {
        account = await api('/session/login', { method: 'POST', body: { email: email.control.value.trim(), password: password.control.value } });
      } finally {
        email.control.readOnly = password.control.readOnly = false;
        if (!account) password.control.select();
      }
      await renderRoute();
    });
  } }, h('h2', null, 'Đăng nhập quản trị'), email.field, password.field, submit, box);
  app.replaceChildren(h('div', { class: 'signin' },
    h('aside', { class: 'signin-aside' }, brand(),
      h('div', { class: 'stack compact' }, h('h1', null, 'Cổng quản trị'),
        h('p', null, 'Theo dõi hồ sơ học viên, nghe bản ghi, chấm Writing và Speaking.'))),
    h('main', { class: 'signin-main' }, form),
  ));
}

function allowNavigation() {
  if (signingOut || activeReview?.saving) return false;
  return !activeReview?.changed() || window.confirm('Phiếu chấm có thay đổi chưa lưu. Bỏ thay đổi và rời trang?');
}
function abandonPage() {
  activeReview = undefined;
  navigation?.abort();
  playingAudio?.pause();
  playingAudio = undefined;
  if (mediaUrl) URL.revokeObjectURL(mediaUrl);
  mediaUrl = undefined;
}
function layout(content, queue) {
  const box = messageBox();
  const signOut = button('Đăng xuất', () => void action(signOut, box, async () => {
    if (!allowNavigation()) return;
    signingOut = true;
    content.inert = true;
    try {
      await refreshing?.catch(() => undefined);
      await api('/session/logout', { method: 'POST' });
      abandonPage();
      history.replaceState(null, '', location.pathname);
      showLogin();
    } finally {
      signingOut = false;
      content.inert = false;
    }
  }), true);
  app.replaceChildren(h('div', { class: 'portal' },
    h('aside', { class: 'sidebar' }, brand(),
      h('nav', { 'aria-label': 'Quản trị' },
        link('Học viên', '#learners', { 'aria-current': queue ? null : 'page' }),
        link('Hàng chấm Writing', '#queue', { 'aria-current': queue === 'writing' ? 'page' : null }),
        link('Hàng chấm Speaking', '#queue?skill=speaking', { 'aria-current': queue === 'speaking' ? 'page' : null })),
      h('div', { class: 'account stack compact' }, h('strong', null, account.name), h('small', null, account.email), signOut, box)),
    content));
}

function params(values) {
  return new URLSearchParams(Object.entries(values).filter(([, v]) => v !== '' && v !== undefined)).toString();
}
function pageNumber(search) {
  const page = Number(search.get('page'));
  return Number.isInteger(page) && page > 0 && page <= 10000 ? page : 1;
}
function pager(page, hasMore, href) {
  return h('nav', { class: 'inline', 'aria-label': 'Phân trang' },
    page > 1 && link('Trang trước', href(page - 1), { class: 'button secondary' }),
    (page > 1 || hasMore) && h('span', { class: 'muted' }, 'Trang ' + page),
    hasMore && link('Trang sau', href(page + 1), { class: 'button secondary' }));
}
function studentLink(id, skill, list, page) {
  const query = params({ skill, list, page });
  return '#learners/' + encode(id) + (query ? '?' + query : '');
}
const grade = (score) => score == null ? 'Chưa có điểm' : score + '/100';
const tag = (label, reviewed = false) => h('span', { class: 'pill' + (reviewed ? ' reviewed' : '') }, label);

async function learners(main, search, signal) {
  const page = pageNumber(search);
  const q = (search.get('q') ?? '').slice(0, 120);
  const skill = ['WRITING', 'SPEAKING'].includes(search.get('skill')) ? search.get('skill') : '';
  const result = await api('/admin/learners?' + params({ q, skill, page }), { signal });
  if (signal.aborted) return;
  const text = input('q', 'Tìm học viên', { value: q, maxlength: 120, placeholder: 'Tên hoặc email', type: 'search' });
  const filter = h('select', { name: 'skill' }, h('option', { value: '' }, 'Tất cả'),
    h('option', { value: 'WRITING' }, 'Writing'), h('option', { value: 'SPEAKING' }, 'Speaking'));
  filter.value = skill;
  const filterForm = h('form', { class: 'toolbar', onsubmit: (event) => {
    event.preventDefault();
    const next = '#learners?' + params({ q: text.control.value.trim(), skill: filter.value });
    if (location.hash !== next) location.hash = next;
    else void renderRoute();
  } }, text.field, h('label', null, 'Kỹ năng', filter), h('button', { type: 'submit' }, 'Tìm kiếm'));
  const listQuery = params({ q, skill, page: page > 1 ? page : undefined });
  const rows = result.items.map((student) => h('tr', null,
    h('td', null, link(student.name, studentLink(student.id, skill, listQuery)), h('small', null, student.email)),
    h('td', null, student.level), h('td', null, student.writingCount), h('td', null, student.speakingCount)));
  const list = rows.length ? h('div', { class: 'table-wrap' }, h('table', null,
    h('thead', null, h('tr', null, ['Học viên', 'Trình độ', 'Bài viết', 'Bài nói'].map((item) => h('th', { scope: 'col' }, item)))),
    h('tbody', null, rows))) : h('p', { class: 'muted' }, 'Không tìm thấy học viên phù hợp.');
  main.replaceChildren(heading('Học viên', result.total + ' hồ sơ phù hợp'), h('div', { class: 'card stack overview' },
    filterForm, list, pager(page, result.hasMore, (next) => '#learners?' + params({ q, skill, page: next }))));
}

async function student(main, id, search, signal) {
  const page = pageNumber(search);
  const skill = search.get('skill') === 'SPEAKING' ? 'SPEAKING' : 'WRITING';
  const list = search.get('list') ?? '';
  const fromStudent = params({ list, page: page > 1 ? page : undefined });
  const result = await api('/admin/learners/' + encode(id) + '?' + params({ skill, page }), { signal });
  if (signal.aborted) return;
  const enrollments = result.enrollments.length
    ? h('ul', { class: 'records' }, result.enrollments.map((course) => h('li', null,
      h('strong', null, course.title),
      h('p', { class: 'muted' }, course.skills.map((name) => name === 'WRITING' ? 'Writing' : 'Speaking').join(' · ') + ' | ' + course.level),
      h('small', null, 'Ghi danh ' + dateTime(course.createdAt)))))
    : h('p', { class: 'muted' }, 'Học viên chưa ghi danh khóa có Writing hoặc Speaking.');
  const rows = result.items.length ? h('ul', { class: 'records' },
    result.items.map((item) => {
      const review = item.writingReview ?? item.speakingReview;
      const official = review?.publishedAt;
      const status = official ? 'Chính thức · ' + grade(review.score) : review ? 'Phiếu chấm nháp'
        : skill === 'SPEAKING' && item.aiScore != null ? 'AI · ' + grade(item.aiScore) + ' · Chờ chấm' : 'Chờ chấm';
      return h('li', { class: 'inline spread' }, h('div', null,
        link(item.lesson.title, '#' + skill.toLowerCase() + '/' + encode(item.id) + (fromStudent ? '?' + fromStudent : '')),
        h('p', { class: 'muted' }, dateTime(item.submittedAt))), tag(status, Boolean(official)));
    })) : h('p', { class: 'muted' }, 'Học viên chưa nộp bài ở kỹ năng này.');
  const tabs = h('nav', { class: 'tabs', 'aria-label': 'Kỹ năng' },
    ...['WRITING', 'SPEAKING'].map((value) => link(
      (value === 'WRITING' ? 'Writing' : 'Speaking') + ' · ' + result.counts[value],
      studentLink(id, value, list), { 'aria-current': value === skill ? 'page' : null },
    )));
  main.replaceChildren(link('← Danh sách học viên', list ? '#learners?' + list : '#learners'), heading(result.user.name, result.user.email),
    h('div', { class: 'inline' }, tag(result.user.level), h('span', { class: 'muted' }, 'Đăng ký tài khoản ' + dateTime(result.user.createdAt))),
    section('Khóa đã ghi danh', enrollments),
    section('Bài đã nộp', tabs, rows, pager(page, result.hasMore, (next) => studentLink(id, skill, list, next))));
}

async function queue(main, search, signal) {
  const page = pageNumber(search);
  const status = search.get('status') === 'published' ? 'published' : 'pending';
  const skill = search.get('skill') === 'speaking' ? 'speaking' : 'writing';
  const queueHref = (status, page = 1) => '#queue?' + params({ skill, status, page });
  const result = await api('/admin/' + skill + '?' + params({ status, page }), { signal });
  if (signal.aborted) return;
  const tabs = h('nav', { class: 'tabs', 'aria-label': 'Trạng thái chấm' }, link('Chờ chấm', queueHref('pending'), {
    'aria-current': status === 'pending' ? 'page' : null,
  }), link('Đã gửi', queueHref('published'), { 'aria-current': status === 'published' ? 'page' : null }));
  const items = result.items.length ? h('ul', { class: 'records' }, result.items.map((item) =>
    h('li', { class: 'inline spread' }, h('div', null,
      link(item.lesson.title, '#' + skill + '/' + encode(item.id)),
      h('p', { class: 'muted' }, item.studentName + ' · ' + dateTime(item.submittedAt))),
    tag({ DRAFT: 'Phiếu chấm nháp', PUBLISHED: 'Đã gửi', PENDING: 'Chờ chấm' }[item.reviewState], item.reviewState === 'PUBLISHED'))))
    : h('p', { class: 'muted' }, 'Chưa có bài nộp ở trạng thái này.');
  main.replaceChildren(heading(skill === 'speaking' ? 'Hàng chấm Speaking' : 'Hàng chấm Writing'), section('Phiếu chấm', tabs, items,
    pager(page, result.hasMore, (next) => queueHref(status, next))));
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
  const audio = h('audio', { controls: true, preload: 'metadata', 'aria-label': 'Bản ghi của học viên' });
  const playback = messageBox();
  playingAudio = audio;
  let loadingAudio;
  function loadAudio() {
    if (!loadingAudio) loadingAudio = api(path + '/audio', { signal, binary: true }).then((blob) => {
      if (!signal.aborted && !audio.src) {
        mediaUrl = URL.createObjectURL(blob);
        audio.src = mediaUrl;
      }
    }).catch((error) => { loadingAudio = undefined; throw error; });
    return loadingAudio;
  }
  const play = item.hasAudio ? (second) => {
    void (async () => {
      try {
        await loadAudio();
        if (signal.aborted) return;
        if (second !== undefined) audio.currentTime = second;
        await audio.play();
        message(playback, '');
      } catch (error) {
        if (error.name !== 'AbortError') message(playback, error.message, true);
      }
    })();
  } : null;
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

async function renderRoute() {
  if (!account) return;
  const firstLoad = Boolean(app.querySelector('.boot'));
  abandonPage();
  navigation = new AbortController();
  const { signal } = navigation;
  const [route, query] = (location.hash.slice(1) || 'learners').split('?');
  const [sectionName, rawId] = route.split('/');
  const search = new URLSearchParams(query);
  const main = h('main', { class: 'workspace stack', tabindex: -1 }, h('p', { role: 'status' }, 'Đang tải…'));
  layout(main, sectionName === 'queue'
    ? (search.get('skill') === 'speaking' ? 'speaking' : 'writing')
    : ['writing', 'speaking'].includes(sectionName) ? sectionName : undefined);
  try {
    const id = rawId && decodeURIComponent(rawId);
    if (sectionName === 'learners' && id) await student(main, id, search, signal);
    else if (sectionName === 'writing' && id) await writing(main, id, search, signal);
    else if (sectionName === 'speaking' && id) await speaking(main, id, search, signal);
    else if (sectionName === 'queue') await queue(main, search, signal);
    else await learners(main, search, signal);
  } catch (error) {
    if (signal.aborted) return;
    if (error.status === 401) { abandonPage(); return showLogin('Phiên đã hết hạn. Bạn hãy đăng nhập lại.'); }
    main.replaceChildren(heading('Không tải được trang'), h('p', { role: 'alert' }, error.message),
      button('Thử lại', renderRoute, true), link('Danh sách học viên', '#learners'));
  }
  if (!firstLoad && !signal.aborted && document.activeElement === document.body) {
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

window.addEventListener('beforeunload', (event) => {
  if (!activeReview?.saving && !activeReview?.changed()) return;
  event.preventDefault();
  event.returnValue = true;
});
window.addEventListener('hashchange', (event) => {
  if (!allowNavigation()) return history.replaceState(null, '', event.oldURL);
  void renderRoute();
});
try {
  account = await api('/session');
} catch (error) {
  showLogin(error.status === 401 ? '' : error.message);
}
if (account) await renderRoute();
