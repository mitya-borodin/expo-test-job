import { DataSource } from 'typeorm';
import { Marketplace } from '../../domain/catalog/product';
import { ExpenseCategory } from '../../domain/sales/sale';
import { RecordOperations } from '../../application/use-cases/record-operations';
import { ListingRow, ProductRow } from './entities';
import { PostgresAccounting } from './repositories/accounting';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

export const catalog = [
  { id: id(1), name: 'Товар А' },
  { id: id(2), name: 'Товар Б' },
];

export const listings = [
  { id: id(11), productId: id(1), marketplace: Marketplace.OZON, externalId: 'OZN-100' },
  { id: id(12), productId: id(1), marketplace: Marketplace.WB, externalId: 'WB-456' },
  { id: id(13), productId: id(2), marketplace: Marketplace.OZON, externalId: 'OZN-200' },
];

export const receipts = [
  { id: id(21), productId: id(1), date: '2026-12-01', quantity: 1, unitCost: 80000 },
  { id: id(22), productId: id(1), date: '2026-12-03', quantity: 3, unitCost: 100000 },
  { id: id(23), productId: id(2), date: '2026-12-04', quantity: 5, unitCost: 60000 },
];

export const sales = [
  { id: id(31), listingId: id(11), date: '2026-12-05', quantity: 2, unitPrice: 150000 },
  { id: id(32), listingId: id(12), date: '2026-12-06', quantity: 1, unitPrice: 150000 },
  { id: id(33), listingId: id(13), date: '2026-12-07', quantity: 2, unitPrice: 120000 },
];

const categories = [ExpenseCategory.COMMISSION, ExpenseCategory.LOGISTICS, ExpenseCategory.ADVERTISING];
export const expenses = [
  [30000, 10000, 15000],
  [15000, 5000, 10000],
  [24000, 12000, 8000],
].flatMap((values, i) =>
  values.map((amount, j) => ({
    id: id(41 + i * 3 + j),
    saleId: sales[i].id,
    category: categories[j],
    source: 'MARKETPLACE' as const,
    state: 'COUNTED' as const,
    matchedExpenseId: null,
    amount,
  })),
);

export async function seed(db: DataSource, stage: 'sales' | 'expenses' | 'seed') {
  const commands = new RecordOperations(new PostgresAccounting(db));
  if (stage !== 'expenses') {
    await db.transaction(async (manager) => {
      await manager.createQueryBuilder().insert().into(ProductRow).values(catalog).orIgnore().execute();
      await manager.createQueryBuilder().insert().into(ListingRow).values(listings).orIgnore().execute();
    });
    for (const operation of [...receipts, ...sales]) await commands.record(operation);
  }
  if (stage !== 'sales') {
    for (const sale of sales) {
      await commands.importStatement(
        sale.id,
        expenses.filter((e) => e.saleId === sale.id),
      );
    }
  }
}
