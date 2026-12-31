const rubles = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
export const money = (kopecks: number) => rubles.format(kopecks / 100).replace(/^-/, '−') + ' ₽';
export const percent = (n: number | null) => (n === null ? '—' : n.toFixed(2).replace('.', ',') + '%');
export const date = (iso: string) => iso.split('-').reverse().join('.');
export const platform = (key: string) => (key === 'OZON' ? 'Ozon' : 'Wildberries');
