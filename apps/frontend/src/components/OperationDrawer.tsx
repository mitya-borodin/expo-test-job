'use client';

import { register, Unconfirmed, type Operation, type Deficit } from '@/context/api/operations';
import type { ProductDto, ListingDto } from '@/context/api/generated/client';
import { platform } from '@/shared/format';
import { useRef, useState } from 'react';
import { Alert, Button, ConfigProvider, DatePicker, Drawer, Form, InputNumber, Select } from 'antd';
import { CloseCircleOutlined, CloseOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';

type Fields = {
  date: Dayjs;
  productId: string;
  marketplace?: ListingDto['marketplace'];
  quantity: number;
  price: number;
};

type Props = {
  kind: 'sale' | 'receipt';
  open: boolean;
  onClose: () => void;
  products: ProductDto[];
  defaultProduct?: string;
  onSaved: () => void;
  onReceipts: () => void;
  onAddReceipt: (productId: string) => void;
};

const required = { required: true, message: 'Заполните поле' };
const rubles = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
const fieldWidth = { width: '100%' };
const pair = 'grid grid-cols-2 gap-[36px]';
const formatInput =
  (unit: string) => (value: number | string | undefined, info: { userTyping: boolean; input: string }) => {
    if (info.userTyping) return info.input;
    return value == null || value === '' ? '' : rubles.format(Number(value)) + ' ' + unit;
  };

export default function OperationDrawer({
  kind,
  open,
  onClose,
  products,
  defaultProduct,
  onSaved,
  onReceipts,
  onAddReceipt,
}: Props) {
  const sale = kind === 'sale';
  const [form] = Form.useForm<Fields>();
  const [deficit, setDeficit] = useState<Deficit>();
  const initialValues: Fields = {
    date: dayjs('2026-12-04'),
    productId: defaultProduct || products[0].id,
    marketplace: sale ? products[0].listings[0]?.marketplace : undefined,
    quantity: sale ? 2 : 1,
    price: sale ? 1500 : 930,
  };
  const quantity = Form.useWatch('quantity', form);
  const price = Form.useWatch('price', form);
  const productId = Form.useWatch('productId', form);
  const product = products.find((p) => p.id === productId);
  const name = product?.name;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [unconfirmed, setUnconfirmed] = useState(false);
  const current = useRef<Operation | undefined>(undefined);
  const submitting = useRef(false);
  const market = Form.useWatch('marketplace', form);
  const amount = quantity != null && price != null ? Math.round(price * 100) * quantity : null;

  async function submit(fields: Fields) {
    if (submitting.current) return;
    if (unconfirmed && !current.current) return;
    const listing = products
      .find((p) => p.id === fields.productId)
      ?.listings.find((l) => l.marketplace === fields.marketplace);
    if (sale && !listing) {
      setError('Выберите доступную карточку товара.');
      return;
    }
    const price = Math.round(fields.price * 100);
    if (!Number.isSafeInteger(price) || !Number.isSafeInteger(price * fields.quantity)) {
      setError('Проверьте сумму операции.');
      return;
    }
    if (!current.current) {
      const base = {
        id: crypto.randomUUID(),
        date: fields.date.format('YYYY-MM-DD'),
        quantity: fields.quantity,
      };
      current.current = sale
        ? { ...base, listingId: listing!.id, unitPrice: price }
        : { ...base, productId: fields.productId, unitCost: price };
    }
    submitting.current = true;
    setBusy(true);
    setError('');
    setDeficit(undefined);
    try {
      const result = await register(current.current, unconfirmed);
      current.current = undefined;
      setUnconfirmed(false);
      setDeficit(result);
      if (!result) onSaved();
    } catch (e) {
      if (!(e instanceof Unconfirmed)) current.current = undefined;
      setUnconfirmed(e instanceof Unconfirmed);
      setError((e as Error).message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <ConfigProvider
      theme={{
        components: {
          Form: {
            labelColor: '#333b4c',
            labelFontSize: 26,
            itemMarginBottom: 24,
            verticalLabelPadding: '0 0 11px',
          },
        },
      }}
    >
      <Drawer
        open={open}
        title={sale ? 'Новая продажа' : 'Новое поступление'}
        size={804}
        onClose={() => {
          if (!busy && !unconfirmed) onClose();
        }}
        closable={{ placement: 'end', closeIcon: <CloseOutlined aria-label="Закрыть" /> }}
        styles={{
          root: { top: 86 },
          mask: { backgroundColor: 'rgba(20, 26, 40, .49)' },
          header: { padding: '29px 32px 28px 38px', border: 0 },
          title: { fontSize: 42, fontWeight: 700, lineHeight: '53px', letterSpacing: '-1px' },
          close: { fontSize: 27, color: '#525969', margin: 0 },
          body: { padding: '0 32px 24px 38px' },
          footer: { padding: '29px 32px 31px', borderColor: '#d8deea' },
        }}
        footer={
          <div className="flex justify-end gap-[20px]">
            <Button disabled={busy || unconfirmed} style={{ width: sale ? 154 : 186 }} onClick={onClose}>
              Отмена
            </Button>
            <Button
              loading={busy}
              style={{ width: sale ? 190 : 214 }}
              type="primary"
              htmlType="submit"
              form={kind}
            >
              {unconfirmed ? 'Проверить' : 'Сохранить'}
            </Button>
          </div>
        }
      >
        <Form<Fields>
          disabled={busy || unconfirmed}
          id={kind}
          name={kind}
          form={form}
          layout="vertical"
          initialValues={initialValues}
          requiredMark={false}
          onFinish={submit}
          onValuesChange={() => {
            setError('');
            setDeficit(undefined);
          }}
        >
          <div className={sale ? pair : undefined}>
            <Form.Item name="date" label={sale ? 'Дата продажи' : 'Дата поступления'} rules={[required]}>
              <DatePicker format="DD.MM.YYYY" allowClear={false} style={fieldWidth} />
            </Form.Item>
            {sale && (
              <Form.Item name="marketplace" label="Площадка" rules={[required]}>
                <Select
                  options={[...new Set(products.flatMap((p) => p.listings.map((l) => l.marketplace)))].map(
                    (value) => ({ value, label: platform(value) }),
                  )}
                  onChange={(value) => {
                    if (!product?.listings.some((l) => l.marketplace === value))
                      form.setFieldValue('productId', undefined);
                  }}
                />
              </Form.Item>
            )}
          </div>
          <Form.Item name="productId" label="Товар" rules={[required]}>
            <Select
              options={products.map((p) => ({
                value: p.id,
                label: p.name,
                disabled: sale && !p.listings.some((l) => l.marketplace === market),
              }))}
            />
          </Form.Item>
          <div className={pair}>
            <Form.Item
              name="quantity"
              label="Количество"
              rules={[required, { type: 'integer', min: 1, message: 'Укажите целое количество от 1' }]}
            >
              <InputNumber<number | string>
                controls={false}
                precision={0}
                style={fieldWidth}
                formatter={formatInput('шт.')}
                parser={(value) => value?.replace(/шт\.|\s/g, '') ?? ''}
              />
            </Form.Item>
            <Form.Item
              name="price"
              label={sale ? 'Цена за единицу' : 'Цена закупки за единицу'}
              rules={[required, { type: 'number', min: 0, message: 'Цена не может быть отрицательной' }]}
            >
              <InputNumber<number | string>
                controls={false}
                precision={2}
                style={fieldWidth}
                formatter={formatInput('₽')}
                parser={(value) => value?.replace(/[₽\s]/g, '').replace(',', '.') ?? ''}
              />
            </Form.Item>
          </div>
          <div
            className={
              sale
                ? 'flex items-center justify-between bg-[#edf0f5] rounded-[10px] h-[76px] px-[26px] mt-[4px] text-[32px] font-bold'
                : 'flex items-center justify-between border-t border-[#d6dbe8] mt-[20px] pt-[20px] text-[29px] font-bold'
            }
          >
            {sale ? 'Выручка' : 'Стоимость поступления'}
            <strong className={sale ? 'text-[38px]' : 'text-[47px]'}>
              {amount != null ? rubles.format(amount / 100) + ' ₽' : '—'}
            </strong>
          </div>
          {error && <Alert type="error" showIcon title={error} className="mt-5" />}
          {deficit && (
            <Alert
              type="error"
              showIcon
              icon={<CloseCircleOutlined />}
              title="Продажа не сохранена"
              styles={{
                root: {
                  marginTop: 29,
                  padding: '17px 21px 20px 26px',
                  background: '#ffebed',
                  borderColor: '#ffb8bf',
                },
                icon: { fontSize: 35, marginRight: 22, color: '#cf100d' },
                title: {
                  fontSize: 28,
                  lineHeight: '36px',
                  marginBottom: 8,
                  color: '#be0907',
                  fontWeight: 700,
                },
                description: { fontSize: 24, lineHeight: '31px', color: '#151923' },
              }}
              description={
                <>
                  На {dayjs(deficit.date).format('DD.MM.YYYY')} не хватает {deficit.missing} шт. товара{' '}
                  {name?.replace(/^Товар /, '')}. Если вы пропустили поступление, добавьте его задним числом
                  на фактическую дату и повторите продажу.
                  <div className="flex gap-[20px] mt-[16px]">
                    <Button
                      style={{ flex: 1, fontSize: 23, height: 50, color: '#0865ff' }}
                      onClick={onReceipts}
                    >
                      Посмотреть поступления
                    </Button>
                    <Button
                      style={{ flex: 1, fontSize: 23, height: 50 }}
                      type="primary"
                      onClick={() => {
                        setDeficit(undefined);
                        onAddReceipt(productId);
                      }}
                    >
                      Добавить поступление
                    </Button>
                  </div>
                </>
              }
            />
          )}
        </Form>
      </Drawer>
    </ConfigProvider>
  );
}
