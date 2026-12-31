import { Product } from '../../../domain/catalog/product';
import { Receipt } from '../../../domain/inventory/receipt';
import { Charge, Expense, ExpenseSource, Sale } from '../../../domain/sales/sale';

export interface History {
  product: Product;
  receipts: Receipt[];
  sales: Sale[];
  expenses: Expense[];
}

export interface AccountingRepository {
  products(): Promise<Product[]>;
  history(productId?: string, through?: string): Promise<History[]>;
  productForListing(listingId: string): Promise<string | undefined>;
  productForSale(id: string): Promise<string | undefined>;
  lockProduct(productId: string): Promise<void>;
  putReceipt(receipt: Receipt): Promise<void>;
  putSale(sale: Sale): Promise<void>;
  putExpense(expense: Charge, source: ExpenseSource): Promise<boolean>;
  expensesFor(saleId: string): Promise<Expense[]>;
  setConfirmation(saleId: string, confirmed: boolean): Promise<void>;
  setReview(id: string, matchedExpenseId: string): Promise<void>;
  resolveReview(id: string, state: 'COUNTED' | 'DUPLICATE'): Promise<void>;
}

type Work<T> = (repository: AccountingRepository) => Promise<T>;

export abstract class Accounting {
  abstract read<T>(work: Work<T>): Promise<T>;
  abstract write<T>(work: Work<T>): Promise<T>;
}

export class NotFound extends Error {}
export class IdConflict extends Error {
  constructor() {
    super('Этот идентификатор уже использован для операции с другими параметрами.');
  }
}
