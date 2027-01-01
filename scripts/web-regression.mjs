// Run against a local test stack with Playwright and Chromium available.
// Creates test accounts in that stack's database.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { verifyReview } from './review-regression.mjs';

const base = new URL(process.env.TEST_BASE_URL ?? 'http://127.0.0.1:8080');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname), 'Use a local test stack');
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  args: ['--mute-audio', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
});
const sessionKey = 'astralingo.session';
const button = (page, name) => page.getByRole('button', { name, exact: true });

async function register(page, completeOnboarding = false) {
  await page.goto(new URL('/register', base).href);
  await page.getByLabel('First Name', { exact: true }).fill('Web');
  await page.getByLabel('Last Name', { exact: true }).fill('Regression');
  const email = `web-regression-${randomUUID()}@example.test`;
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('Regression@12345');
  await page.getByLabel('Nhập lại mật khẩu', { exact: true }).fill('Regression@12345');
  await button(page, 'Tạo tài khoản').click();
  await page.waitForURL('**/onboarding');
  if (completeOnboarding === 'placement') return;
  if (completeOnboarding) {
    for (let step = 1; step < 7; step++) await button(page, 'Tiếp tục').click();
    await button(page, 'Hoàn tất thiết lập').click();
    await button(page, 'Vào trang chủ').click();
  } else await button(page, 'Để sau').click();
  await page.waitForURL('**/home');
  return email;
}

async function submittedId(page) {
  const response = await page.waitForResponse(res => res.url().endsWith('/submission')
    && res.request().method() === 'POST' && res.ok());
  const { data } = await response.json();
  assert.ok(data.id);
  return data.id;
}

async function verifyLogout() {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await register(page);
    await button(page, 'Mở hồ sơ cá nhân').click();
    await page.waitForURL('**/profile');
    await page.evaluate((key) => {
      const remove = Storage.prototype.removeItem;
      Storage.prototype.removeItem = function (entry) {
        if (entry === key) throw new Error('Injected deletion failure');
        return remove.call(this, entry);
      };
    }, sessionKey);
    await button(page, 'Đăng xuất').click();
    await page.waitForURL('**/login');
    assert.ok(!(await page.evaluate((key) => sessionStorage.getItem(key), sessionKey)));
    await page.reload();
    await button(page, 'Đăng nhập').waitFor();
    console.log('PASS: logout with a failed storage deletion cannot restore the token');
  } finally {
    await context.close();
  }
}

async function verifyLevelSearch() {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await register(page);
    await page.route('**/api/me/courses?*', async route => {
      const url = new URL(route.request().url());
      url.searchParams.set('limit', '1');
      await route.fulfill({ response: await route.fetch({ url: url.href }) });
    });
    await page.goto(new URL('/home/search', base).href);
    await button(page, 'Trang sau').click();
    const box = page.getByLabel('Tìm bài luyện hoặc khóa học');
    await box.fill('bước đầu');
    const [response] = await Promise.all([
      page.waitForResponse(r => r.url().includes('/api/me/courses?') && new URL(r.url()).searchParams.get('q') === 'bước đầu'),
      box.press('Enter'),
    ]);
    assert.equal(new URL(response.url()).searchParams.get('page'), '1');
    assert.deepEqual((await response.json()).data.items.map(item => item.level), ['A1']);
    await button(page, 'Xem khóa học Tiếng Anh từ bước đầu').waitFor();
    console.log('PASS: level-filtered search and resetting pagination on a new query');
  } finally {
    await context.close();
  }
}

async function verifyLearning() {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    const email = await register(page, true);
    await page.goto(new URL('/study', base).href);
    await button(page, 'Công cụ luyện tập').click();
    await button(page, 'Mini Quiz').click();
    await page
      .getByRole('button', { name: /Grammar/i })
      .first()
      .click();
    await button(page, 'Submit exam').click();
    await button(page, 'Submit now').click();
    await page.getByText('0% correct', { exact: true }).waitFor();
    await button(page, 'View exam history').click();
    await page.waitForURL('**/study/exam/history');

    await page.goto(new URL('/practice/english-first-steps-1', base).href);
    await button(page, 'Da Nang').click();
    await button(page, 'Plays badminton').click();
    await button(page, 'Nộp đáp án').click();
    await page.getByRole('heading', { name: '100/100 · 2/2 câu đúng' }).waitFor();

    await button(page, 'Các bộ câu hỏi và lượt làm').click();
    await button(page, 'Bắt đầu làm bộ này').click();
    await button(page, 'Da Nang').click();
    await page.route('**/api/reading-attempts/*/answers', route => route.abort(), { times: 1 });
    await button(page, 'Quay lại').click();
    await button(page, 'Thoát không lưu').waitFor();
    await page.getByText('1 / 2 answered', { exact: true }).waitFor();
    await button(page, 'Quay lại').click();
    await page.getByRole('button', { name: /^Tiếp tục lượt / }).first().click();
    await page.getByText('1 / 2 answered', { exact: true }).waitFor();
    await button(page, 'Plays badminton').click();
    await button(page, 'Nộp bộ câu hỏi').click();
    await page.getByRole('heading', { name: '2/2 câu đúng · 100/100' }).waitFor();

    await page.goto(new URL('/study/content/listening/english-first-steps-2/transcript', base).href);
    await button(page, 'Ẩn transcript').waitFor();
    await button(page, 'Phát âm thanh').click();
    await page
      .waitForFunction(
        () => [...document.querySelectorAll('audio')].some((audio) => audio.currentTime > 0.05),
        null,
        { timeout: 5000 },
      )
      .catch(async () => {
        // Expo Audio also supports detached media elements; the player state reports playback there.
        await button(page, 'Tạm dừng').waitFor();
      });

    await page.goto(new URL('/practice/english-first-steps-4', base).href);
    await page
      .getByLabel('Bài viết của bạn', { exact: true })
      .fill('I walk to class in the morning. I read at home after lunch.');
    await button(page, 'Lưu bản nháp').click();
    await button(page, 'Tiếp tục bản nháp').waitFor();
    const writing = page.getByLabel('Bài viết của bạn', { exact: true });
    const revised = 'I walk to class in the morning. I enjoy reading stories after lunch.';
    await writing.fill(revised);
    await button(page, 'Tiếp tục bản nháp').click();
    assert.equal(await writing.inputValue(), revised, 'Reopening the same draft must not discard newer edits');
    const writingId = submittedId(page);
    await button(page, 'Nộp bài').click();
    await page.getByText('Đã nộp bài. Bạn có thể xem lại trong lịch sử.', { exact: true }).first().waitFor();

    await verifyReview({ browser, page, email, skill: 'Writing', id: await writingId, text: revised });
    await page.goto(new URL('/dictionary', base).href);
    await page.getByLabel('Từ hoặc câu tiếng Anh').fill('garden');
    await button(page, 'Tìm trong từ điển').click();
    await page.getByText('garden · Khu vườn', { exact: true }).waitFor();
    await button(page, 'Lưu từ').first().click();
    await page.getByLabel('Từ hoặc câu tiếng Anh').fill('photosynthesis');
    await button(page, 'Tìm trong từ điển').click();
    await page.getByText(/^photosynthesis · /).waitFor();
    await button(page, 'Từ đã lưu').click();
    await page.getByText('garden · Khu vườn', { exact: true }).waitFor();

    await page.goto(new URL('/flashcards', base).href);
    await button(page, 'My Lists').click();
    await button(page, 'Create Word List').click();
    await page.getByLabel('Tên bộ thẻ').fill('Reading words');
    await button(page, 'Tạo bộ thẻ').click();
    await page.getByLabel('Mặt trước').fill('garden');
    await page.getByLabel('Mặt sau').fill('khu vườn');
    await button(page, 'Thêm thẻ').click();
    await button(page, 'Ôn thẻ đến hạn').click();
    await button(page, 'Lật thẻ').click();
    await button(page, 'Nhớ được').click();
    await page.getByText('0 thẻ đến hạn · 1/1 thẻ đã ôn', { exact: true }).waitFor();

    await page.goto(new URL('/profile', base).href);
    await page.getByText('1 ngày liên tiếp · 3 bài đã nộp', { exact: true }).waitFor();
    await button(page, 'Chỉnh sửa hồ sơ').click();
    await page.getByLabel('Tên hiển thị').fill('Learning Preview');
    await button(page, 'Tối').click();
    await button(page, 'Lưu hồ sơ').click();
    await page.getByText('Đã lưu hồ sơ.', { exact: true }).waitFor();
    await page.goto(new URL('/profile', base).href);
    await page.getByText('Learning Preview', { exact: true }).waitFor();
    console.log('PASS: onboarding, Quiz, Reading, Writing, Dictionary, Flashcards and persisted progress');
  } finally {
    await context.close();
  }
}

async function verifyNavigation() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  try {
    const page = await ctx.newPage();
    await register(page);
    await button(page, 'Vào bài học').waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await button(page, 'Vào bài học').click();
    await button(page, 'Da Nang').click();
    await button(page, 'Plays badminton').click();
    await button(page, 'Nộp đáp án').click();
    await button(page, 'Về lộ trình của tôi').click();
    await page.getByRole('button', {name: /Hello, world! · Đã đạt/}).waitFor();
    await page.getByText('Mở sau khi đạt chặng trước.', {exact:true}).waitFor();
    await page.goto(new URL('/home/category', base).href);
    await button(page, 'Nghe hiểu').click();
    await button(page, 'Xem khóa học Lắng nghe cuộc sống').waitFor();
    assert.equal(await button(page, 'Xem khóa học Viết nên câu chuyện').count(), 0);
    await page.goto(new URL('/home', base).href);
    await button(page, 'Tìm bài luyện tiếng Anh').click();
    await page.getByLabel('Tìm bài luyện hoặc khóa học').fill('Hello, world!');
    await page.getByLabel('Tìm bài luyện hoặc khóa học').press('Enter');
    await button(page, 'Hello, world!').waitFor();
    await page.goto(new URL('/study', base).href);
    await button(page, 'Công cụ luyện tập').click();
    await button(page, 'Reading Practice').click();
    await page.getByRole('button', { name: 'Hello, world!', exact: true }).click();
    await button(page, 'Saved words').click();
    await page.getByLabel('Word or phrase').fill('morning');
    await page.getByLabel('Meaning', { exact: true }).fill('buổi sáng');
    await button(page, 'Save word').click();
    await page.getByText('morning · buổi sáng', { exact: true }).waitFor();
    await page.reload();
    await page.getByText('morning · buổi sáng', { exact: true }).waitFor();
    const readingLesson = '/study/content/reading/english-first-steps-1';
    await page.goto(new URL(readingLesson, base).href);
    await button(page, 'Annotations').click();
    await page.getByLabel('Đoạn trích nguyên văn').fill('I live in Da Nang.');
    await button(page, 'Lưu đánh dấu').click();
    await page.getByText('Đã lưu đánh dấu.', { exact: true }).waitFor();
    await page.goto(new URL(readingLesson, base).href);
    const highlighted = page.getByText('I live in Da Nang.', { exact: true });
    await highlighted.waitFor();
    assert.equal(await highlighted.evaluate(node => getComputedStyle(node).backgroundColor), 'rgb(249, 222, 139)');
    await page.goto(new URL('/dictionary', base).href);
    await button(page, 'Browse all words').click();
    await page.getByRole('heading', { name: 'English Explorer' }).waitFor();
    await page.goto(new URL('/profile', base).href);
    await button(page, 'FAQ').click();
    await button(page, 'Where are my scores?').click();
    await page.getByText(/Open Exam history/).waitFor();

    for (const [skill, id, title] of [
      ['reading', 'english-first-steps-1', 'Reading Set'],
      ['listening', 'english-first-steps-2', 'Listening Set'],
    ]) {
      await page.goto(new URL(`/study/${skill}/${id}`, base).href);
      await page.getByRole('heading', { name: title, exact: true }).waitFor();
      await button(page, 'Start Session').click();
      await page.waitForURL(`**/study/content/${skill}/${id}`);
    }
    console.log('PASS: mobile navigation from Home, Reading, Listening, Dictionary and Profile');
  } finally {
    await ctx.close();
  }
}

async function verifyWritingAndListeningTools() {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    await register(page);
    await page.goto(new URL('/study/content/listening/english-first-steps-2', base).href);
    const related = page.waitForResponse(
      (response) => /\/listening-audios\/\d+\/related\?/.test(response.url()) && response.ok(),
    );
    // Reload after installing the response listener so faster local runs are also covered.
    await page.reload();
    const list = (await (await related).json()).data.items;
    assert.ok(list.length > 0);
    await page.getByRole('heading', { name: 'Bài nghe gợi ý', exact: true }).waitFor();
    // Keep a handle to detached audio players so a hidden screen cannot keep playing.
    await page.evaluate(() => {
      const original = HTMLMediaElement.prototype.play;
      window.playedClips = new Set();
      HTMLMediaElement.prototype.play = function () {
        window.playedClips.add(this);
        return original.call(this);
      };
    });
    for (let visit = 0; visit < 3; visit++) {
      await button(page, 'Phát âm thanh').waitFor();
      if (!visit) {
        await button(page, 'Xem transcript').click();
        await page.getByRole('button', { name: /I’m Mai\. I’m from Hue/ }).click();
        await page.waitForFunction(() => [...window.playedClips].some(clip => !clip.paused && clip.currentTime >= 4));
      } else {
        await button(page, 'Phát âm thanh').click();
      }
      await button(page, 'Tạm dừng').waitFor();
      assert.equal(await page.evaluate(() => [...window.playedClips].filter(clip => !clip.paused).length), 1);
      await button(page, list[0].contentItem.title).click();
      await page.waitForURL(`**/study/content/listening/${list[0].id}`);
      await page.getByRole('heading', { name: list[0].contentItem.title, exact: true }).waitFor();
      await page.waitForFunction(() => [...window.playedClips].every(clip => clip.paused), undefined, { timeout: 3000 });
      await page.goBack();
      await page.waitForURL('**/study/content/listening/english-first-steps-2');
    }

    await page.route('**/api/learn/ai/capabilities', (route) => {
      if (route.request().resourceType() === 'fetch')
        return route.fulfill({ json: { success: true, data: { available: true, provider: 'openai' } } });
      return route.continue();
    });
    await page.route('**/api/writing-prompts/*/ai/**', async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith('/outline')) {
        assert.equal(route.request().method(), 'POST');
        return route.fulfill({
          json: { success: true, data: { text: 'Fixture outline covering two ideas.' } },
        });
      }
      if (path.endsWith('/draft/coach-chat')) {
        assert.deepEqual(route.request().postDataJSON(), {
          text: 'I read books every day.',
          context: 'How do I start?',
        });
        return route.fulfill({ json: { success: true, data: { text: 'Fixture answer for the learner.' } } });
      }
      return route.continue();
    });
    await page.goto(new URL('/study/content/writing/english-first-steps-4', base).href);
    await page.getByRole('heading', { name: 'Trợ lý viết', exact: true }).waitFor();
    await button(page, 'Lập dàn ý').click();
    await button(page, 'Nhận hướng dẫn').click();
    await page.getByText('Fixture outline covering two ideas.', { exact: true }).waitFor();
    await button(page, 'Start writing').click();
    await page.getByLabel('Bài viết của bạn', { exact: true }).fill('I read books every day.');
    await button(page, 'Hỏi trợ lý').click();
    await page.getByLabel('Câu hỏi cho trợ lý', { exact: true }).fill('How do I start?');
    await button(page, 'Nhận góp ý bản nháp').click();
    await page.getByText('Fixture answer for the learner.', { exact: true }).waitFor();
    let gradedSubmission;
    await page.route('**/api/study/lessons/english-first-steps-4/attempts', async route => {
      if (!gradedSubmission) return route.continue();
      const response = await route.fetch();
      const payload = await response.json();
      payload.data = payload.data.map(item => item.id === gradedSubmission.id ? gradedSubmission : item);
      return route.fulfill({ response, json: payload });
    });
    await page.route('**/api/study/attempts/*/feedback', async route => {
      const id = new URL(route.request().url()).pathname.split('/').at(-2);
      const history = await route.fetch({
        url: new URL('/api/study/lessons/english-first-steps-4/attempts', base).href,
        method: 'GET',
        postData: undefined,
      });
      const submitted = (await history.json()).data.find(item => item.id === id);
      assert.equal(submitted.state, 'SUBMITTED');
      gradedSubmission = { ...submitted, state: 'COMPLETED', score: 80,
        feedback: { score: 80, strengths: ['Clear idea'], improvements: [], criteria: [], segments: [] } };
      return route.fulfill({ json: { success: true, data: gradedSubmission } });
    });
    await page.route('**/api/writing-submissions/*/ai/**', (route) => {
      const action = new URL(route.request().url()).pathname.split('/').at(-1);
      if (action === 'band-estimate')
        return route.fulfill({
          json: {
            success: true,
            data: {
              overallBand: 6.5,
              cefrLevel: 'B2',
              rationale: 'Fixture band rationale.',
              confidence: 'medium',
            },
          },
        });
      if (action === 'generate-practice')
        return route.fulfill({
          json: {
            success: true,
            data: {
              questions: [
                {
                  prompt: 'Pick the correct spelling.',
                  options: ['books', 'bookss'],
                  answer: 0,
                  explanation: 'Use books.',
                },
              ],
            },
          },
        });
      if (action === 'create-flashcards')
        return route.fulfill({
          json: {
            success: true,
            data: {
              cards: [{ front: 'books', back: 'sách' }],
            },
          },
        });
      return route.continue();
    });
    await button(page, 'Nộp bài').click();
    await page.getByText('Đã nộp bài. Bạn có thể xem lại trong lịch sử.', { exact: true }).first().waitFor();
    await page.goto(new URL('/study/content/writing/english-first-steps-4/result', base).href);
    await button(page, 'Chấm và nhận phản hồi AI').click();
    await button(page, 'Ước lượng band').click();
    await page.getByText('Fixture band rationale.', { exact: true }).waitFor();
    await button(page, 'Sinh bài luyện').click();
    await button(page, 'books').click();
    await button(page, 'Xem điểm bài luyện').click();
    await page.getByRole('heading', { name: '100/100 · 1/1 câu đúng' }).waitFor();
    await button(page, 'Tạo Flashcard từ bài viết').click();
    await page.getByText('books · sách', { exact: true }).waitFor();
    console.log('PASS: related Listening navigation and Writing prep/draft tools with simulated OpenAI');
  } finally {
    await context.close();
  }
}

async function verifyPlacement() {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['microphone'] });
  try {
    const page = await context.newPage();
    await register(page, 'placement');
    const exam = page.waitForResponse(r => new URL(r.url()).pathname === '/api/placement' && r.ok());
    await button(page, 'Làm bài kiểm tra đầu vào').click();
    const { questions } = (await (await exam).json()).data;
    await button(page, 'Bắt đầu kiểm tra').click();
    await button(page, questions[0].options[0]).click();
    await button(page, 'Quay lại').click();
    await button(page, 'Tiếp tục bài đang làm').click();
    assert.ok(await button(page, 'Tiếp tục').isDisabled());
    for (let index = 0; index < questions.length; index += 3) {
      if (index === 3) {
        await page.reload();
        await button(page, 'Tiếp tục bài đang làm').click();
      }
      if (questions[index].audioUrl) {
        await button(page, 'Phát âm thanh').click();
        await button(page, 'Tạm dừng').waitFor();
      }
      for (const question of questions.slice(index, index + 3)) await button(page, question.options[0]).click();
      await button(page, 'Tiếp tục').click();
    }
    await page.getByLabel('Bài viết của bạn', { exact: true }).fill('Hello, I am new here. I would like a quieter place to read after class.');
    await button(page, 'Tiếp tục sang phần Nói').click();
    await button(page, 'Nộp trước, bổ sung phần Nói sau').click();
    await page.getByText('Chưa nộp', { exact: true }).waitFor();
    await button(page, 'Bổ sung phần Nói').click();
    await button(page, 'Bắt đầu ghi âm').click();
    await page.getByText(/Đang ghi 0:0[1-9]/).waitFor();
    await button(page, 'Dừng ghi âm').click();
    await button(page, 'Nghe bản ghi mới').waitFor();
    await button(page, 'Gửi bài nói').click();
    await page.getByText('Chờ giáo viên', { exact: true }).nth(1).waitFor();
    await page.reload();
    await page.getByText('Chờ giáo viên', { exact: true }).nth(1).waitFor();
    await button(page, 'Tiếp tục thiết lập tài khoản').click();
    for (let step = 1; step < 7; step++) await button(page, 'Tiếp tục').click();
    await button(page, 'Hoàn tất thiết lập').click();
    await button(page, 'Vào trang chủ').click();
    await button(page, 'Vào bài học').waitFor();
    console.log('PASS: placement from registration, saved choices, playable Listening, deferred Speaking, microphone submission and personalized Home');
  } finally {
    await context.close();
  }
}

async function verifyPhoneFlows() {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    permissions: ['microphone'],
  });
  try {
    const page = await context.newPage();
    const email = await register(page);
    await page.goto(new URL('/study/exam', base).href);
    await page
      .getByRole('button', { name: /SAT.*4/i })
      .first()
      .click();
    await button(page, 'Start exam').click();
    const first = page.getByRole('radio', { name: 'Module 1 · Question 1, A', exact: true });
    await first.click();
    await page.waitForFunction(() => document.querySelector('[role="radio"][aria-checked="true"]'));
    await page.getByRole('tab', { name: 'Module 2' }).click();
    await page.getByRole('radio', { name: 'Module 2 · Question 1, B', exact: true }).click();
    await page.getByText('2 of 66 answered', { exact: true }).waitFor();
    await button(page, 'Submit exam').click();
    await button(page, 'Submit now').click();
    await page.getByText(/^[0-9]+ \/ 66$/).waitFor();
    await button(page, 'View exam history').click();
    await page.getByRole('button', { name: /SAT Practice Test 4/i }).waitFor();

    await page.route('**/api/learn/ai/capabilities', route => route.fulfill({ json: { success: true, data: { available: false, provider: null } } }));
    await page.goto(new URL('/practice/english-first-steps-3', base).href);
    const playbackErrors = [];
    page.on('pageerror', error => playbackErrors.push(error.message));
    const writes = [];
    page.on('request', request => {
      if (request.method() === 'POST' && /\/api\/study\/(audio|lessons\/[^/]+\/submission)$/.test(new URL(request.url()).pathname)) {
        writes.push(request);
      }
    });
    // Deny once and then restore the fake Chromium microphone.
    await page.evaluate(() => {
      const devices = navigator.mediaDevices;
      const original = devices.getUserMedia.bind(devices);
      devices.getUserMedia = async constraints => {
        devices.getUserMedia = original;
        throw new DOMException('Test denial', 'NotAllowedError');
      };
    });
    await button(page, 'Bắt đầu ghi âm').click();
    await page.getByText(/Hãy cho phép microphone/).first().waitFor();
    assert.equal(writes.length, 0);
    for (const label of ['Bắt đầu ghi âm', 'Ghi lại']) {
      await button(page, label).click();
      await page.getByText(/Đang ghi 0:0[1-9]/).waitFor();
      await button(page, 'Dừng ghi âm').click();
      await button(page, 'Nghe bản ghi mới').waitFor();
      for (let i = 0; i < 3; i++) {
        await button(page, 'Nghe bản ghi mới').click();
        await button(page, 'Tạm dừng bản ghi').click();
      }
      await button(page, 'Nghe bản ghi mới').waitFor();
    }
    assert.deepEqual(playbackErrors, []);
    assert.equal(writes.length, 0);
    const speakingId = submittedId(page);
    await button(page, 'Nộp bài').click();
    await page.getByText('Đã nộp bài. Bạn có thể xem lại trong lịch sử.', { exact: true }).first().waitFor();
    assert.equal(writes.length, 2);
    assert.ok(writes[0].url().endsWith('/study/audio'));
    assert.ok(writes[1].url().endsWith('/submission'));
    await page.reload();
    await button(page, 'Xem bài làm').click();
    await button(page, 'Phát âm thanh').waitFor();
    await verifyReview({ browser, page, email, skill: 'Speaking', id: await speakingId });
    console.log('PASS: phone viewport, both SAT modules, raw score, history and persisted microphone upload');
  } finally {
    await context.close();
  }
}

async function checkWritingLayout(page, theme) {
  await page.goto(new URL('/practice/english-first-steps-4', base).href);
  await page.getByLabel('Bài viết của bạn', { exact: true }).waitFor();
  for (const [width, height] of [[390, 844], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    const buttonBox = await button(page, 'Nộp bài').boundingBox();
    assert.ok(buttonBox && buttonBox.width > 0 && buttonBox.x >= 0 && buttonBox.x + buttonBox.width <= width);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    if (process.env.CAPTURE_LAYOUT === '1') {
      await page.screenshot({ path: `artifacts/writing-${theme}-${width}.png` });
    }
  }
  await page.setViewportSize({ width: 375, height: 812 });
}

async function verifyRecovery() {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const go = path => page.goto(new URL(path, base).href);
    const input = name => page.getByLabel(name, { exact: true });
    const click = name => button(page, name).click();
    await go('/login');
    await input('Email').press('Enter');
    await page.getByText('Nhập email và mật khẩu để tiếp tục nhé.').waitFor();
    await page.getByRole('link', { name: 'Quên mật khẩu?' }).press('Enter');
    await input('Email đã đăng ký').fill('invalid');
    await input('Email đã đăng ký').press('Enter');
    await page.getByText('Bạn nhập email hợp lệ nhé.').waitFor();
    await register(page);
    await checkWritingLayout(page, 'light');

    await go('/settings');
    assert.equal(await input('Tên hiển thị').inputValue(), 'Web Regression');
    await click('20 phút');
    await click('Lưu hồ sơ');
    await page.getByText('Đã lưu hồ sơ.').waitFor();
    await go('/settings?section=theme');
    await click('Tối');
    const patch = page.waitForRequest(r => r.method() === 'PATCH' && r.url().endsWith('/account/profile'));
    await click('Lưu hồ sơ');
    assert.deepEqual((await patch).postDataJSON(), { appearance: 'dark' });
    await page.getByText('Đã lưu hồ sơ.').waitFor();
    await click('Quay lại');
    await page.waitForURL('**/profile');
    await click('Delete account');
    await click('Hủy');
    await page.waitForURL('**/profile');
    await go('/onboarding?page=5');
    await page.getByRole('radio', { name: '20 phút', checked: true }).waitFor();

    await go('/practice/assessments');
    await click('Chọn bài luyện');
    await page.waitForURL('**/study/tools');
    await go('/study/exam');
    await page.route('**/api/exams/history', route => route.abort(), { times: 1 });
    await click('Completed');
    await button(page, 'Thử lại').waitFor();
    assert.equal(await page.getByText('No matching exams.').count(), 0);
    await click('Thử lại');
    await page.getByText('No matching exams.').waitFor();

    await checkWritingLayout(page, 'dark');
    const draft = 'My writing must survive a lost connection and a session refresh.';
    await input('Bài viết của bạn').fill(draft);
    const savePath = '**/api/study/lessons/english-first-steps-4/submission';
    await page.route(savePath, route => route.abort(), { times: 1 });
    await click('Lưu bản nháp');
    await page.getByText(/Chưa kết nối được máy chủ/).first().waitFor();
    assert.equal(await input('Bài viết của bạn').inputValue(), draft);
    await page.route(savePath, route => route.fulfill({ status: 401, json: {} }), { times: 1 });
    await click('Lưu bản nháp');
    await page.getByText('Đã lưu bản nháp.').first().waitFor();
    assert.equal(await input('Bài viết của bạn').inputValue(), draft);
    await page.reload();
    await click('Tiếp tục bản nháp');
    assert.equal(await input('Bài viết của bạn').inputValue(), draft);

    await go('/flashcards?action=create');
    await input('Tên bộ thẻ').fill('Private list');
    await click('Tạo bộ thẻ');
    await input('Mặt trước').fill('tree');
    await input('Mặt sau').fill('cây');
    await click('Thêm thẻ');
    await click('Xóa thẻ');
    await click('Giữ thẻ');
    await page.getByText('tree · cây', { exact: true }).waitFor();
    await go('/flashcards');
    await click('Explore');
    await input('Tìm bộ thẻ công khai').fill(randomUUID());
    await click('Tìm kiếm');
    await page.getByText('Chưa tìm thấy bộ thẻ.').waitFor();
    await click('My Lists');
    await page.getByText('Private list · 1 thẻ').waitFor();
    await click('Practice');
    await click('Private list');
    await click('Start Practice');
    await click('Show answer');
    await click('again');
    await click('Show answer');
    await click('good');
    await page.getByText('1 card reviewed').waitFor();
    assert.deepEqual(errors, []);
    console.log('PASS: keyboard auth, profile restoration, back and cancel, retry, draft recovery and flashcard review');
  } finally {
    await context.close();
  }
}

try {
  await verifyRecovery();
  await verifyPlacement();
  await verifyLogout();
  await verifyLevelSearch();
  await verifyLearning();
  await verifyPhoneFlows();
  await verifyNavigation();
  await verifyWritingAndListeningTools();
} finally {
  await browser.close();
}
