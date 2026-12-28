// Run against a local portal. Playwright intercepts all API calls; no account or database is needed.
import assert from 'node:assert/strict';

const base = new URL(process.env.TEST_PORTAL_URL ?? 'http://127.0.0.1:18089');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname), 'Use a local test portal');
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  const button = name => page.getByRole('button', { name, exact: true });
  const link = name => page.getByRole('link', { name, exact: true });
  const input = name => page.locator(`[name="${name}"]`);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const teacher = { name: 'Teacher', email: 'teacher@example.test' };
  const learner = { id: 'learner', name: 'Learner', email: 'learner@example.test', level: 'B1', speakingCount: 1, writingCount: 0 };
  let refreshes = 0;
  let saves = 0;
  let loadingFailed = false;
  const pending = Promise.withResolvers();
  await page.route('**/portal-api/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const ok = data => route.fulfill({ json: { success: true, data } });
    const unauthorized = () => route.fulfill({ status: 401, json: { error: { message: 'Email hoặc mật khẩu chưa chính xác.' } } });
    switch (url.pathname) {
      case '/portal-api/session': return unauthorized();
      case '/portal-api/session/refresh': refreshes++; return unauthorized();
      case '/portal-api/session/login': return request.postDataJSON().password === 'correct' ? ok(teacher) : unauthorized();
      case '/portal-api/admin/learners': {
        if (!loadingFailed) {
          loadingFailed = true;
          return route.fulfill({ status: 502, contentType: 'text/html', body: 'Bad Gateway' });
        }
        if (url.searchParams.get('q') === 'missing') return ok({ items: [], total: 0 });
        return ok({ items: [learner], total: 1 });
      }
      case '/portal-api/admin/learners/learner': return ok({ user: learner, enrollments: [], counts: { WRITING: 0, SPEAKING: 1 },
        items: url.searchParams.get('skill') === 'SPEAKING' ? [{ id: 'one', lesson: { title: 'Sample' } }] : [] });
      case '/portal-api/admin/speaking/one': return ok({ userId: learner.id, studentName: learner.name, lessonTitle: 'Sample',
        isPlacement: true, transcript: { segments: [] }, notes: [], aiFeedback: null,
        review: { revision: 1, score: 70, comment: 'Saved feedback', criteria: [{ name: 'Ngữ pháp', score: 0, comment: '' }] } });
      case '/portal-api/admin/speaking/one/review': {
        saves++;
        if (saves === 1) return route.abort();
        await pending.promise;
        const body = request.postDataJSON();
        return ok({ ...body, revision: body.revision + 1, updatedAt: new Date().toISOString() });
      }
      default: errors.push('Unexpected request: ' + url.pathname); return route.abort();
    }
  });
  await page.goto(base.href);
  await input('email').fill(teacher.email);
  await input('password').fill('incorrect');
  await input('password').press('Enter');
  await page.getByText('Email hoặc mật khẩu chưa chính xác.').waitFor();
  assert.equal(refreshes, 1);
  assert.equal(await input('email').inputValue(), teacher.email);
  await input('password').fill('correct');
  await input('password').press('Enter');
  await page.getByRole('alert').filter({ hasText: /Máy chủ/ }).waitFor();
  await button('Thử lại').click();
  await input('q').fill('missing');
  await input('q').press('Enter');
  await page.getByText('Không tìm thấy học viên phù hợp.').waitFor();
  await input('q').fill(learner.name);
  await input('skill').selectOption('SPEAKING');
  await input('q').press('Enter');
  await page.waitForURL('**/*SPEAKING');
  await link(learner.name).click();
  await link('Sample').click();
  await input('score').fill('0');
  assert.equal(await input('criterion-2').inputValue(), '0');
  assert.equal(await input('criterion-0').inputValue(), '');
  await input('comment').fill('Original feedback');
  assert.equal(await page.getByText('null', { exact: true }).count(), 0);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await button('Gửi kết quả').click();
  assert.equal(await page.evaluate(() => document.activeElement.name), 'placementBand');
  await input('placementBand').selectOption('A2');
  await button('Gửi kết quả').click();
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Gửi kết quả');
  await page.keyboard.press('Enter');
  await button('Xác nhận gửi').waitFor();
  await input('score').fill('65');
  assert.equal(await button('Xác nhận gửi').isVisible(), false);
  await button('Lưu nháp').click();
  await page.getByRole('alert').filter({ hasText: /kết nối mạng/ }).waitFor();
  assert.equal(await input('comment').inputValue(), 'Original feedback');
  const reviewUrl = page.url();
  page.once('dialog', dialog => dialog.dismiss());
  await link('Học viên').click();
  await page.waitForURL(reviewUrl);
  await button('Lưu nháp').click();
  await page.getByText('Đang lưu nháp…').waitFor();
  assert.equal(await input('comment').isDisabled(), true);
  assert.equal(await button('Gửi kết quả').isDisabled(), true);
  pending.resolve();
  await page.getByText('Đã lưu nháp phiếu chấm.').waitFor();
  assert.equal(saves, 2);
  assert.equal(await input('comment').isEditable(), true);
  await link('← Hồ sơ học viên').click();
  await link('← Danh sách học viên').click();
  assert.equal(await input('q').inputValue(), learner.name);
  assert.equal(await input('skill').inputValue(), 'SPEAKING');
  assert.deepEqual(errors, []);
  console.log('PASS: portal sign-in, skill filter, placement validation, keyboard, unsaved changes and retry after a failed save');
} finally {
  await browser.close();
}
