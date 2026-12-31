import { exact } from '../money';
import { Sale } from '../sales/sale';
import { Receipt } from './receipt';

export class StockDeficit extends Error {
  constructor(
    readonly productId: string,
    readonly date: string,
    readonly missing: number,
  ) {
    super(
      `На ${date} не хватает ${missing} шт. Проверьте поступления. Если товар фактически поступил раньше, зарегистрируйте поступление задним числом на фактическую дату и повторите продажу.`,
    );
  }
}

export interface Allocation {
  receiptId: string;
  date: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
}

// Input for one product in registration order. Stable sort preserves that order
// within each day and operation type. All same-day receipts precede sales.
export function calculateFifo(productId: string, receipts: Receipt[], sales: Sale[]) {
  const byDay = (a: { date: string }, b: { date: string }) => a.date.localeCompare(b.date);
  const lots = receipts
    .slice()
    .sort(byDay)
    .map((receipt) => ({
      ...receipt,
      remaining: receipt.quantity,
      value: exact(receipt.quantity * receipt.unitCost),
    }));
  let cursor = 0;
  const costs = sales
    .slice()
    .sort(byDay)
    .map((sale) => {
      let needed = sale.quantity;
      let cost = 0;
      const allocations: Allocation[] = [];
      while (needed > 0) {
        const lot = lots[cursor];
        if (!lot || lot.date > sale.date) throw new StockDeficit(productId, sale.date, needed);
        const quantity = Math.min(needed, lot.remaining);
        const totalCost = exact(quantity * lot.unitCost);
        allocations.push({ receiptId: lot.id, date: lot.date, quantity, unitCost: lot.unitCost, totalCost });
        cost = exact(cost + totalCost);
        needed -= quantity;
        lot.remaining -= quantity;
        lot.value -= totalCost;
        if (!lot.remaining) cursor++;
      }
      return { sale, cost, allocations };
    });
  return { costs, lots };
}
