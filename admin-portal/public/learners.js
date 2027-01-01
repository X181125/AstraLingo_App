import { api } from './api.js';
import { dateTime, encode, h, link, button, heading, section, input, params, pageNumber, pager, studentLink, grade, tag } from './ui.js';

async function learners(main, search, signal, renderRoute) {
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

export { learners, student, queue };
