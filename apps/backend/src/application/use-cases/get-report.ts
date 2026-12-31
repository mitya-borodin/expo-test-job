import { expenseStatus } from '../../domain/sales/sale';
import { Marketplace } from '../../domain/catalog/product';
import { calculateFifo } from '../../domain/inventory/fifo-calculator';
import { totals } from '../../domain/analytics/metrics';
import { exact, sum } from '../../domain/money';
import { Accounting, History } from '../ports/repositories/accounting';

export interface ReportFilter {
  from?: string;
  to?: string;
  marketplace?: Marketplace;
  productId?: string;
}

export function buildReport(histories: History[], filter: ReportFilter) {
  const computations = histories.map(({ product, receipts, sales, expenses }) => {
    const { lots, costs } = calculateFifo(product.id, receipts, sales);
    const inventory = {
      productId: product.id,
      name: product.name,
      quantity: sum(lots, (lot) => lot.remaining),
      value: sum(lots, (lot) => lot.value),
      lots,
    };
    const rows = costs.flatMap(({ sale, cost, allocations }) => {
      if (filter.from && sale.date < filter.from) return [];
      const { marketplace } = product.listings.find((listing) => listing.id === sale.listingId)!;
      if (filter.marketplace && marketplace !== filter.marketplace) return [];
      const items = expenses.filter((expense) => expense.saleId === sale.id);
      const amounts = {
        expenses: items,
        expenseStatus: expenseStatus(sale, items),
        cost,
        revenue: exact(sale.unitPrice * sale.quantity),
      };
      return [
        {
          id: sale.id,
          date: sale.date,
          listingId: sale.listingId,
          quantity: sale.quantity,
          unitPrice: sale.unitPrice,
          productId: product.id,
          name: product.name,
          marketplace,
          expenses: amounts.expenses,
          expenseStatus: amounts.expenseStatus,
          allocations,
          ...totals([amounts]),
        },
      ];
    });
    return { inventory, rows };
  });
  const sales = computations.flatMap((item) => item.rows).sort((a, b) => b.date.localeCompare(a.date));
  return {
    summary: totals(sales),
    products: computations
      .filter((item) => item.rows.length)
      .map(({ inventory, rows }) => ({
        productId: inventory.productId,
        name: inventory.name,
        ...totals(rows),
      })),
    marketplaces: [...new Set(sales.map((row) => row.marketplace))].map((marketplace) => ({
      marketplace,
      ...totals(sales.filter((row) => row.marketplace === marketplace)),
    })),
    inventory: computations.map((item) => item.inventory),
    sales,
  };
}

export class GetReport {
  constructor(private readonly db: Accounting) {}

  products() {
    return this.db.read((repository) => repository.products());
  }

  report(filter: ReportFilter) {
    return this.db.read(async (repository) =>
      buildReport(await repository.history(filter.productId, filter.to), filter),
    );
  }

  receipts(filter: ReportFilter) {
    return this.db.read(async (repository) => {
      const histories = await repository.history(filter.productId, filter.to);
      return histories
        .flatMap(({ product, receipts }) =>
          receipts
            .filter((row) => !filter.from || row.date >= filter.from)
            .map((row) => ({ ...row, name: product.name, totalCost: exact(row.quantity * row.unitCost) })),
        )
        .sort((a, b) => b.date.localeCompare(a.date));
    });
  }
}
