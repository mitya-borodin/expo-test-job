import { Column, Entity, PrimaryColumn } from 'typeorm';
import { Marketplace } from '../../domain/catalog/product';
import { ExpenseCategory, ExpenseSource, ExpenseState } from '../../domain/sales/sale';
import { exact } from '../../domain/money';

const money = {
  type: 'bigint',
  transformer: {
    from: (value: string) => exact(Number(value)),
    to: (value: number) => value,
  },
} as const;

@Entity('products')
export class ProductRow {
  @PrimaryColumn('uuid') id!: string;
  @Column('text') name!: string;
}

@Entity('marketplace_listings')
export class ListingRow {
  @PrimaryColumn('uuid') id!: string;
  @Column('uuid', { name: 'product_id' }) productId!: string;
  @Column('text') marketplace!: Marketplace;
  @Column('text', { name: 'external_id' }) externalId!: string;
}

@Entity('receipts')
export class ReceiptRow {
  @PrimaryColumn('uuid') id!: string;
  @Column('uuid', { name: 'product_id' }) productId!: string;
  @Column('date', { name: 'received_at' }) date!: string;
  @Column('integer') quantity!: number;
  @Column({ ...money, name: 'unit_cost' }) unitCost!: number;
  @Column({ type: 'bigint', name: 'registration', select: false, insert: false }) registration!: string;
}

@Entity('sales')
export class SaleRow {
  @PrimaryColumn('uuid') id!: string;
  @Column('uuid', { name: 'marketplace_listing_id' }) listingId!: string;
  @Column('date', { name: 'sold_at' }) date!: string;
  @Column('integer') quantity!: number;
  @Column('boolean', { name: 'expenses_confirmed', default: false }) expensesConfirmed!: boolean;
  @Column({ ...money, name: 'unit_price' }) unitPrice!: number;
  @Column({ type: 'bigint', name: 'registration', select: false, insert: false }) registration!: string;
}

@Entity('expenses')
export class ExpenseRow {
  @PrimaryColumn('uuid') id!: string;
  @Column('uuid', { name: 'sale_id' }) saleId!: string;
  @Column('text') category!: ExpenseCategory;
  @Column(money) amount!: number;
  @Column('text') source!: ExpenseSource;
  @Column('text') state!: ExpenseState;
  @Column('uuid', { name: 'matched_expense_id', nullable: true }) matchedExpenseId!: string | null;
}
