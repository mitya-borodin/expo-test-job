'use client';
import { observer } from 'mobx-react-lite';
import { useState } from 'react';
import { Table } from 'antd';
import { ArrowDownOutlined, RightOutlined } from '@ant-design/icons';
import { useStore } from '@/components/Shell';
import { Toolbar, Metric, Pending, ExpenseStatus } from '@/components/ReportUI';
import Details from '@/components/Details';
import { money, date, platform } from '@/shared/format';
export default observer(function Sales() {
  const s = useStore();
  const [selectedId, select] = useState<string>();
  const selected = s.sales.find((sale) => sale.id === selectedId);
  const [desc, sort] = useState(true);
  const { summary } = s.report;
  const count = summary.salesWithoutExpenses;
  return (
    <>
      <Toolbar title="Продажи" products platforms />
      <Pending metrics={summary} />
      <section className="card summary five">
        <Metric label="Продано">{s.sales.reduce((n, x) => n + x.quantity, 0)} шт.</Metric>
        <Metric label="Выручка">{money(summary.revenue)}</Metric>
        <Metric label="Себестоимость">{money(summary.cost)}</Metric>
        <Metric label="Расходы">
          {count && count === s.sales.length ? '—' : money(summary.expenseTotal)}
        </Metric>
        <Metric label="Прибыль">{money(summary.profit)}</Metric>
      </section>
      <section className="card table-panel">
        <h2>История продаж</h2>
        <Table
          rowKey="id"
          pagination={false}
          dataSource={desc ? s.sales : [...s.sales].reverse()}
          onRow={(row) => ({ onClick: () => select(row.id), className: 'row-action' })}
          columns={[
            {
              title: (
                <button onClick={() => sort(!desc)}>
                  Дата <ArrowDownOutlined rotate={desc ? 0 : 180} />
                </button>
              ),
              dataIndex: 'date',
              width: '13%',
              render: (value, row) => (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    select(row.id);
                  }}
                >
                  {date(value)}
                </button>
              ),
            },
            {
              title: 'Площадка',
              dataIndex: 'marketplace',
              width: '13%',
              render: (value) => (
                <span
                  className={
                    'rounded-[7px] px-[14px] py-[4px] ' +
                    (value === 'OZON' ? 'text-[#075def] bg-[#deebff]' : 'text-[#641cef] bg-[#ede5ff]')
                  }
                >
                  {platform(value)}
                </span>
              ),
            },
            { title: 'Товар', dataIndex: 'name', width: '11%' },
            { title: 'Кол-во', align: 'right', dataIndex: 'quantity', width: '10%' },
            { title: 'Выручка', align: 'right', dataIndex: 'revenue', width: '12%', render: money },
            { title: 'Себестоимость', align: 'right', dataIndex: 'cost', width: '15%', render: money },
            {
              title: 'Расходы',
              align: 'right',
              dataIndex: 'expenseTotal',
              width: '12%',
              render: (v, row) => (
                <div className="flex flex-col items-end gap-1">
                  {row.expenseStatus !== 'WAITING' && <span>{money(v)}</span>}
                  <ExpenseStatus sale={row} compact />
                </div>
              ),
            },
            {
              title: 'Прибыль',
              align: 'right',
              dataIndex: 'profit',
              render: (value) => <b className="money">{money(value)}</b>,
            },
            { width: 75, render: () => <RightOutlined style={{ fontSize: 20 }} /> },
          ]}
        />
      </section>
      {selected && (
        <Details
          detail={{ name: selected.name, metrics: selected, sales: [selected], period: date(selected.date) }}
          onClose={() => select(undefined)}
        />
      )}
    </>
  );
});
