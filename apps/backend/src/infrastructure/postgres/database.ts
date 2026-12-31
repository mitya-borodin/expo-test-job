import { Reconciliation1796083200001 } from './migrations/reconciliation';
import { DataSourceOptions } from 'typeorm';
import { ExpenseRow, ListingRow, ProductRow, ReceiptRow, SaleRow } from './entities';
import { Initial1796083200000 } from './migrations/initial';

export function databaseOptions(): DataSourceOptions {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL не задан.');
  return {
    type: 'postgres',
    url,
    entities: [ProductRow, ListingRow, ReceiptRow, SaleRow, ExpenseRow],
    migrations: [Initial1796083200000, Reconciliation1796083200001],
    synchronize: false,
  };
}
