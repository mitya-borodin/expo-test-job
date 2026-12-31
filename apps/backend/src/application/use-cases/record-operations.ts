import { buildReport } from './get-report';
import { Receipt } from '../../domain/inventory/receipt';
import { Charge, ExpenseSource, findMatches, ReconciliationError, Sale } from '../../domain/sales/sale';
import { Accounting, AccountingRepository, NotFound } from '../ports/repositories/accounting';
import { exact } from '../../domain/money';

export class RecordOperations {
  constructor(private readonly db: Accounting) {}

  record(operation: Receipt | Sale) {
    return this.db.write(async (repository) => {
      const productId =
        'listingId' in operation
          ? await repository.productForListing(operation.listingId)
          : operation.productId;
      if (!productId) throw new NotFound('Карточка товара не найдена.');
      await repository.lockProduct(productId);
      // A repeated UUID reuses the saved operation, even when stock is exhausted.
      // Any invalid history rolls back the insert and releases the product lock.
      if ('listingId' in operation) {
        exact(operation.unitPrice * operation.quantity);
        await repository.putSale(operation);
      } else {
        await repository.putReceipt(operation);
      }
      // Validate FIFO and derived monetary totals before committing the write.
      buildReport(await repository.history(), {});
      return { id: operation.id };
    });
  }

  private withSale(saleId: string, work: (repo: AccountingRepository) => Promise<void>) {
    return this.db.write(async (repo) => {
      const productId = await repo.productForSale(saleId);
      if (!productId) throw new NotFound('Продажа не найдена.');
      await repo.lockProduct(productId);
      await work(repo);
      buildReport(await repo.history(), {});
      return { id: saleId };
    });
  }

  private async append(saleId: string, charges: Charge[], source: ExpenseSource) {
    await this.withSale(saleId, async (repo) => {
      let changed = false;
      for (const charge of charges) {
        if (charge.saleId !== saleId) throw new ReconciliationError('Расход относится к другой продаже.');
        if (await repo.putExpense(charge, source)) changed = true;
      }
      // A retry must preserve existing decisions and any manual confirmation.
      if (!changed) return;
      const all = await repo.expensesFor(saleId);
      for (const match of findMatches(all)) await repo.setReview(match.id, match.matchedExpenseId);
      const fullImport =
        source === 'MARKETPLACE' &&
        all.every((e) => e.source === 'MARKETPLACE' && charges.some((c) => c.id === e.id));
      await repo.setConfirmation(saleId, fullImport);
    });
  }

  async addExpense(expense: Charge) {
    await this.append(expense.saleId, [expense], 'MANUAL');
    return { id: expense.id };
  }

  // The emulator submits the complete marketplace statement for one sale.
  importStatement(saleId: string, charges: Charge[]) {
    return this.append(saleId, charges, 'MARKETPLACE');
  }

  resolve(saleId: string, expenseId: string, matchedExpenseId: string, decision: 'DUPLICATE' | 'SEPARATE') {
    return this.withSale(saleId, async (repo) => {
      const all = await repo.expensesFor(saleId);
      const row = all.find((e) => e.id === expenseId);
      if (!row) throw new NotFound('Расход не найден в этой продаже.');
      if (row.source !== 'MANUAL' || row.matchedExpenseId !== matchedExpenseId)
        throw new ReconciliationError('Совпадение не найдено. Обновите отчёт.');
      const state = decision === 'DUPLICATE' ? 'DUPLICATE' : 'COUNTED';
      if (row.state === state) return;
      if (row.state !== 'REVIEW')
        throw new ReconciliationError('По этому расходу уже принято другое решение.');
      await repo.resolveReview(row.id, state);
    });
  }

  confirm(saleId: string, expenseIds: string[]) {
    return this.withSale(saleId, async (repo) => {
      const all = await repo.expensesFor(saleId);
      const ids = new Set(expenseIds);
      if (!all.length || ids.size !== all.length || all.some((e) => !ids.has(e.id)))
        throw new ReconciliationError('Состав расходов изменился. Обновите отчёт и проверьте суммы.');
      if (all.some((e) => e.state === 'REVIEW'))
        throw new ReconciliationError('Сначала разберите совпадения расходов.');
      await repo.setConfirmation(saleId, true);
    });
  }
}
