import type { ExpenseDto, ResolveExpense, SaleDto } from './generated/client';
import { api, deadline, errorText } from './operations';

// Decisions are idempotent on a specific pair or snapshot. If the reply is lost,
// verify the authoritative sale before retrying that same command.
async function reconcile(
  sale: SaleDto,
  send: () => Promise<{ data: { id: string } }>,
  done: (current: SaleDto) => boolean,
) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await send();
      if (response.data?.id === sale.id) return;
    } catch (error) {
      if (error instanceof Response && error.status < 500 && ![408, 429].includes(error.status)) {
        throw new Error(errorText(error));
      }
    }
    const result = await api.sales
      .reportsControllerSales({ from: sale.date, to: sale.date }, deadline())
      .catch(() => undefined);
    const current = result?.data?.find((s) => s.id === sale.id);
    if (current && done(current)) return;
    if (!current || attempt === 2) throw new Error('Проверьте статус расхода после обновления отчёта.');
    await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
  }
}

export async function resolveExpense(
  sale: SaleDto,
  expense: ExpenseDto,
  decision: ResolveExpense['decision'],
) {
  const { matchedExpenseId } = expense;
  if (!matchedExpenseId) throw new Error('Обновите отчёт для повторной сверки.');
  await reconcile(
    sale,
    () =>
      api.sales.operationsControllerResolve(sale.id, expense.id, { matchedExpenseId, decision }, deadline()),
    (current) =>
      current.expenses.some(
        (e) =>
          e.id === expense.id &&
          e.matchedExpenseId === matchedExpenseId &&
          e.state === (decision === 'DUPLICATE' ? 'DUPLICATE' : 'COUNTED'),
      ),
  );
}

export async function confirmExpenses(sale: SaleDto) {
  const expenseIds = sale.expenses.map((e) => e.id);
  await reconcile(
    sale,
    () => api.sales.operationsControllerConfirm(sale.id, { expenseIds }, deadline()),
    (current) =>
      current.expenseStatus === 'CONFIRMED' &&
      current.expenses.length === expenseIds.length &&
      current.expenses.every((e) => expenseIds.includes(e.id)),
  );
}
