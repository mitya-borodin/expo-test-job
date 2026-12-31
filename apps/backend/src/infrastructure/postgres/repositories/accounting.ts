import { DataSource, EntityManager, In, LessThanOrEqual } from 'typeorm';
import {
  Accounting,
  AccountingRepository,
  IdConflict,
  NotFound,
} from '../../../application/ports/repositories/accounting';
import { Charge, ExpenseSource, Sale } from '../../../domain/sales/sale';
import { Receipt } from '../../../domain/inventory/receipt';
import { ExpenseRow, ListingRow, ProductRow, ReceiptRow, SaleRow } from '../entities';

export class PostgresAccounting implements Accounting {
  constructor(private readonly db: DataSource) {}

  read<T>(work: (repository: AccountingRepository) => Promise<T>) {
    return this.db.transaction('REPEATABLE READ', (manager) => work(new Repository(manager)));
  }

  write<T>(work: (repository: AccountingRepository) => Promise<T>) {
    return this.db.transaction('READ COMMITTED', (manager) => work(new Repository(manager)));
  }
}

class Repository implements AccountingRepository {
  constructor(private readonly manager: EntityManager) {}

  async products(productId?: string) {
    const products = await this.manager.find(ProductRow, {
      where: productId ? { id: productId } : {},
      order: { name: 'ASC' },
    });
    const listings = await this.manager.find(ListingRow, {
      where: productId ? { productId } : {},
      order: { marketplace: 'ASC' },
    });
    return products.map((product) => ({
      ...product,
      listings: listings.filter((listing) => listing.productId === product.id),
    }));
  }

  async history(productId?: string, through?: string) {
    const products = await this.products(productId);
    const dateFilter = through ? { date: LessThanOrEqual(through) } : {};
    const listings = products.flatMap((product) => product.listings.map((listing) => listing.id));
    const receipts = await this.manager.find(ReceiptRow, {
      where: { ...(productId ? { productId } : {}), ...dateFilter },
      order: { registration: 'ASC' },
    });
    const sales = await this.manager.find(SaleRow, {
      where: { listingId: In(listings), ...dateFilter },
      order: { registration: 'ASC' },
    });
    const expenses = await this.manager.findBy(ExpenseRow, { saleId: In(sales.map((row) => row.id)) });
    return products.map((product) => {
      const ownSales = sales.filter((sale) =>
        product.listings.some((listing) => listing.id === sale.listingId),
      );
      const ids = new Set(ownSales.map((sale) => sale.id));
      return {
        product,
        sales: ownSales,
        receipts: receipts.filter((row) => row.productId === product.id),
        expenses: expenses.filter((expense) => ids.has(expense.saleId)),
      };
    });
  }

  async productForListing(id: string) {
    return (await this.manager.findOneBy(ListingRow, { id }))?.productId;
  }

  async productForSale(id: string) {
    const sale = await this.manager.findOneBy(SaleRow, { id });
    return sale ? this.productForListing(sale.listingId) : undefined;
  }

  async lockProduct(id: string) {
    const row = await this.manager.findOne(ProductRow, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!row) throw new NotFound('Товар не найден.');
  }

  async putReceipt(receipt: Receipt) {
    await this.manager.createQueryBuilder().insert().into(ReceiptRow).values(receipt).orIgnore().execute();
    if (!(await this.manager.existsBy(ReceiptRow, { ...receipt }))) throw new IdConflict();
  }

  async putSale(sale: Sale) {
    // Confirmation belongs to the statement, not the original sale command.
    const { id, listingId, date, quantity, unitPrice } = sale;
    const values = { id, listingId, date, quantity, unitPrice };
    await this.manager
      .createQueryBuilder()
      .insert()
      .into(SaleRow)
      .values({ ...values })
      .updateEntity(false)
      .orIgnore()
      .execute();
    if (!(await this.manager.existsBy(SaleRow, values))) throw new IdConflict();
  }

  async putExpense(expense: Charge, source: ExpenseSource) {
    const { id, saleId, amount, category } = expense;
    const row = { id, saleId, amount, category, source };
    const result = await this.manager
      .createQueryBuilder()
      .insert()
      .into(ExpenseRow)
      .values({ ...row, state: 'COUNTED' })
      .orIgnore()
      .returning('id')
      .execute();
    if (result.raw.length) return true;
    if (!(await this.manager.existsBy(ExpenseRow, row))) throw new IdConflict();
    return false;
  }

  expensesFor(saleId: string) {
    return this.manager.find(ExpenseRow, { where: { saleId }, order: { id: 'ASC' } });
  }

  async setConfirmation(saleId: string, expensesConfirmed: boolean) {
    await this.manager.update(SaleRow, saleId, { expensesConfirmed });
  }

  async setReview(id: string, matchedExpenseId: string) {
    await this.manager.update(ExpenseRow, id, { state: 'REVIEW', matchedExpenseId });
  }

  async resolveReview(id: string, state: 'COUNTED' | 'DUPLICATE') {
    await this.manager.update(ExpenseRow, id, { state });
  }
}
