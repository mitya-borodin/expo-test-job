import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { databaseOptions } from './infrastructure/postgres/database';
import { seed } from './infrastructure/postgres/demo';

async function main() {
  const operation = process.argv[2];
  const db = await new DataSource(databaseOptions()).initialize();
  try {
    if (operation === 'migrate') await db.runMigrations();
    else if (operation === 'seed' || operation === 'sales' || operation === 'expenses')
      await seed(db, operation);
    else throw new Error('Неизвестная команда.');
  } finally {
    await db.destroy();
  }
}

main().catch((error: Error) => {
  console.error(error.name, error.message);
  process.exitCode = 1;
});
