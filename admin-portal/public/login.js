import { api } from './api.js';
import { app, h, messageBox, message, action, input, brand } from './ui.js';

function loginForm(onLogin, note) {
  let account;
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
      await onLogin(account);
    });
  } }, h('h2', null, 'Đăng nhập quản trị'), email.field, password.field, submit, box);
  app.replaceChildren(h('div', { class: 'signin' },
    h('aside', { class: 'signin-aside' }, brand(),
      h('div', { class: 'stack compact' }, h('h1', null, 'Cổng quản trị'),
        h('p', null, 'Theo dõi hồ sơ học viên, nghe bản ghi, chấm Writing và Speaking.'))),
    h('main', { class: 'signin-main' }, form),
  ));
}

export { loginForm };
