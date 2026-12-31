import type { SaleDto } from '../src/interfaces/http/responses';
import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createApp } from '../src/main';
import { DataSource } from 'typeorm';
import { seed } from '../src/infrastructure/postgres/demo';

type Product = { id: string; name: string; listings: { id: string; marketplace: string }[] };
type Report = {
  summary: {
    revenue: number;
    profit: number;
    cost: number;
    expenseTotal: number;
    salesWithoutExpenses: number;
    marginPercent: number | null;
  };
  sales: { id: string; cost: number; allocations: { totalCost: number }[] }[];
  inventory: { productId: string; quantity: number; value: number }[];
};

test('EXPIM • продажи, отложенные расходы, FIFO, конкурентные запросы и повторы', async (t) => {
  const { DATABASE_URL } = process.env;
  assert.ok(DATABASE_URL && new URL(DATABASE_URL).pathname === '/expim_e2e');
  assert.equal(new URL(DATABASE_URL).hostname, '127.0.0.1');
  const app = await createApp();
  t.after(() => app.close());
  const db = app.get(DataSource);
  assert.deepEqual(
    await db.query('SELECT tablename FROM pg_tables WHERE schemaname = current_schema()'),
    [],
    'Нужна новая пустая БД',
  );
  await db.runMigrations();
  await seed(db, 'sales');
  await app.listen(0, '127.0.0.1');
  const base = await app.getUrl();
  async function get<T>(path: string): Promise<T> {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    return response.json() as Promise<T>;
  }
  async function post(path: string, data: object) {
    return fetch(base + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  }
  const report = (query = '') => get<Report>('/analytics' + query);
  const api = await get<{
    paths: Record<
      string,
      { post?: { responses: Record<string, { content?: Record<string, { schema: { $ref: string } }> }> } }
    >;
  }>('/docs-json');
  for (const route of ['/sales', '/receipts', '/analytics', '/inventory', '/products'])
    assert.ok(api.paths[route]);
  for (const route of ['/receipts', '/sales', '/sales/{saleId}/expenses']) {
    assert.equal(
      api.paths[route].post?.responses['201'].content?.['application/json'].schema.$ref,
      '#/components/schemas/Identifier',
    );
  }
  const products = await get<Product[]>('/products');
  const a = products.find((p) => p.name === 'Товар А')!;
  const listingId = a.listings.find((l) => l.marketplace === 'OZON')!.id;
  const before = await report();
  assert.equal(before.summary.profit, 290000);
  assert.equal(before.summary.salesWithoutExpenses, 3);

  // Replay the same marketplace batch to verify that its costs are counted once.
  for (let attempt = 0; attempt < 2; attempt++) {
    await seed(db, 'expenses');
  }
  const { summary, inventory, sales } = await report();
  assert.deepEqual(
    [summary.revenue, summary.cost, summary.expenseTotal, summary.profit],
    [690000, 400000, 129000, 161000],
  );
  assert.equal(summary.marginPercent?.toFixed(2), '23.33');
  assert.equal(
    inventory.reduce((n, item) => n + item.value, 0),
    280000,
  );
  assert.deepEqual(
    sales.find((s) => s.allocations.length === 2)?.allocations.map((lot) => lot.totalCost),
    [80000, 100000],
  );
  const wb = await report('?from=2026-12-06&to=2026-12-06&marketplace=WB');
  assert.equal(wb.summary.cost, 100000);
  assert.equal(wb.summary.profit, 20000);
  assert.equal(
    wb.inventory.reduce((n, item) => n + item.value, 0),
    400000,
  );
  assert.equal((await report('?to=2026-12-04')).summary.marginPercent, null);
  const hugeCost = {
    id: randomUUID(),
    productId: a.id,
    quantity: 1,
    unitCost: Number.MAX_SAFE_INTEGER,
    date: '2026-12-10',
  };
  assert.equal((await post('/receipts', hugeCost)).status, 400);
  const hugeFee = { id: randomUUID(), category: 'COMMISSION', amount: Number.MAX_SAFE_INTEGER };
  assert.equal((await post('/sales/' + sales[0].id + '/expenses', hugeFee)).status, 400);
  assert.deepEqual((await report()).summary, summary);
  const sale = { id: randomUUID(), date: '2026-12-04', listingId, quantity: 2, unitPrice: 150000 };
  assert.equal((await post('/sales', { ...sale, quantity: 0 })).status, 400);
  const rejected = await post('/sales', sale);
  assert.equal(rejected.status, 409);
  const error = (await rejected.json()) as { code: string; date: string; missing: number; message: string };
  assert.deepEqual([error.code, error.date, error.missing], ['STOCK_DEFICIT', '2026-12-06', 1]);
  assert.match(error.message, /задним числом/);
  assert.equal((await report()).sales.length, 3);

  const receipt = { id: randomUUID(), date: sale.date, productId: a.id, quantity: 1, unitCost: 93000 };
  const repeats = await Promise.all([post('/receipts', receipt), post('/receipts', receipt)]);
  assert.deepEqual(
    repeats.map((r) => r.status),
    [201, 201],
  );
  assert.equal((await post('/receipts', { ...receipt, unitCost: 1 })).status, 409);
  const race = await Promise.all([post('/sales', sale), post('/sales', { ...sale, id: randomUUID() })]);
  assert.deepEqual(race.map((r) => r.status).sort(), [201, 409]);
  const winner = (await race.find((r) => r.ok)!.json()) as { id: string };
  assert.equal((await post('/sales', { ...sale, id: winner.id })).status, 201);
  assert.equal((await post('/sales', { ...sale, id: winner.id, quantity: 1 })).status, 409);
  const after = await report();
  assert.equal(after.sales.length, 4);
  assert.equal(after.inventory.find((i) => i.productId === a.id)?.quantity ?? 0, 0);
  assert.equal(after.summary.cost, 593000);
  await t.test('Начисление площадки до ручного ввода, отдельные расходы и защита подтверждения', async () => {
    const saleId = sales.find((s) => s.allocations.length === 2)!.id;
    const url = '/sales/' + saleId + '/expenses';
    const current = async () => (await get<SaleDto[]>('/sales')).find((s) => s.id === saleId)!;
    const initial = await current();
    assert.equal(initial.expenseStatus, 'CONFIRMED');
    const manual = { id: randomUUID(), amount: 30000, category: 'COMMISSION' };
    const stale = { expenseIds: initial.expenses.map((e) => e.id) };
    assert.equal((await post(url, manual)).status, 201);
    const conflict = await current();
    const row = conflict.expenses.find((e) => e.id === manual.id)!;
    assert.deepEqual(
      [conflict.expenseStatus, conflict.expensesToReview, conflict.expenseTotal, row.source, row.state],
      ['PARTIAL', 1, 55000, 'MANUAL', 'REVIEW'],
    );
    const snapshot = { expenseIds: conflict.expenses.map((e) => e.id) };
    assert.equal((await post(url + '/confirm', snapshot)).status, 409);
    const resolve = url + '/' + row.id + '/resolve';
    const decision = { matchedExpenseId: row.matchedExpenseId, decision: 'SEPARATE' };
    assert.equal((await post(resolve, { ...decision, matchedExpenseId: randomUUID() })).status, 409);
    const pair = await Promise.all([post(resolve, decision), post(resolve, decision)]);
    assert.deepEqual(
      pair.map((r) => r.status),
      [201, 201],
    );
    assert.equal((await post(resolve, { ...decision, decision: 'DUPLICATE' })).status, 409);
    assert.equal((await post(url + '/confirm', stale)).status, 409);
    assert.equal((await post(url + '/confirm', snapshot)).status, 201);
    assert.equal((await post(url, manual)).status, 201);
    await seed(db, 'seed');
    const counted = await current();
    assert.deepEqual(
      [counted.expenseStatus, counted.expenseTotal, counted.expenses.length],
      ['CONFIRMED', 85000, 4],
    );
    const next = { ...manual, id: randomUUID(), amount: 1234 };
    assert.equal((await post(url, next)).status, 201);
    assert.equal((await post(url + '/confirm', snapshot)).status, 409);
    assert.equal((await current()).expenseStatus, 'PARTIAL');
  });
});
