'use client';
import { observer } from 'mobx-react-lite';
import { useState } from 'react';
import Link from 'next/link';
import { Table } from 'antd';
import { ArrowDownOutlined, ArrowRightOutlined, RightOutlined } from '@ant-design/icons';
import { useStore } from '@/components/Shell';
import { Toolbar, Metric, Margin, Pending } from '@/components/ReportUI';
import Details from '@/components/Details';
import { money, percent, date, platform } from '@/shared/format';

const plurals = new Intl.PluralRules('ru');
function quantityLabel(value: number, one: string, few: string, many: string) {
  const form = plurals.select(value);
  return value + ' ' + (form === 'one' ? one : form === 'few' ? few : many);
}

export default observer(function Dashboard() {
  const s = useStore();
  const [selected, select] = useState<string>();
  const [descending, sort] = useState(true);
  const { summary, sales } = s.report;
  const products = s.report.products
    .map((metrics) => ({
      ...metrics,
      key: metrics.productId,
      sales: sales.filter((row) => row.productId === metrics.productId),
    }))
    .sort((a, b) => (a.profit - b.profit) * (descending ? -1 : 1));
  const platforms = s.report.marketplaces.map((metrics) => ({
    ...metrics,
    key: metrics.marketplace,
    name: platform(metrics.marketplace),
    sales: sales.filter((row) => row.marketplace === metrics.marketplace),
  }));
  const detail =
    selected === 'summary'
      ? { ...summary, name: 'Прибыль за период', sales }
      : (products.find((row) => row.key === selected) ?? platforms.find((row) => row.key === selected));
  const units = s.inventory.reduce((n, x) => n + x.quantity, 0),
    count = s.inventory.filter((x) => x.quantity > 0).length;
  return (
    <>
      <Toolbar title="Обзор" platforms products={!!s.product} />
      <Pending metrics={summary} />
      <section className="summary overview card grid-cols-[38.2%_20%_20%_21.8%]">
        <button className="metric text-left" disabled={!sales.length} onClick={() => select('summary')}>
          <div className="metric-label" style={{ fontWeight: 600 }}>
            Прибыль за период
          </div>
          <div className="flex items-center gap-[33px] pt-[12px]">
            <strong className="text-[96px] leading-none tracking-[-2px]">{money(summary.profit)}</strong>
            <Margin value={summary.marginPercent} />
          </div>
        </button>
        <div className="border-l-2 border-[#dbe1ec] pl-[39px]">
          <Metric label="Выручка">{money(summary.revenue)}</Metric>
        </div>
        <div className="pl-[39px]">
          <Metric label="Себестоимость">{money(summary.cost)}</Metric>
        </div>
        <div className="pl-[39px]">
          <Metric label="Расходы">
            {sales.length && sales.length === summary.salesWithoutExpenses
              ? '—'
              : money(summary.expenseTotal)}
          </Metric>
        </div>
      </section>
      <section className="card table-panel">
        <h2>Прибыль по товарам</h2>
        <Table
          rowKey="productId"
          dataSource={products}
          pagination={false}
          styles={{ header: { cell: { paddingBlock: 14 } }, body: { cell: { paddingBlock: 13 } } }}
          onRow={(row) => ({ onClick: () => select(row.key), className: 'row-action' })}
          columns={[
            {
              title: 'Товар',
              dataIndex: 'name',
              width: '16%',
              render: (name, row) => (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    select(row.key);
                  }}
                >
                  {name}
                </button>
              ),
            },
            { title: 'Выручка', align: 'right', dataIndex: 'revenue', width: '14%', render: money },
            { title: 'Себестоимость', align: 'right', dataIndex: 'cost', width: '20%', render: money },
            {
              title: 'Расходы',
              align: 'right',
              dataIndex: 'expenseTotal',
              width: '15%',
              render: (v, r) => (
                <>
                  {r.sales.length === r.salesWithoutExpenses ? '—' : money(v)}
                  {r.expensesToReview > 0 && <div className="text-[19px] text-orange-900">Нужна сверка</div>}
                </>
              ),
            },
            {
              title: (
                <button onClick={() => sort(!descending)}>
                  Прибыль <ArrowDownOutlined rotate={descending ? 0 : 180} />
                </button>
              ),
              align: 'right',
              dataIndex: 'profit',
              width: '17%',
              render: (value) => <b>{money(value)}</b>,
            },
            { title: 'Маржа', align: 'right', dataIndex: 'marginPercent', render: percent },
            { width: 75, render: () => <RightOutlined style={{ fontSize: 20 }} /> },
          ]}
        />
      </section>
      <div className="grid grid-cols-[minmax(0,1fr)_29.7%] gap-[38px] mt-[30px]">
        <section className="card px-[31px] pt-[17px] pb-[22px]">
          <h2>Расходы по площадкам</h2>
          <div className="grid grid-cols-[16%_1fr_14%_19%] text-[22px] mt-[13px] muted font-semibold text-right">
            <span className="col-start-3">Расходы</span>
            <span>Доля выручки</span>
          </div>
          {platforms.map((row) => (
            <button
              key={row.key}
              onClick={() => select(row.key)}
              className="w-full grid grid-cols-[16%_1fr_14%_19%] text-right items-center h-[67px] border-b last:border-b-0 border-[#dce2ec]"
            >
              <span className="text-left">{row.name}</span>
              <span className="block h-[20px] rounded-full bg-[#e6ebf2]">
                <span
                  style={{
                    width:
                      (row.expenseTotal / Math.max(1, ...platforms.map((p) => p.expenseTotal))) * 91 + '%',
                    background: row.marketplace === 'OZON' ? '#0865ff' : '#8045fb',
                  }}
                  className="block h-full rounded-full"
                />
              </span>
              <span>
                {row.sales.length === row.salesWithoutExpenses ? '—' : money(row.expenseTotal)}
                {row.expensesToReview > 0 && (
                  <span className="block text-[19px] text-orange-900">Нужна сверка</span>
                )}
              </span>
              <span>{row.sales.length === row.salesWithoutExpenses ? '—' : percent(row.expensePercent)}</span>
            </button>
          ))}
          {!platforms.length && <p className="muted mt-6">Нет продаж за период</p>}
        </section>
        <section className="card px-[37px] pt-[17px] pb-[24px]">
          <h2>В товарных остатках</h2>
          <div className="font-bold text-[62px] mt-[16px] leading-[1.14]">
            {money(s.inventory.reduce((n, x) => n + x.value, 0))}
          </div>
          <div className="muted mt-[6px]">
            {quantityLabel(units, 'единица', 'единицы', 'единиц')} ·{' '}
            {quantityLabel(count, 'товар', 'товара', 'товаров')}
          </div>
          <Link href="/inventory" className="detail-link inline-block mt-[22px]">
            Перейти к остаткам <ArrowRightOutlined />
          </Link>
        </section>
      </div>
      {detail && detail.sales.length > 0 && (
        <Details
          detail={{
            name: detail.name,
            sales: detail.sales,
            metrics: detail,
            period: date(s.from) + ' — ' + date(s.to),
          }}
          onClose={() => select(undefined)}
        />
      )}
    </>
  );
});
