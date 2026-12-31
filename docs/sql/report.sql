-- 01. GET /analytics. Реальный запрос TypeORM с подставленным значением $1.
SELECT "ReceiptRow"."id"          AS "ReceiptRow_id",
       "ReceiptRow"."product_id"  AS "ReceiptRow_product_id",
       "ReceiptRow"."received_at" AS "ReceiptRow_received_at",
       "ReceiptRow"."quantity"    AS "ReceiptRow_quantity",
       "ReceiptRow"."unit_cost"   AS "ReceiptRow_unit_cost"
FROM "receipts" "ReceiptRow"
WHERE (("ReceiptRow"."received_at" <= DATE '2026-12-07'))
ORDER BY "ReceiptRow"."registration" ASC;

-- 02. Независимая сверка выручки и расходов площадок. Суммы в рублях.
WITH costs AS (
  SELECT sale_id, SUM(amount) AS amount
  FROM expenses WHERE state = 'COUNTED'
  GROUP BY sale_id
), by_market AS (
  SELECT l.marketplace,
         SUM(s.quantity * s.unit_price) AS revenue,
         SUM(COALESCE(c.amount, 0)) AS fees,
         COUNT(*) FILTER (WHERE NOT s.expenses_confirmed) AS pending
  FROM sales s
  JOIN marketplace_listings l ON l.id = s.marketplace_listing_id
  LEFT JOIN costs c ON c.sale_id = s.id
  WHERE s.sold_at BETWEEN DATE '2026-12-01' AND DATE '2026-12-07'
  GROUP BY l.marketplace
)
SELECT marketplace, ROUND(revenue / 100, 2) AS revenue_rub,
       ROUND(fees / 100, 2) AS fees_rub,
       ROUND(100 * fees / NULLIF(revenue, 0), 2) AS fees_pct,
       pending
FROM by_market
ORDER BY marketplace;

-- 03. Независимая сверка остатков на конец дня по партиям FIFO.
WITH sold AS (
  SELECT l.product_id, SUM(s.quantity) AS units
  FROM sales s
  JOIN marketplace_listings l ON l.id = s.marketplace_listing_id
  WHERE s.sold_at <= DATE '2026-12-07'
  GROUP BY l.product_id
), batches AS (
  SELECT r.*, SUM(quantity) OVER (
    PARTITION BY product_id ORDER BY received_at, registration
    ROWS UNBOUNDED PRECEDING
  ) AS running_units
  FROM receipts r
  WHERE received_at <= DATE '2026-12-07'
), balance AS (
  SELECT b.*, LEAST(b.quantity, GREATEST(0,
    b.running_units - COALESCE(s.units, 0))) AS remaining
  FROM batches b
  LEFT JOIN sold s ON s.product_id = b.product_id
)
SELECT p.name, b.received_at, b.remaining,
       ROUND(b.remaining * b.unit_cost / 100.0, 2) AS value_rub
FROM balance b JOIN products p ON p.id = b.product_id
ORDER BY p.name, b.received_at, b.registration;
