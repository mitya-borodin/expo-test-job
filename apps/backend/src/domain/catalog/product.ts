export enum Marketplace {
  OZON = 'OZON',
  WB = 'WB',
}

export interface Listing {
  id: string;
  productId: string;
  marketplace: Marketplace;
  externalId: string;
}

export interface Product {
  id: string;
  name: string;
  listings: Listing[];
}
