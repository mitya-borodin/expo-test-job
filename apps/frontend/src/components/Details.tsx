'use client';
import { useLayoutEffect, useState } from 'react';
import { App, Drawer, Collapse } from 'antd';
import { useStore } from './Shell';
import ExpenseModal from './ExpenseModal';
import { CloseOutlined, RightOutlined } from '@ant-design/icons';
import { date, money, percent, platform } from '@/shared/format';
import type { MetricsDto, SaleDto } from '@/context/api/generated/client';
import { ExpenseStatus, Margin } from './ReportUI';
import SaleExpenses from './SaleExpenses';
function Line({ label, amount }: { label: string; amount: number | null }) {
  return (
    <div className="flex items-center justify-between border-b border-[#dde2eb] last:border-0">
      <span>{label}</span>
      <span>{amount === null ? '—' : money(amount)}</span>
    </div>
  );
}
function Allocation({ sale: s }: { sale: SaleDto }) {
  return (
    <div className="leading-[32px] text-[23px]">
      <div className="flex items-center justify-between border-b border-[#dde2eb]">
        <span>
          Выручка · {s.quantity} × {money(s.unitPrice)}
        </span>
        <span>{money(s.revenue)}</span>
      </div>
      <Line label="Себестоимость" amount={s.cost} />
      <h3 className="font-bold mt-[5px]">Списание по FIFO</h3>
      {s.allocations.map((lot) => (
        <div key={lot.receiptId} className="grid grid-cols-[30%_40%_30%] pl-[27px] border-b border-[#dde2eb]">
          <span>{date(lot.date).slice(0, 5)}</span>
          <span>
            {lot.quantity} × {money(lot.unitCost)}
          </span>
          <span className="text-right">{money(lot.totalCost)}</span>
        </div>
      ))}
    </div>
  );
}
export type Detail = { name: string; metrics: MetricsDto; sales: SaleDto[]; period: string };
export default function Details({ detail, onClose }: { detail: Detail; onClose: () => void }) {
  const store = useStore();
  const { message } = App.useApp();
  const [expenseSale, setExpenseSale] = useState<SaleDto>();
  useLayoutEffect(() => {
    const opener = document.activeElement;
    return () => {
      if (opener instanceof HTMLElement) requestAnimationFrame(() => opener.focus());
    };
  }, []);
  const g = detail.metrics;
  return (
    <Drawer
      open
      onClose={expenseSale ? undefined : onClose}
      size={800}
      title={
        <>
          <div className="text-[44px] font-bold leading-[52px]">{detail.name}</div>
          <div className="text-[26px] font-normal muted">{detail.period}</div>
        </>
      }
      closable={{ placement: 'end', closeIcon: <CloseOutlined aria-label="Закрыть" /> }}
      styles={{
        root: { top: 86 },
        mask: { background: 'rgba(22,29,44,.60)' },
        header: { alignItems: 'flex-start', padding: '24px 36px 22px', border: 0 },
        close: { fontSize: 27, marginTop: 8 },
        body: { padding: '0 36px 28px' },
      }}
    >
      <div className="muted text-[26px] font-semibold">
        {g.salesWithoutExpenses || g.salesWithPartialExpenses || g.expensesToReview
          ? 'Предварительная прибыль'
          : 'Прибыль'}
      </div>
      <div className="flex items-center gap-[48px] mt-[4px] mb-[12px]">
        <strong className="text-[56px]">{money(g.profit)}</strong>
        <Margin value={g.marginPercent} />
      </div>
      <div className="leading-[40px] pb-[18px] border-b border-[#d1d6e1]">
        <Line label="Выручка" amount={g.revenue} />
        <Line label="Себестоимость" amount={-g.cost} />
        <Line
          label="Расходы"
          amount={g.salesWithoutExpenses === detail.sales.length ? null : -g.expenseTotal}
        />
      </div>
      <h2 className="my-[12px]">Продажи</h2>
      <div className="grid gap-[16px]">
        {[...detail.sales].reverse().map((sale, i) => (
          <Collapse
            key={sale.id}
            defaultActiveKey={i === 0 ? ['sale'] : []}
            expandIcon={({ isActive }) => (
              <RightOutlined style={{ fontSize: 21 }} rotate={isActive ? 90 : 0} />
            )}
            styles={{
              header: { padding: '11px 22px', fontWeight: 600, background: '#f1f5fa' },
              body: { padding: '10px 24px 16px' },
            }}
            items={[
              {
                key: 'sale',
                label: (
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-[24px]">
                      {date(sale.date).slice(0, 5)} · {platform(sale.marketplace)} · {sale.name}
                      <div>
                        <ExpenseStatus sale={sale} />
                      </div>
                    </div>
                    <div className="text-right">
                      <div>Прибыль {money(sale.profit)}</div>
                      <div className="muted text-[20px] font-normal">Маржа {percent(sale.marginPercent)}</div>
                    </div>
                  </div>
                ),
                children: (
                  <div data-sale-id={sale.id} data-status={sale.expenseStatus}>
                    <Allocation sale={sale} />
                    <SaleExpenses sale={sale} onAdd={() => setExpenseSale(sale)} />
                  </div>
                ),
              },
            ]}
          />
        ))}
      </div>
      {expenseSale && (
        <ExpenseModal
          sale={expenseSale}
          onClose={() => setExpenseSale(undefined)}
          onSaved={() => {
            setExpenseSale(undefined);
            message.success('Расход добавлен');
            store.refresh();
          }}
        />
      )}
    </Drawer>
  );
}
