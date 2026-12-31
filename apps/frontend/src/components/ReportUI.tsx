'use client';
import { DatePicker, Select, Alert } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import { observer } from 'mobx-react-lite';
import dayjs from 'dayjs';
import { useStore } from './Shell';
import { platform, percent } from '@/shared/format';
import type { MetricsDto, SaleDto } from '@/context/api/generated/client';
export const Toolbar = observer(function Toolbar({
  title,
  stock = false,
  products = false,
  platforms = false,
}: {
  title: string;
  stock?: boolean;
  products?: boolean;
  platforms?: boolean;
}) {
  const s = useStore();
  return (
    <div className="toolbar">
      <h1>{title}</h1>
      <div className="flex items-center gap-[36px]">
        {stock ? (
          <DatePicker
            style={{ width: 285 }}
            format="DD.MM.YYYY"
            value={dayjs(s.to)}
            allowClear={false}
            onChange={(d) => {
              if (!d) return;
              const to = d.format('YYYY-MM-DD');
              s.setPeriod(to < s.from ? to : s.from, to);
            }}
          />
        ) : (
          <DatePicker.RangePicker
            style={{ width: 458 }}
            format="DD.MM.YYYY"
            value={[dayjs(s.from), dayjs(s.to)]}
            allowClear={false}
            onChange={(dates) => {
              if (dates?.[0] && dates[1])
                s.setPeriod(dates[0].format('YYYY-MM-DD'), dates[1].format('YYYY-MM-DD'));
            }}
          />
        )}
        {products && (
          <Select
            aria-label="Товар"
            style={{ width: 212 }}
            value={s.product}
            onChange={s.setProduct}
            options={[
              { value: '', label: 'Все товары' },
              ...s.products.map(({ id, name }) => ({ label: name, value: id })),
            ]}
          />
        )}
        {platforms && (
          <Select
            aria-label="Площадка"
            style={{ width: 268 }}
            value={s.market}
            onChange={s.setMarket}
            options={[
              { value: '', label: 'Все площадки' },
              ...s.markets.map((m) => ({ label: platform(m), value: m })),
            ]}
          />
        )}
      </div>
    </div>
  );
});
export function Metric({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="metric">
      <div className="metric-label">{label}</div>
      <div className="metric-value">{children}</div>
    </div>
  );
}
export function Margin({ value }: { value: number | null }) {
  return (
    <span
      className={
        'rounded-[9px] text-[24px] leading-[1.3] tracking-normal font-medium px-[18px] py-[10px] ' +
        (value === null
          ? 'bg-gray-100 text-gray-700'
          : value < 0
            ? 'bg-red-50 text-red-800'
            : 'bg-[#dcf9e6] text-[#00641c]')
      }
    >
      {value === null ? 'Маржа —' : percent(value) + ' маржа'}
    </span>
  );
}
export function ExpenseStatus({ sale, compact = false }: { sale: SaleDto; compact?: boolean }) {
  const review = sale.expensesToReview > 0;
  const confirmed = sale.expenseStatus === 'CONFIRMED';
  const labels = compact
    ? { WAITING: 'Ожидаются', PARTIAL: 'Частичные', CONFIRMED: 'Подтверждены' }
    : { WAITING: 'Расходы ожидаются', PARTIAL: 'Расходы частичные', CONFIRMED: 'Расходы подтверждены' };
  return (
    <span
      className={
        'inline-block rounded-[6px] text-[19px] font-medium leading-[25px] px-2 whitespace-nowrap ' +
        (review
          ? 'bg-orange-100 text-orange-900'
          : confirmed
            ? 'bg-green-50 text-green-800'
            : 'bg-[#fff4d8] text-[#995100]')
      }
    >
      {review ? 'Нужна сверка' : labels[sale.expenseStatus]}
    </span>
  );
}

export function Pending({ metrics }: { metrics: MetricsDto }) {
  const {
    salesWithoutExpenses: waiting,
    salesWithPartialExpenses: partial,
    expensesToReview: review,
  } = metrics;
  if (!waiting && !partial && !review) return null;
  let title = 'Прибыль предварительная. Не по всем продажам поступили расходы.';
  if (review) {
    title = 'Прибыль предварительная. Нужна сверка расходов (' + review + '). Откройте детализацию продаж.';
  } else if (partial) {
    title = 'Прибыль предварительная. Продаж с частичными расходами — ' + partial + '.';
    if (waiting) title += ' Ожидают расходов — ' + waiting + '.';
  } else if (waiting === 3) {
    title = 'Прибыль предварительная. Расходы по трём продажам ещё не поступили.';
  }
  return (
    <Alert
      showIcon
      icon={<InfoCircleOutlined />}
      type="warning"
      styles={{ root: { minHeight: 64, marginBottom: 26, paddingInline: 26 }, icon: { fontSize: 34 } }}
      title={title}
    />
  );
}
