import { exact, sum } from '../money';
import { Expense, ExpenseCategory, ExpenseStatus } from '../sales/sale';

interface Amounts {
  revenue: number;
  cost: number;
  expenses: Expense[];
  expenseStatus: ExpenseStatus;
}

export function totals(sales: Amounts[]) {
  const revenue = sum(sales, (sale) => sale.revenue);
  const cost = sum(sales, (sale) => sale.cost);
  const breakdown = { COMMISSION: 0, LOGISTICS: 0, ADVERTISING: 0 } satisfies Record<ExpenseCategory, number>;
  for (const sale of sales) {
    for (const expense of sale.expenses) {
      if (expense.state !== 'COUNTED') continue;
      breakdown[expense.category] = exact(breakdown[expense.category] + expense.amount);
    }
  }
  const expenseTotal = sum(Object.values(breakdown), (amount) => amount);
  const profit = exact(revenue - cost - expenseTotal);
  return {
    revenue,
    cost,
    expenseTotal,
    breakdown,
    profit,
    marginPercent: revenue ? (profit / revenue) * 100 : null,
    expensePercent: revenue ? (expenseTotal / revenue) * 100 : null,
    salesWithoutExpenses: sales.filter((sale) => sale.expenseStatus === 'WAITING').length,
    salesWithPartialExpenses: sales.filter((sale) => sale.expenseStatus === 'PARTIAL').length,
    expensesToReview: sum(sales, (sale) => sale.expenses.filter((e) => e.state === 'REVIEW').length),
  };
}
