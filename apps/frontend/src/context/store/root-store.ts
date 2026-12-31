import { makeAutoObservable, runInAction } from 'mobx';
import { api, deadline, errorText } from '../api/operations';
import type { ProductDto, ReceiptDto, ReportDto, ListingDto, InventoryDto } from '../api/generated/client';

type Market = ListingDto['marketplace'];

export class RootStore {
  from = '2026-12-01';
  to = '2026-12-07';
  product = '';
  market: Market | '' = '';
  products: ProductDto[] = [];
  report!: ReportDto;
  inventory: InventoryDto[] = [];
  receipts: ReceiptDto[] = [];
  error = '';
  loading = false;
  readyKey = '';
  refreshKey = 0;
  private revision = 0;

  constructor() {
    makeAutoObservable(this, {}, { deep: false, autoBind: true });
  }
  get sales() {
    return this.report.sales;
  }
  get markets() {
    return [...new Set(this.products.flatMap((p) => p.listings.map((l) => l.marketplace)))];
  }
  get filterKey() {
    return [this.from, this.to, this.product, this.market].join('|');
  }
  setPeriod(from: string, to: string) {
    this.from = from;
    this.to = to;
  }
  setProduct(id: string) {
    this.product = id;
  }
  setMarket(market: Market | '') {
    this.market = market;
  }

  refresh() {
    this.refreshKey++;
  }

  async load(path: string) {
    const revision = ++this.revision;
    const key = path + this.filterKey;
    const query = { from: this.from, to: this.to, productId: this.product || undefined };
    this.loading = true;
    this.error = '';
    try {
      const [products, result] = await Promise.all([
        this.products.length
          ? this.products
          : api.products.reportsControllerProducts(deadline()).then((r) => r.data),
        path === '/receipts'
          ? api.receipts.reportsControllerReceipts(query, deadline()).then((r) => ({ receipts: r.data }))
          : path === '/inventory'
            ? api.inventory
                .reportsControllerInventory({ to: query.to, productId: query.productId }, deadline())
                .then((r) => ({ inventory: r.data }))
            : api.analytics
                .reportsControllerAnalytics({ ...query, marketplace: this.market || undefined }, deadline())
                .then((r) => ({ report: r.data, inventory: r.data.inventory })),
      ]);
      if (!products || Object.values(result).some((v) => !v)) throw new Error('Пустой ответ');
      runInAction(() => {
        if (this.revision !== revision) return;
        this.products = products;
        Object.assign(this, result);
        this.readyKey = key;
      });
    } catch (error) {
      runInAction(() => {
        if (this.revision === revision) this.error = errorText(error);
      });
    } finally {
      runInAction(() => {
        if (this.revision === revision) this.loading = false;
      });
    }
  }
}
