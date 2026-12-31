'use client';
import { observer } from 'mobx-react-lite';
import { useState } from 'react';
import { Table } from 'antd';
import { ArrowDownOutlined } from '@ant-design/icons';
import { useStore } from '@/components/Shell';
import { Toolbar, Metric } from '@/components/ReportUI';
import { money, date } from '@/shared/format';
export default observer(function Receipts() {
  const s = useStore(),
    [desc, sort] = useState(true);
  return (
    <>
      <Toolbar title="Поступления" products />
      <section className="card summary three">
        <Metric label="Стоимость поступлений">
          {money(s.receipts.reduce((n, x) => n + x.totalCost, 0))}
        </Metric>
        <Metric label="Поступило">{s.receipts.reduce((n, x) => n + x.quantity, 0)} шт.</Metric>
        <Metric label="Товаров">{new Set(s.receipts.map((x) => x.productId)).size}</Metric>
      </section>
      <section className="card table-panel">
        <h2>История поступлений</h2>
        <Table
          rowKey="id"
          dataSource={desc ? s.receipts : [...s.receipts].reverse()}
          pagination={false}
          columns={[
            {
              title: (
                <button onClick={() => sort(!desc)}>
                  Дата <ArrowDownOutlined rotate={desc ? 0 : 180} />
                </button>
              ),
              dataIndex: 'date',
              width: '19%',
              render: date,
            },
            { title: 'Товар', dataIndex: 'name' },
            {
              title: 'Количество',
              align: 'right',
              dataIndex: 'quantity',
              width: '21%',
              render: (n) => n + ' шт.',
            },
            { title: 'Цена закупки', align: 'right', dataIndex: 'unitCost', width: '21%', render: money },
            {
              title: 'Стоимость',
              align: 'right',
              dataIndex: 'totalCost',
              width: '21%',
              render: (t) => <b>{money(t)}</b>,
            },
          ]}
        />
      </section>
    </>
  );
});
