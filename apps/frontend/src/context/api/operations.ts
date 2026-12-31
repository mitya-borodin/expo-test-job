import {
  Api,
  type ConflictDto,
  type CreateExpense,
  type CreateReceipt,
  type CreateSale,
  type HttpResponse,
} from './generated/client';

export const api = new Api({ baseUrl: '/api', baseApiParams: { cache: 'no-store' } });
export const deadline = () => ({ signal: AbortSignal.timeout(10000) });

export function errorText(error: unknown) {
  if (error instanceof Response) {
    const body = (error as HttpResponse<unknown, { message?: string | string[] }>).error;
    if (body?.message) return Array.isArray(body.message) ? body.message.join('. ') : body.message;
  }
  return 'Сервер недоступен. Проверьте подключение и повторите запрос.';
}

export type ExpenseOperation = CreateExpense & { saleId: string; date: string };
export type Operation = CreateSale | CreateReceipt | ExpenseOperation;
export type Deficit = { date: string; missing: number };

// The date limits reconciliation to the original operation, regardless of report filters.
async function recorded(op: Operation) {
  const query = { from: op.date, to: op.date };
  const result = await (
    'unitCost' in op
      ? api.receipts.reportsControllerReceipts(query, deadline())
      : api.sales.reportsControllerSales(query, deadline())
  ).catch(() => undefined);
  if (!Array.isArray(result?.data)) throw new Unconfirmed(op.id);
  if ('saleId' in op) {
    const sale = result.data.find((item) => item.id === op.saleId);
    if (!sale || !('expenses' in sale) || !Array.isArray(sale.expenses)) throw new Unconfirmed(op.id);
    const expense = sale.expenses.find((item) => item.id === op.id);
    if (!expense) return false;
    if (expense.category !== op.category || expense.amount !== op.amount) {
      throw new Error('Сохранённый расход с этим UUID отличается от отправленного.');
    }
    return true;
  }
  const row = result.data.find((item) => item.id === op.id);
  if (!row) return false;
  if (!Object.entries(op).every(([key, v]) => Reflect.get(row, key) === v)) {
    throw new Error('Сохранённая операция с этим UUID отличается от отправленной.');
  }
  return true;
}

function send(op: Operation) {
  if ('saleId' in op) {
    const { saleId, id, amount, category } = op;
    return api.sales.operationsControllerExpense(saleId, { id, amount, category }, deadline());
  }
  return 'listingId' in op
    ? api.sales.operationsControllerSale(op, deadline())
    : api.receipts.operationsControllerReceipt(op, deadline());
}

export class Unconfirmed extends Error {
  constructor(id: string) {
    super(
      'Не удалось подтвердить запись ' +
        id +
        '. Нажмите «Проверить», чтобы свериться с сервером перед повтором.',
    );
  }
}

export async function register(op: Operation, checkFirst = false): Promise<Deficit | undefined> {
  for (let attempt = 0; attempt < 3; attempt++) {
    if (checkFirst || attempt > 0) {
      if (await recorded(op)) return;
    }
    try {
      const response = await send(op);
      if (response.data?.id === op.id) return;
    } catch (error) {
      if (error instanceof Response && error.status < 500 && ![408, 429].includes(error.status)) {
        const conflict = (error as HttpResponse<unknown, ConflictDto>).error;
        if (
          'listingId' in op &&
          error.status === 409 &&
          conflict?.code === 'STOCK_DEFICIT' &&
          conflict.date &&
          conflict.missing
        ) {
          return { date: conflict.date, missing: conflict.missing };
        }
        throw new Error(errorText(error));
      }
    }
    if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
  }
  if (!(await recorded(op))) throw new Unconfirmed(op.id);
}
