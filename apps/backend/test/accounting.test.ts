import { findMatches } from '../src/domain/sales/sale';
import 'reflect-metadata';
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { History } from '../src/application/ports/repositories/accounting';
import { buildReport } from '../src/application/use-cases/get-report';
import { Marketplace } from '../src/domain/catalog/product';
import { calculateFifo, StockDeficit } from '../src/domain/inventory/fifo-calculator';
import { PrecisionError } from '../src/domain/money';
import { catalog, listings, sales, expenses, receipts } from '../src/infrastructure/postgres/demo';

const sample: History[] = [
  {
    product: { ...catalog[0], listings: listings.slice(0, 2) },
    receipts: receipts.slice(0, 2),
    sales: sales.slice(0, 2).map((s) => ({ ...s, expensesConfirmed: true })),
    expenses: expenses.slice(0, 6),
  },
  {
    product: { ...catalog[1], listings: listings.slice(2) },
    receipts: receipts.slice(2),
    sales: sales.slice(2).map((s) => ({ ...s, expensesConfirmed: true })),
    expenses: expenses.slice(6),
  },
];
const item = sample[0];

test('Финансовая сверка за весь период по исходным данным задания', () => {
  const report = buildReport(sample, {});
  assert.deepEqual(report.summary, {
    revenue: 690000,
    cost: 400000,
    profit: 161000,
    expenseTotal: 129000,
    breakdown: { COMMISSION: 69000, LOGISTICS: 27000, ADVERTISING: 33000 },
    marginPercent: (1610 / 6900) * 100,
    expensePercent: (1290 / 6900) * 100,
    salesWithoutExpenses: 0,
    salesWithPartialExpenses: 0,
    expensesToReview: 0,
  });
  assert.deepEqual(
    report.products.map((row) => row.profit),
    [85000, 76000],
  );
  assert.deepEqual(
    report.marketplaces.map((row) => row.expenseTotal),
    [99000, 30000],
  );
  assert.deepEqual(
    report.inventory.map((row) => [row.quantity, row.value]),
    [
      [1, 100000],
      [3, 180000],
    ],
  );
  const firstSale = report.sales.find((row) => row.id === sales[0].id)!;
  assert.deepEqual(
    firstSale.allocations.map((a) => [a.quantity, a.totalCost]),
    [
      [1, 80000],
      [1, 100000],
    ],
  );
});

test('Отбор по площадке и началу периода не меняет FIFO и остатки', () => {
  const { summary, inventory } = buildReport(sample, { from: '2026-12-06', marketplace: Marketplace.WB });
  assert.equal(summary.cost, 100000);
  assert.equal(summary.profit, 20000);
  assert.deepEqual(inventory, buildReport(sample, {}).inventory);
});

test('При отсутствии расходов прибыль предварительная, с их поступлением обновляется', () => {
  const provisional = buildReport(
    sample.map((row) => ({ ...row, expenses: [] })),
    {},
  );
  assert.equal(provisional.summary.salesWithoutExpenses, 3);
  assert.equal(provisional.summary.profit, 290000);
  assert.equal(buildReport(sample, {}).summary.profit, 161000);
});

test('При нулевой выручке доли не определены', () => {
  const { summary } = buildReport(sample, { from: '2026-12-08' });
  assert.equal(summary.marginPercent, null);
  assert.equal(summary.expensePercent, null);
});

test('Продажа задним числом выявляет первый последующий дефицит. Фактическое поступление в день дефицита учитывается до продаж', () => {
  const sale = { ...sales[0], id: 'added-sale', date: '2026-12-04' };
  const operations = [...item.sales, sale];
  assert.throws(
    () => calculateFifo(item.product.id, item.receipts, operations),
    (error: unknown) => error instanceof StockDeficit && error.date === '2026-12-06' && error.missing === 1,
  );
  const added = { ...receipts[0], id: 'added-receipt', date: '2026-12-06' };
  const result = calculateFifo(item.product.id, [...item.receipts, added], operations);
  assert.equal(result.costs.at(-1)?.cost, 80000);
  assert.equal(result.lots.at(-1)?.remaining, 0);
  assert.throws(
    () => calculateFifo(item.product.id, [...item.receipts, { ...added, date: '2026-12-07' }], operations),
    StockDeficit,
  );
});

test('Одинаковые даты сохраняют порядок регистрации внутри каждого типа', () => {
  const date = '2026-12-01';
  const result = calculateFifo(
    item.product.id,
    item.receipts.map((row) => ({ ...row, date })),
    [...item.sales].reverse().map((row) => ({ ...row, date })),
  );
  assert.deepEqual(
    result.costs.map((row) => [row.sale.id, row.cost]),
    [
      [sales[1].id, 80000],
      [sales[0].id, 200000],
    ],
  );
});

test('Суммы за пределами безопасных целых чисел не округляются молча', () => {
  assert.throws(
    () =>
      calculateFifo(
        item.product.id,
        [{ ...receipts[0], quantity: 2, unitCost: Number.MAX_SAFE_INTEGER }],
        [],
      ),
    PrecisionError,
  );
});

test('Одинаковые суммы в одной категории проверяются только между источниками одной продажи', () => {
  const manual = { ...expenses[0], source: 'MANUAL' as const, id: 'manual' };
  const otherSale = { ...manual, id: 'other', saleId: sales[1].id };
  const mixed = [manual, otherSale, ...item.expenses];
  assert.deepEqual(findMatches(mixed), [{ id: manual.id, matchedExpenseId: expenses[0].id }]);
  assert.deepEqual(findMatches([manual, { ...manual, id: 'second' }]), []);
  const review = { ...manual, state: 'REVIEW' as const, matchedExpenseId: expenses[0].id };
  const result = buildReport([{ ...item, expenses: [...item.expenses, review] }], {});
  assert.equal(result.summary.profit, 85000);
  assert.equal(result.summary.expensesToReview, 1);
  assert.equal(result.summary.salesWithPartialExpenses, 1);
});
