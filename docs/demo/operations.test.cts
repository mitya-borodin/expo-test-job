// Run from the repository root with Node 24 and a fresh local expim_video database.
type Locator = import('playwright').Locator;
type Report = import('../../apps/frontend/src/context/api/generated/client').ReportDto;
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createRequire } = require('node:module');
const { chromium }: typeof import('playwright') = require('playwright');
const backend = createRequire(path.resolve('apps/backend/package.json'));
const { createApp } = backend('./dist/src/main.js');
const { seed } = backend('./dist/src/infrastructure/postgres/demo.js');
const { DataSource } = backend('typeorm');

test('EXPIM • операции через браузер', async (t: import('node:test').TestContext) => {
  const dbUrl = new URL(process.env.DATABASE_URL || '');
  assert.equal(dbUrl.hostname, '127.0.0.1');
  assert.equal(dbUrl.pathname, '/expim_video');
  assert.equal(dbUrl.search, '');
  const site = new URL(process.env.EXPIM_SITE || 'http://127.0.0.1:3281');
  assert.equal(site.hostname, '127.0.0.1');
  assert.equal(site.protocol, 'http:');
  const app = await createApp();
  t.after(() => app.close());
  const db = app.get(DataSource);
  assert.deepEqual(await db.query('SELECT tablename FROM pg_tables WHERE schemaname = current_schema()'), []);
  await db.runMigrations();
  await seed(db, 'sales');
  await app.listen(0, '127.0.0.1');
  const api = await app.getUrl();
  const report = async (): Promise<Report> => {
    const response = await fetch(api + '/analytics');
    assert.equal(response.status, 200);
    return response.json() as Promise<Report>;
  };
  async function saleById(id: string) {
    const selected = (await report()).sales.find((s) => s.id === id);
    assert.ok(selected, 'Продажа отсутствует в отчёте');
    return selected!;
  }
  const recording = Boolean(process.env.VIDEO_DIR);
  const browser = await chromium.launch();
  const size = { width: 1920, height: 1080 };
  const context = await browser.newContext({
    viewport: size,
    locale: 'ru-RU',
    serviceWorkers: 'block',
    recordVideo: process.env.VIDEO_DIR ? { dir: process.env.VIDEO_DIR, size } : undefined,
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  // Headless Chromium omits the native pointer. Only draw over real pointer events.
  if (recording)
    await page.addInitScript(() => {
      const cursor = document.createElement('span');
      cursor.style.cssText =
        'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;will-change:transform;filter:drop-shadow(0 1px 3px #00163566)';
      cursor.innerHTML =
        '<svg width="35" height="43" viewBox="0 0 35 43" aria-hidden="true"><path fill="#102342" stroke="white" stroke-width="2.4" stroke-linejoin="round" d="M2 2L3 35L12 26L19 41L26 38L19 23L32 23Z"/></svg>';
      document.addEventListener(
        'pointermove',
        (e) => {
          if (!cursor.isConnected) document.body.appendChild(cursor);
          cursor.style.transform = 'translate3d(' + (e.clientX - 2) + 'px,' + (e.clientY - 2) + 'px,0)';
        },
        true,
      );
      document.addEventListener(
        'pointerdown',
        (e) => {
          const ring = document.createElement('span');
          ring.style.cssText =
            'position:fixed;z-index:99999;pointer-events:none;border:4px solid #096bff;border-radius:50%;width:44px;height:44px;background:#67aaff38';
          ring.style.left = e.clientX - 22 + 'px';
          ring.style.top = e.clientY - 22 + 'px';
          document.body.appendChild(ring);
          ring.animate([{ transform: 'scale(.42)' }, { transform: 'scale(1.5)', opacity: 0 }], 520).onfinish =
            () => ring.remove();
        },
        true,
      );
    });
  t.after(async () => {
    await context.close();
    const video = page.video();
    if (video) console.log(await video.path());
    await browser.close();
  });
  // Replace the Next /api rewrite with the isolated Nest address. No fixture responses.
  let loseReply = false,
    failCheck = false,
    interruptBeforeCommit = false;
  const expenseWrites: object[] = [];
  await context.route('**/*', async (route: import('playwright').Route) => {
    const url = new URL(route.request().url());
    if (url.origin !== site.origin) return route.abort();
    if (!url.pathname.startsWith('/api/')) return route.continue();
    const expense = url.pathname.endsWith('/expenses') && route.request().method() === 'POST';
    if (expense) expenseWrites.push(route.request().postDataJSON());
    if (expense && interruptBeforeCommit) {
      interruptBeforeCommit = false;
      return route.abort();
    }
    if (failCheck && url.pathname === '/api/sales') {
      failCheck = false;
      return route.abort();
    }
    const response = await route.fetch({ url: api + url.pathname.slice(4) + url.search, maxRedirects: 0 });
    if (expense && loseReply && response.status() === 201) {
      loseReply = false;
      failCheck = true;
      return route.abort();
    }
    return route.fulfill({ response });
  });
  page.setDefaultTimeout(13000);
  const pause = async (ms = 2000) => {
    if (recording) await page.waitForTimeout(ms);
  };
  let pointer = { x: 820, y: 145 };
  async function move(target: Locator) {
    if (!recording) return;
    await target.waitFor();
    await pause(270); // let drawers and menus settle before computing the path
    const scrolling = await target.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      let top = 0,
        bottom = innerHeight;
      for (let parent = el.parentElement; parent; parent = parent.parentElement) {
        if (!/auto|scroll/.test(getComputedStyle(parent).overflowY)) continue;
        const bounds = parent.getBoundingClientRect();
        top = Math.max(top, bounds.top);
        bottom = Math.min(bottom, bounds.bottom);
      }
      if (rect.top >= top && rect.bottom <= bottom) return false;
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return true;
    });
    if (scrolling) await pause(750);
    const box = await target.boundingBox();
    if (!box) throw new Error('Цель перемещения курсора не видна');
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    const dx = x - pointer.x,
      dy = y - pointer.y;
    const duration = Math.min(1050, 340 + Math.hypot(dx, dy) * 0.45);
    const start = performance.now();
    for (;;) {
      const t = Math.min(1, (performance.now() - start) / duration);
      const k = t * t * (3 - 2 * t);
      await page.mouse.move(pointer.x + dx * k, pointer.y + dy * k);
      if (t === 1) break;
      await pause(12);
    }
    pointer = { x, y };
    await pause(230);
  }
  async function click(target: Locator) {
    await move(target);
    await target.click();
  }
  async function reload() {
    await page.reload();
    if (recording) await page.mouse.move(pointer.x, pointer.y);
  }
  async function closeDetails() {
    if (recording) await click(page.locator('.ant-drawer-close:visible').first());
    else await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
  }
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const text = (value: string) => page.getByText(value, { exact: true }).first().waitFor();
  const navigate = async (name: string) => {
    await click(page.getByRole('link', { name, exact: true }));
    await page.getByRole('heading', { name, level: 1, exact: true }).waitFor();
  };
  async function save(form: string, endpoint: string, status: number) {
    const pending = page.waitForResponse(
      (response: import('playwright').Response) =>
        response.request().method() === 'POST' && response.url().endsWith('/api/' + endpoint),
    );
    const submit = page.locator('button[form="' + form + '"]');
    await click(submit);
    const response = await pending;
    assert.equal(response.status(), status);
    return response.json();
  }

  const salePanel = (id: string) => page.locator('[data-sale-id="' + id + '"]');
  async function confirmExpenses(id: string) {
    const panel = salePanel(id);
    await page.getByRole('dialog').getByText('Расходы частичные', { exact: true }).waitFor();
    await click(panel.getByRole('button', { name: 'Подтвердить расходы', exact: true }));
    await page.getByRole('dialog').getByText('Расходы подтверждены', { exact: true }).waitFor();
    assert.equal(await panel.getAttribute('data-status'), 'CONFIRMED');
    assert.equal((await saleById(id)).expenseStatus, 'CONFIRMED');
    await pause(1900);
  }
  await t.test('Позднее начисление площадки и ручная комиссия сверяются без двойного учёта', async () => {
    await page.goto(site.href);
    await text('2 900 ₽');
    await text('Прибыль предварительная. Расходы по трём продажам ещё не поступили.');
    if (recording) await page.mouse.move(pointer.x, pointer.y);
    await pause(3000);
    await navigate('Продажи');
    await text('2 900 ₽');
    const original = (await report()).sales.find((s) => s.date === '2026-12-05')!;
    const panel = salePanel(original.id);
    assert.equal(original.expenseStatus, 'WAITING');
    await click(button('05.12.2026'));
    await text('Расходы ожидаются');
    await pause(2200);
    await expenseForm('Комиссия', '300');
    const manualId = await saveExpense(original.id, 'COMMISSION', 30000);
    await page.getByRole('dialog').getByText('Расходы частичные', { exact: true }).waitFor();
    const partial = await saleById(original.id);
    assert.deepEqual([partial.expenseStatus, partial.profit], ['PARTIAL', 90000]);
    await pause(2200);
    await seed(db, 'expenses');
    const manual = panel.locator('[data-expense-id="' + manualId + '"]');
    await panel.locator('[data-state="REVIEW"]').waitFor();
    assert.equal(await manual.getAttribute('data-state'), 'REVIEW');
    const review = await report();
    assert.deepEqual([review.summary.expensesToReview, review.summary.profit], [1, 161000]);
    await text('Выручка · 2 × 1 500 ₽');
    await move(button('Один расход'));
    await pause(3100);
    await button('Один расход').click();
    await panel.locator('[data-state="DUPLICATE"]').waitFor();
    assert.equal(await manual.getAttribute('data-state'), 'DUPLICATE');
    const resolved = await saleById(original.id);
    assert.deepEqual([resolved.expenseTotal, resolved.profit, resolved.expensesToReview], [55000, 65000, 0]);
    await pause(1700);
    await confirmExpenses(original.id);
    await closeDetails();
    await navigate('Обзор');
    await text('1 610 ₽');
    await text('2 800 ₽');
    assert.equal((await report()).summary.expenseTotal, 129000);
    assert.equal(expenseWrites.length, 1);
    const sql = require('node:fs').readFileSync(path.resolve('docs/sql/report.sql'), 'utf8');
    const [history, markets, stock] = sql.split(';').filter((q: string) => q.trim());
    assert.equal((await db.query(history)).length, 3);
    const fees = await db.query(markets);
    assert.deepEqual(
      fees.map((row: Record<string, string>) => [
        row.marketplace,
        Number(row.revenue_rub),
        Number(row.fees_rub),
        Number(row.fees_pct),
      ]),
      [
        ['OZON', 5400, 990, 18.33],
        ['WB', 1500, 300, 20],
      ],
    );
    assert.deepEqual(
      (await db.query(stock)).map((row: Record<string, string>) => [
        Number(row.remaining),
        Number(row.value_rub),
      ]),
      [
        [0, 0],
        [1, 1000],
        [3, 1800],
      ],
    );
    await pause(2400);
    await click(button('Товар А'));
    await text('Списание по FIFO');
    await text('1 × 800 ₽');
    await text('1 × 1 000 ₽');
    await pause(2900);
    await closeDetails();
  });
  await t.test('Фильтр площадки и дня сохраняет общий FIFO. Поступления и партии', async () => {
    const market = page.getByRole('combobox', { name: 'Площадка', exact: true });
    await click(page.locator('.ant-select').filter({ has: market }));
    await click(page.locator('.ant-select-item-option-content').getByText('Wildberries', { exact: true }));
    await text('200 ₽');
    await pause(1200);
    await click(page.getByPlaceholder('Начальная дата'));
    for (let i = 0; i < 2; i++) await click(page.locator('[title="2026-12-06"]').first());
    await text('4 000 ₽');
    await page.locator('.summary').getByText('1 000 ₽', { exact: true }).waitFor();
    await pause();
    await reload();
    await text('1 610 ₽');
    await navigate('Поступления');
    await text('6 800 ₽');
    await text('9 шт.');
    await pause();
    await navigate('Остатки');
    await click(button('Партии · Товар А'));
    await text('0 из 1');
    await text('1 из 3');
    await text('2 800 ₽');
    await pause(2100);
  });
  let saleId = '';
  await t.test('Дефицит, поступление и повтор продажи с проверкой после перезагрузки', async () => {
    await seed(db, 'seed');
    const replay = await report();
    assert.deepEqual(
      [
        replay.sales.length,
        replay.summary.profit,
        replay.summary.expensesToReview,
        replay.summary.salesWithPartialExpenses,
      ],
      [3, 161000, 0, 0],
    );
    await navigate('Продажи');
    await text('1 610 ₽');
    await pause();
    await click(page.getByRole('button', { name: /Добавить/ }).first());
    await pause(600);
    await click(page.getByText('Новая продажа', { exact: true }));
    await page.locator('#sale').waitFor();
    await pause();
    const rejection = await save('sale', 'sales', 409);
    assert.deepEqual([rejection.code, rejection.date, rejection.missing], ['STOCK_DEFICIT', '2026-12-06', 1]);
    await text('Продажа не сохранена');
    assert.equal((await report()).sales.length, 3);
    await pause(3500);
    await click(button('Добавить поступление'));
    await page.locator('#receipt').waitFor();
    await text('930 ₽');
    await pause(2300);
    await save('receipt', 'receipts', 201);
    await page.locator('#receipt').waitFor({ state: 'hidden' });
    await page.locator('#sale').waitFor();
    await pause(1800);
    saleId = (await save('sale', 'sales', 201)).id;
    await text('2 680 ₽');
    await pause(2600);
    await navigate('Обзор');
    await text('2 680 ₽');
    await pause(2400);
    await reload();
    await text('2 680 ₽');
    await text('9 900 ₽');
    await text('5 930 ₽');
    const { summary, sales } = await report();
    assert.deepEqual(
      [sales.length, summary.revenue, summary.cost, summary.profit],
      [4, 990000, 593000, 268000],
    );
    await pause(2900);
  });

  async function expenseForm(category: string, value: string) {
    await click(button('Добавить расход'));
    await text('Новый расход');
    if (category !== 'Комиссия') {
      const categoryInput = page.locator('#expense_category');
      if (recording) await click(page.locator('.ant-select').filter({ has: categoryInput }));
      else await categoryInput.press('ArrowDown');
      await click(
        page.locator('.ant-select-item-option-content:visible').getByText(category, { exact: true }),
      );
    }
    const input = page.locator('#expense_amount');
    await click(input);
    await input.pressSequentially(value, { delay: recording ? 205 : 0 });
    await pause(1100);
  }
  async function saveExpense(id: string, category: string, amount: number) {
    const pending = page.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith('/sales/' + id + '/expenses'),
    );
    await click(button('Сохранить'));
    const response = await pending;
    assert.equal(response.status(), 201);
    const request = response.request().postDataJSON();
    assert.equal(request.category, category);
    assert.equal(request.amount, amount);
    assert.equal((await response.json()).id, request.id);
    await page.locator('#expense_amount').waitFor({ state: 'hidden' });
    return request.id as string;
  }
  const visibleProfit = (amount: string) =>
    page.locator('[role="dialog"] strong').filter({ hasText: amount }).first().waitFor();
  await t.test('Комиссия, логистика и реклама пересчитывают открытую продажу и итог', async () => {
    await navigate('Продажи');
    await click(button('04.12.2026'));
    await text('Расходы ожидаются');
    await visibleProfit('1 200 ₽');
    await pause();
    for (const [label, code, value, profit] of [
      ['Комиссия', 'COMMISSION', '300', '900 ₽'],
      ['Логистика', 'LOGISTICS', '100', '800 ₽'],
      ['Реклама', 'ADVERTISING', '150', '650 ₽'],
    ]) {
      await expenseForm(label, value);
      await saveExpense(saleId, code, Number(value) * 100);
      await visibleProfit(profit);
      assert.equal((await saleById(saleId)).expenseStatus, 'PARTIAL');
      await pause(1450);
    }
    assert.equal(expenseWrites.length, 4);
    await confirmExpenses(saleId);
    await closeDetails();
    await navigate('Обзор');
    await text('2 130 ₽');
    await pause(1700);
    await reload();
    await text('2 130 ₽');
    await text('1 840 ₽');
    assert.match(await page.locator('.summary').innerText(), /21,52%/);
    const { summary } = await report();
    assert.deepEqual([summary.salesWithPartialExpenses, summary.expensesToReview], [0, 0]);
    assert.deepEqual(
      [summary.revenue, summary.cost, summary.expenseTotal, summary.profit, summary.salesWithoutExpenses],
      [990000, 593000, 184000, 213000, 0],
    );
    assert.deepEqual(
      await db.query('SELECT count(*)::int AS n, sum(amount)::int AS total FROM expenses WHERE sale_id=$1', [
        saleId,
      ]),
      [{ n: 3, total: 55000 }],
    );
    await pause(3100);
  });
  // Reproduce network faults only in the full regression run, outside the walkthrough.
  if (!process.env.VIDEO_DIR)
    await t.test('Две одинаковые продажи, копейки и потеря ответа после записи', async () => {
      const original = (await report()).sales.find((s: { date: string }) => s.date === '2026-12-05')!;
      const id = crypto.randomUUID();
      for (const [path, data] of [
        [
          '/receipts',
          {
            id: crypto.randomUUID(),
            date: original.date,
            productId: original.productId,
            quantity: 2,
            unitCost: 100000,
          },
        ],
        [
          '/sales',
          { id, date: original.date, listingId: original.listingId, quantity: 2, unitPrice: 150000 },
        ],
      ] as const) {
        const response = await page.request.post(api + path, { data });
        assert.equal(response.status(), 201);
      }
      await navigate('Продажи');
      await page
        .locator('[data-row-key="' + id + '"]')
        .getByText('05.12.2026')
        .click();
      await text('Расходы ожидаются');
      await expenseForm('Логистика', '-1');
      await button('Сохранить').click();
      await page.getByText(/Введите неотрицательную сумму/).waitFor();
      assert.equal(expenseWrites.length, 4);
      await page.locator('#expense_amount').fill('120,25');
      loseReply = true;
      await button('Сохранить').dblclick();
      await button('Проверить').waitFor();
      assert.equal(expenseWrites.length, 5);
      await button('Проверить').click();
      await page.locator('#expense_amount').waitFor({ state: 'hidden' });
      await text('120,25 ₽');
      await page.reload();
      await page
        .locator('[data-row-key="' + id + '"]')
        .getByText('120,25 ₽', { exact: true })
        .waitFor();
      assert.equal(expenseWrites.length, 5);
      const rows = await db.query(
        "SELECT sale_id, count(*)::int AS n, sum(amount)::int AS total FROM expenses WHERE sale_id IN ($1, $2) AND state='COUNTED' GROUP BY sale_id",
        [id, original.id],
      );
      assert.deepEqual(
        rows.find((r: { sale_id: string }) => r.sale_id === id),
        { sale_id: id, n: 1, total: 12025 },
      );
      assert.deepEqual(
        rows.find((r: { sale_id: string }) => r.sale_id === original.id),
        { sale_id: original.id, n: 3, total: 55000 },
      );
    });
  if (!process.env.VIDEO_DIR)
    await t.test('Из обзора. Отмена и повтор с тем же UUID до записи', async () => {
      await navigate('Обзор');
      await button('Товар Б').click();
      await expenseForm('Реклама', '13,50');
      await button('Отмена').click();
      await page.locator('#expense_amount').waitFor({ state: 'hidden' });
      assert.equal(expenseWrites.length, 5);
      await expenseForm('Реклама', '13,50');
      interruptBeforeCommit = true;
      await button('Сохранить').click();
      await page.locator('#expense_amount').waitFor({ state: 'hidden' });
      await visibleProfit('746,5 ₽');
      await text('13,5 ₽');
      assert.equal(expenseWrites.length, 7);
      assert.deepEqual(expenseWrites[5], expenseWrites[6]);
      const updated = (await report()).sales.find((s: { date: string }) => s.date === '2026-12-07')!;
      assert.equal(updated.expenses.length, 4);
      assert.equal(updated.profit, 74650);
      assert.equal(updated.breakdown.ADVERTISING, 9350);
      assert.equal(updated.expenseStatus, 'PARTIAL');
    });
  assert.deepEqual(errors, []);
});
