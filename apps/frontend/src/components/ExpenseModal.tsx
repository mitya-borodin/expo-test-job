'use client';

import { useRef, useState } from 'react';
import { Alert, Form, Input, Modal, Select } from 'antd';
import type { CreateExpense, SaleDto } from '@/context/api/generated/client';
import { register, Unconfirmed, type ExpenseOperation } from '@/context/api/operations';
import { date, money, platform } from '@/shared/format';

type Fields = { category: CreateExpense['category']; amount: string };
type Props = { sale: SaleDto; onClose: () => void; onSaved: () => void };

function kopecks(value: string) {
  const match = /^(\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[,.](\d{1,2}))?$/.exec(value.trim());
  if (!match) return;
  const amount = Number(match[1].replace(/\s/g, '') + (match[2] ?? '').padEnd(2, '0'));
  return Number.isSafeInteger(amount) ? amount : undefined;
}

export default function ExpenseModal({ sale, onClose, onSaved }: Props) {
  const [form] = Form.useForm<Fields>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState<ExpenseOperation>();
  const submitting = useRef(false);

  async function submit(fields: Fields) {
    if (submitting.current) return;
    const amount = kopecks(fields.amount);
    if (amount === undefined) return;
    const operation = pending ?? {
      id: crypto.randomUUID(),
      saleId: sale.id,
      date: sale.date,
      category: fields.category,
      amount,
    };
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      await register(operation, !!pending);
      onSaved();
    } catch (e) {
      setPending(e instanceof Unconfirmed ? operation : undefined);
      setError((e as Error).message);
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      centered
      width={640}
      title="Новый расход"
      okText={pending ? 'Проверить' : 'Сохранить'}
      okButtonProps={{ htmlType: 'submit', form: 'expense' }}
      confirmLoading={busy}
      cancelText="Отмена"
      closable={!busy && !pending}
      cancelButtonProps={{ disabled: busy || !!pending }}
      onCancel={() => {
        if (!submitting.current && !pending) onClose();
      }}
    >
      <div className="muted mt-2 mb-5">
        {sale.name} · {date(sale.date)} · {platform(sale.marketplace)}
        <div className="mt-1 text-[21px]">
          Выручка {money(sale.revenue)} · Себестоимость {money(sale.cost)}
        </div>
      </div>
      <Form<Fields>
        form={form}
        id="expense"
        name="expense"
        layout="vertical"
        requiredMark={false}
        disabled={busy || !!pending}
        initialValues={{ category: 'COMMISSION' }}
        onFinish={submit}
        onValuesChange={() => setError('')}
      >
        <Form.Item name="category" label="Категория" rules={[{ required: true, message: 'Выберите категорию' }]}>
          <Select
            options={[
              { value: 'COMMISSION', label: 'Комиссия' },
              { value: 'LOGISTICS', label: 'Логистика' },
              { value: 'ADVERTISING', label: 'Реклама' },
            ]}
          />
        </Form.Item>
        <Form.Item
          name="amount"
          label="Сумма"
          validateTrigger="onBlur"
          rules={[
            {
              async validator(_, value) {
                if (!value?.trim()) throw new Error('Введите сумму');
                if (kopecks(value) === undefined) {
                  throw new Error('Введите неотрицательную сумму с точностью до копейки, например 125,50');
                }
              },
            },
          ]}
        >
          <Input inputMode="decimal" placeholder="0,00" suffix="₽" autoComplete="off" />
        </Form.Item>
        {error && <Alert type="error" showIcon title={error} />}
      </Form>
    </Modal>
  );
}
