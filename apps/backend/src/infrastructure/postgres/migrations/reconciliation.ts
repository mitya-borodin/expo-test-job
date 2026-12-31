import { MigrationInterface, QueryRunner } from 'typeorm';

export class Reconciliation1796083200001 implements MigrationInterface {
  async up(query: QueryRunner) {
    await query.query(`
      ALTER TABLE sales ADD COLUMN expenses_confirmed boolean NOT NULL DEFAULT false;
      ALTER TABLE expenses
        ADD COLUMN source text NOT NULL DEFAULT 'MANUAL' CHECK (source IN ('MANUAL','MARKETPLACE')),
        ADD COLUMN state text NOT NULL DEFAULT 'COUNTED' CHECK (state IN ('COUNTED','REVIEW','DUPLICATE')),
        ADD COLUMN matched_expense_id uuid REFERENCES expenses(id),
        ADD CONSTRAINT expense_review_valid CHECK (
          (matched_expense_id IS NULL AND state='COUNTED')
          OR (matched_expense_id IS NOT NULL AND source='MANUAL' AND matched_expense_id <> id)
        );

      -- Old CLI data has exactly nine stable ids. Check the original sale,
      -- category and amount too, so no unrelated manual row is reclassified.
      UPDATE expenses e SET source='MARKETPLACE'
      FROM (VALUES
        (41,31,'COMMISSION',30000),(42,31,'LOGISTICS',10000),(43,31,'ADVERTISING',15000),
        (44,32,'COMMISSION',15000),(45,32,'LOGISTICS',5000),(46,32,'ADVERTISING',10000),
        (47,33,'COMMISSION',24000),(48,33,'LOGISTICS',12000),(49,33,'ADVERTISING',8000)
      ) AS demo(id,sale,category,amount)
      WHERE e.id=('00000000-0000-4000-8000-0000000000'||demo.id)::uuid
        AND e.sale_id=('00000000-0000-4000-8000-0000000000'||demo.sale)::uuid
        AND e.category=demo.category AND e.amount=demo.amount;

      UPDATE expenses m SET state='REVIEW', matched_expense_id=p.id
      FROM expenses p WHERE m.source='MANUAL' AND p.source='MARKETPLACE'
        AND m.sale_id=p.sale_id AND m.category=p.category AND m.amount=p.amount;

      UPDATE sales SET expenses_confirmed=true WHERE id IN (
        SELECT sale_id FROM expenses GROUP BY sale_id
        HAVING count(*)=3 AND bool_and(source='MARKETPLACE')
      );
    `);
  }
  async down() {
    throw new Error('Понижение схемы потеряет решения сверки. Используйте копию до миграции.');
  }
}
