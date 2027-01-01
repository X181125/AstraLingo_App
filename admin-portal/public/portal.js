import { api, signingOut, logout } from './api.js';
import { app, h, link, button, heading, messageBox, action, brand } from './ui.js';
import { loginForm } from './login.js';
import { learners, student, queue } from './learners.js';
import { activeReview, clearReview } from './review.js';
import { writing, speaking } from './submissions.js';

let account;
let navigation;

function showLogin(note = '') {
  account = undefined;
  loginForm(async user => {
    account = user;
    await renderRoute();
  }, note);
}

window.addEventListener('session-expired', () => {
  abandonPage();
  showLogin('Phiên đã hết hạn. Bạn hãy đăng nhập lại.');
});

function allowNavigation() {
  if (signingOut || activeReview?.saving) return false;
  return !activeReview?.changed() || window.confirm('Phiếu chấm có thay đổi chưa lưu. Bỏ thay đổi và rời trang?');
}
function abandonPage() {
  clearReview();
  navigation?.abort();
}
function layout(content, queue) {
  const box = messageBox();
  const signOut = button('Đăng xuất', () => void action(signOut, box, async () => {
    if (!allowNavigation()) return;
    content.inert = true;
    try {
      await logout();
      abandonPage();
      history.replaceState(null, '', location.pathname);
      showLogin();
    } finally {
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
    else await learners(main, search, signal, renderRoute);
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
