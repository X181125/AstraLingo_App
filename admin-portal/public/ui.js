const app = document.querySelector('#app');
const date = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
const dateTime = (value) => value ? date.format(new Date(value)) : '—';
const encode = encodeURIComponent;
const minutes = (value) => {
  const second = Math.max(0, Math.floor(value));
  return Math.floor(second / 60) + ':' + String(second % 60).padStart(2, '0');
};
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
    if (error.status === 401 && !box.closest('.signin')) window.dispatchEvent(new Event('session-expired'));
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

export { app, dateTime, encode, minutes, h, link, button, heading, section, messageBox, message, action, input, textarea, brand, params, pageNumber, pager, studentLink, grade, tag };
