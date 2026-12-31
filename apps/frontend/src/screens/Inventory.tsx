'use client';
import { observer } from 'mobx-react-lite';
import { Table, ConfigProvider } from 'antd';
import { RightOutlined } from '@ant-design/icons';
import { useStore } from '@/components/Shell';
import { Toolbar, Metric } from '@/components/ReportUI';
import { money, date } from '@/shared/format';
export default observer(function Inventory() {
  const s = useStore();
  const rows = s.inventory.map((r) => ({ ...r, received: r.lots.reduce((n, l) => n + l.quantity, 0) }));
  return (
    <>
      <Toolbar title="Остатки" products stock />
      <section className="card summary three">
        <Metric label="Стоимость остатков">{money(rows.reduce((n, x) => n + x.value, 0))}</Metric>
        <Metric label="На складе">{rows.reduce((n, x) => n + x.quantity, 0)} шт.</Metric>
        <Metric label="Товаров">{rows.filter((x) => x.quantity > 0).length}</Metric>
      </section>
      <section className="card table-panel">
        <h2>Остатки по товарам</h2>
        <ConfigProvider theme={{ components: { Table: { rowExpandedBg: '#fff', cellPaddingBlock: 21 } } }}>
          <Table
            rowKey="productId"
            dataSource={rows}
            pagination={false}
            expandable={{
              expandRowByClick: true,
              columnWidth: 68,
              expandIcon: ({ record, onExpand, expanded }) => (
                <button
                  aria-expanded={expanded}
                  aria-label={'Партии · ' + record.name}
                  onClick={(e) => {
                    e.stopPropagation();
                    onExpand(record, e);
                  }}
                >
                  <RightOutlined style={{ fontSize: 22 }} rotate={expanded ? 90 : 0} />
                </button>
              ),
              expandedRowRender: (r) => (
                <ConfigProvider
                  theme={{
                    components: {
                      Table: { headerBg: '#edf3fb', colorBgContainer: '#f7faff', cellPaddingBlock: 15 },
                    },
                  }}
                >
                  <div className="rounded-xl border-2 border-[#dce4ef] overflow-hidden">
                    <Table
                      rowKey="id"
                      dataSource={r.lots}
                      pagination={false}
                      columns={[
                        { title: 'Дата поступления', dataIndex: 'date', render: date, width: '29%' },
                        {
                          title: 'Цена закупки',
                          dataIndex: 'unitCost',
                          align: 'right',
                          render: money,
                          width: '23%',
                        },
                        {
                          title: 'Осталось',
                          align: 'right',
                          render: (_, lot) => lot.remaining + ' из ' + lot.quantity,
                          width: '21%',
                        },
                        { title: 'Стоимость', align: 'right', dataIndex: 'value', render: money },
                      ]}
                    />
                  </div>
                </ConfigProvider>
              ),
            }}
            columns={[
              { title: 'Товар', dataIndex: 'name', width: '21%' },
              { title: 'Поступило', align: 'right', dataIndex: 'received', render: (n) => n + ' шт.' },
              { title: 'Продано', align: 'right', render: (_, r) => r.received - r.quantity + ' шт.' },
              { title: 'Остаток', align: 'right', dataIndex: 'quantity', render: (n) => n + ' шт.' },
              { title: 'Стоимость', align: 'right', dataIndex: 'value', render: money },
            ]}
          />
        </ConfigProvider>
      </section>
    </>
  );
});
