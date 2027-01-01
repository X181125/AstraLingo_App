import assert from 'node:assert/strict';

// Optional integration test against a local teacher account. Use separate browser
// contexts so that neither role can inherit the other role's cookie or token.
export async function verifyReview({ browser, page, email, skill, id, text }) {
  const { TEST_TEACHER_EMAIL: teacherEmail, TEST_TEACHER_PASSWORD: password } = process.env;
  if (!teacherEmail && !password) return;
  assert.ok(teacherEmail && password, 'Set both teacher credentials for review tests');
  const base = new URL(process.env.TEST_PORTAL_URL ?? 'http://127.0.0.1:18089');
  assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname), 'Use a local teacher portal');
  const portal = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const input = name => portal.locator(`[name="${name}"]`);
  const click = name => portal.getByRole('button', { name, exact: true }).click();
  const route = skill.toLowerCase();
  const capture = async (tab, stage) => {
    if (process.env.CAPTURE_LAYOUT === '1') {
      await tab.screenshot({ path: `artifacts/${route}-${stage}.png`, fullPage: true });
    }
  };
  try {
    await portal.goto(base.href);
    await input('email').fill(teacherEmail);
    await input('password').fill(password);
    await input('password').press('Enter');
    await input('q').fill(email);
    await input('skill').selectOption(skill.toUpperCase());
    await input('q').press('Enter');
    const row = portal.getByRole('row').filter({ hasText: email });
    await row.getByRole('link', { name: 'Web Regression', exact: true }).click();
    await portal.locator(`a[href*="#${route}/${id}"]`).click();
    if (skill === 'Writing') {
      await portal.getByText(text, { exact: true }).waitFor();
    } else {
      const player = portal.getByLabel('Bản ghi của học viên');
      await player.waitFor();
      await portal.waitForFunction(() => document.querySelector('audio')?.readyState >= 1);
      await player.evaluate(audio => audio.play());
      await portal.waitForFunction(() => document.querySelector('audio').currentTime > 0.2);
    }

    await input('score').fill('78');
    await input('comment').fill('Private draft notes for the teacher.');
    await click('Lưu nháp');
    await portal.getByText('Đã lưu nháp phiếu chấm.').waitFor();
    await capture(portal, 'portal-draft');
    await page.goto(new URL('/' + route + '-results', page.url()).href);
    await page.getByText(`Chưa có kết quả ${skill} được gửi.`).waitFor();
    await capture(page, 'learner-before');
    await portal.reload();
    assert.equal(await input('score').inputValue(), '78');
    const feedback = 'Add an example to support your main idea.';
    await input('score').fill('82');
    await input('comment').fill(feedback);
    await click('Gửi kết quả');
    await click('Xác nhận gửi');
    await portal.getByText('Kết quả đã gửi', { exact: true }).waitFor();
    await capture(portal, 'portal-published');
    await page.goto(new URL('/profile', page.url()).href);
    await page.getByRole('button', { name: 'Kết quả ' + skill, exact: true }).click();
    await page.getByText(/^82\/100 · Gửi ngày/).click();
    await page.waitForURL(`**/${route}-results/${id}`);
    await page.getByText(feedback, { exact: true }).waitFor();
    if (skill === 'Writing') await page.getByText(text, { exact: true }).waitFor();
    else {
      await page.getByRole('button', { name: 'Phát âm thanh', exact: true }).click();
      await page.getByRole('button', { name: 'Tạm dừng', exact: true }).waitFor();
    }
    await capture(page, 'learner-published');
    console.log(`PASS: ${skill} draft 78 hidden, published 82 and comment visible on the same submission`);
  } finally {
    await portal.close();
  }
}
