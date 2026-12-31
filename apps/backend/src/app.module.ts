import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Accounting } from './application/ports/repositories/accounting';
import { GetReport } from './application/use-cases/get-report';
import { RecordOperations } from './application/use-cases/record-operations';
import { databaseOptions } from './infrastructure/postgres/database';
import { PostgresAccounting } from './infrastructure/postgres/repositories/accounting';
import { OperationsController, ReportsController } from './interfaces/http/controller';

@Module({
  imports: [TypeOrmModule.forRoot(databaseOptions())],
  controllers: [ReportsController, OperationsController],
  providers: [
    { provide: Accounting, useFactory: (db: DataSource) => new PostgresAccounting(db), inject: [DataSource] },
    { provide: GetReport, useFactory: (db: Accounting) => new GetReport(db), inject: [Accounting] },
    {
      provide: RecordOperations,
      useFactory: (db: Accounting) => new RecordOperations(db),
      inject: [Accounting],
    },
  ],
})
export class AppModule {}
