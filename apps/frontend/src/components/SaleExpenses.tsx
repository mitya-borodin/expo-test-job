'use client';

import { useRef, useState } from 'react';
import { Alert, App, Button } from 'antd';
import type { SaleDto } from '@/context/api/generated/client';
import { confirmExpenses, resolveExpense } from '@/context/api/reconciliation';
import { money, platform } from '@/shared/format';
import { useStore } from './Shell';

const categories = { COMMISSION: 'Комиссия', LOGISTICS: 'Логистика', ADVERTISING: 'Реклама' };

export default function SaleExpenses({ sale, onAdd }: { sale: SaleDto; onAdd: () => void }) {
  const store = useStore();
  const { message } = App.useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);
  const expenses = [...sale.expenses].sort(
    (a, b) => Number(b.state === 'REVIEW') - Number(a.state === 'REVIEW'),
  );

  async function save(action: () => Promise<void>, success: string) {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
      message.success(success);
      store.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="mt-3 border-t border-[#d1d6e1] pt-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold text-[24px]">
          Расходы{sale.expenseStatus === 'WAITING' ? '' : ' · ' + money(sale.expenseTotal)}
        </h3>
        <Button size="small" disabled={busy} onClick={onAdd}>
          Добавить расход
        </Button>
      </div>
      {expenses.map((expense) => {
        const match = sale.expenses.find((item) => item.id === expense.matchedExpenseId);
        const manual = expense.source === 'MANUAL';
        const review = expense.state === 'REVIEW';
        const duplicate = expense.state === 'DUPLICATE';
        return (
          <div
            key={expense.id}
            data-expense-id={expense.id}
            data-state={expense.state}
            className="text-[22px] border-b last:border-b-0 border-[#dde2eb] py-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span>
                {categories[expense.category]}
                <span className="muted text-[20px]">
                  {' '}
                  · {manual ? 'Вручную' : platform(sale.marketplace)}
                </span>
                {duplicate && <span className="text-[19px] text-slate-600"> · Дубль, исключён</span>}
              </span>
              <span className={duplicate ? 'line-through muted' : undefined}>{money(expense.amount)}</span>
            </div>
            {review && (
              <div className="bg-amber-50 rounded-lg px-4 py-3 mt-2 text-[21px] leading-[1.3]">
                <p>
                  {platform(sale.marketplace)} начислил{match ? ' ' + money(match.amount) : ''} по той же
                  категории. Ручная запись временно исключена. Это один и тот же расход или два разных?
                </p>
                <div className="flex gap-3 mt-3">
                  <Button
                    disabled={busy}
                    size="small"
                    onClick={() =>
                      save(
                        () => resolveExpense(sale, expense, 'DUPLICATE'),
                        'Учтено только начисление площадки',
                      )
                    }
                  >
                    Один расход
                  </Button>
                  <Button
                    disabled={busy}
                    size="small"
                    onClick={() =>
                      save(() => resolveExpense(sale, expense, 'SEPARATE'), 'Учтены оба расхода')
                    }
                  >
                    Два расхода
                  </Button>
                </div>
              </div>
            )}
          </div>
        );
      })}
      {sale.expenseStatus === 'PARTIAL' && !sale.expensesToReview && (
        <div className="flex items-center gap-4 mt-3">
          <span className="muted text-[20px]">Все расходы по продаже внесены?</span>
          <Button
            disabled={busy}
            size="small"
            type="primary"
            onClick={() => save(() => confirmExpenses(sale), 'Полнота расходов подтверждена')}
          >
            Подтвердить расходы
          </Button>
        </div>
      )}
      {error && <Alert type="error" title={error} showIcon className="mt-3" />}
    </section>
  );
}
