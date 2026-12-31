'use client';
import { createContext, useContext, useState, useRef, useEffect } from 'react';
import { Alert, Spin, App, Button, ConfigProvider, Dropdown } from 'antd';
import ruRU from 'antd/locale/ru_RU';
import { DownOutlined, PlusOutlined } from '@ant-design/icons';
import 'dayjs/locale/ru';
import { observer } from 'mobx-react-lite';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { theme } from '@/styles/theme';
import { RootStore } from '@/context/store/root-store';
import OperationDrawer from './OperationDrawer';

const Context = createContext<RootStore | null>(null);
export function useStore() {
  return useContext(Context)!;
}
const routes = [
  ['/', 'Обзор'],
  ['/sales', 'Продажи'],
  ['/receipts', 'Поступления'],
  ['/inventory', 'Остатки'],
];
function Frame({ children }: { children: React.ReactNode }) {
  const [store] = useState(() => new RootStore());
  const path = usePathname(),
    router = useRouter();
  const [sale, setSale] = useState(false),
    [receipt, setReceipt] = useState(false),
    [review, setReview] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const { message } = App.useApp();
  function close() {
    if (receipt) {
      setReceipt(false);
      if (sale) {
        router.push('/sales');
        setReview(false);
        return;
      }
    }
    setSale(false);
    setReview(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }
  const key = store.filterKey;
  const ready = store.readyKey === path + key;
  const refresh = store.refreshKey;
  useEffect(() => {
    void store.load(path);
  }, [store, path, key, refresh]);
  useEffect(() => {
    // A commission can arrive before logistics and advertising for the same sale.
    if (path !== '/' && path !== '/sales') return;
    const id = setInterval(() => {
      if (!document.hidden && !store.loading && !store.error) void store.load(path);
    }, 5000);
    return () => clearInterval(id);
  }, [store, path]);
  const [missingProduct, setMissingProduct] = useState('');
  function saved() {
    message.success(receipt ? 'Поступление добавлено' : 'Продажа добавлена');
    close();
    store.refresh();
  }
  const actions = {
    onClose: close,
    products: store.products,
    onSaved: saved,
    onReceipts: () => {
      setReview(true);
      router.push('/receipts');
    },
    onAddReceipt: (productId: string) => {
      setMissingProduct(productId);
      setReceipt(true);
      router.push('/receipts');
    },
  };
  return (
    <Context.Provider value={store}>
      <header className="top" inert={receipt || (sale && !review)}>
        <Link href="/" className="brand">
          <i />
          EXPIM
        </Link>
        <nav aria-label="Разделы">
          {routes.map(([url, label]) => (
            <Link key={url} href={url} aria-current={path === url ? 'page' : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-6">
          {review && (
            <Button
              onClick={() => {
                setReview(false);
                router.push('/sales');
              }}
            >
              Вернуться к продаже
            </Button>
          )}
          <Dropdown
            trigger={['click']}
            menu={{
              items: [
                { key: 'sale', label: 'Новая продажа' },
                { key: 'receipt', label: 'Новое поступление' },
                { type: 'divider' },
                { key: 'reload', label: 'Обновить данные' },
              ],
              onClick: ({ key }) => {
                if (key === 'receipt') {
                  setMissingProduct('');
                  setReceipt(true);
                } else if (key === 'sale') {
                  setSale(true);
                  setReview(false);
                } else {
                  void store.load(path);
                }
              },
            }}
          >
            <Button
              disabled={!store.products.length}
              ref={trigger}
              type="primary"
              icon={<PlusOutlined />}
              style={{ width: 224, fontSize: 27 }}
            >
              Добавить <DownOutlined style={{ fontSize: 21 }} />
            </Button>
          </Dropdown>
        </div>
      </header>
      <main>
        {store.error && (
          <Alert
            className="mt-8"
            showIcon
            type="error"
            title="Не удалось загрузить данные"
            description={store.error}
            action={<Button onClick={() => void store.load(path)}>Повторить</Button>}
          />
        )}
        {ready && children}
        {!ready && !store.error && (
          <div className="py-24 text-center">
            <Spin size="large" aria-label="Загрузка" />
          </div>
        )}
      </main>
      {sale && <OperationDrawer {...actions} kind="sale" open={!receipt && !review} />}
      {receipt && <OperationDrawer {...actions} kind="receipt" defaultProduct={missingProduct} open />}
    </Context.Provider>
  );
}
const ObservedFrame = observer(Frame);
export default function Shell({ children }: { children: React.ReactNode }) {
  return (
    <ConfigProvider theme={theme} locale={ruRU}>
      <App component={false}>
        <ObservedFrame>{children}</ObservedFrame>
      </App>
    </ConfigProvider>
  );
}
