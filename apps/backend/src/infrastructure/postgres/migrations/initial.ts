import { MigrationInterface, QueryRunner } from 'typeorm';

export class Initial1796083200000 implements MigrationInterface {
  async up(query: QueryRunner) {
    await query.query(`
      CREATE TABLE products (
        id uuid PRIMARY KEY,
        name text NOT NULL
      );
      CREATE TABLE marketplace_listings (
        id uuid PRIMARY KEY,
        product_id uuid NOT NULL REFERENCES products,
        marketplace text NOT NULL CHECK (marketplace IN ('OZON', 'WB')),
        external_id text NOT NULL,
        UNIQUE (marketplace, external_id)
      );
      CREATE TABLE receipts (
        id uuid PRIMARY KEY,
        product_id uuid NOT NULL REFERENCES products,
        received_at date NOT NULL,
        quantity integer NOT NULL CHECK (quantity > 0),
        unit_cost bigint NOT NULL CHECK (unit_cost >= 0),
        registration bigint GENERATED ALWAYS AS IDENTITY
      );
      CREATE TABLE sales (
        id uuid PRIMARY KEY,
        marketplace_listing_id uuid NOT NULL REFERENCES marketplace_listings,
        sold_at date NOT NULL,
        quantity integer NOT NULL CHECK (quantity > 0),
        unit_price bigint NOT NULL CHECK (unit_price >= 0),
        registration bigint GENERATED ALWAYS AS IDENTITY
      );
      CREATE TABLE expenses (
        id uuid PRIMARY KEY,
        sale_id uuid NOT NULL REFERENCES sales,
        category text NOT NULL CHECK (category IN ('COMMISSION', 'LOGISTICS', 'ADVERTISING')),
        amount bigint NOT NULL CHECK (amount >= 0)
      );
    `);
  }

  async down(query: QueryRunner) {
    await query.query('DROP TABLE expenses, sales, receipts, marketplace_listings, products');
  }
}
