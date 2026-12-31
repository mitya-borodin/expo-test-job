export enum ExpenseCategory {
  COMMISSION = 'COMMISSION',
  LOGISTICS = 'LOGISTICS',
  ADVERTISING = 'ADVERTISING',
}

export interface Sale {
  id: string;
  listingId: string;
  date: string;
  quantity: number;
  unitPrice: number;
  expensesConfirmed?: boolean;
}

export interface Charge {
  id: string;
  saleId: string;
  category: ExpenseCategory;
  amount: number;
}

export type ExpenseSource = 'MANUAL' | 'MARKETPLACE';
export type ExpenseState = 'COUNTED' | 'REVIEW' | 'DUPLICATE';

export interface Expense extends Charge {
  source: ExpenseSource;
  state: ExpenseState;
  matchedExpenseId: string | null;
}

export type ExpenseStatus = 'WAITING' | 'PARTIAL' | 'CONFIRMED';

export function expenseStatus(sale: Sale, expenses: Expense[]): ExpenseStatus {
  if (!expenses.length) return 'WAITING';
  return sale.expensesConfirmed && !expenses.some((e) => e.state === 'REVIEW') ? 'CONFIRMED' : 'PARTIAL';
}

// Only identical charges from different sources need a decision. A completed
// comparison remains linked even if the operator counted the two separately.
export function findMatches(expenses: Expense[]) {
  const matches: Array<{ id: string; matchedExpenseId: string }> = [];
  for (const manual of expenses) {
    if (manual.source !== 'MANUAL' || manual.matchedExpenseId) continue;
    const match = expenses.find(
      (e) =>
        e.source === 'MARKETPLACE' &&
        e.saleId === manual.saleId &&
        e.category === manual.category &&
        e.amount === manual.amount,
    );
    if (match) matches.push({ id: manual.id, matchedExpenseId: match.id });
  }
  return matches;
}

export class ReconciliationError extends Error {}
