import { ReconciliationError } from '../../domain/sales/sale';
import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { NotFound, IdConflict } from '../../application/ports/repositories/accounting';
import { StockDeficit } from '../../domain/inventory/fifo-calculator';
import { PrecisionError } from '../../domain/money';

@Catch(ReconciliationError, NotFound, IdConflict, StockDeficit, PrecisionError)
export class AccountingErrors implements ExceptionFilter {
  constructor(private readonly adapter: HttpAdapterHost) {}

  catch(
    error: ReconciliationError | NotFound | IdConflict | StockDeficit | PrecisionError,
    host: ArgumentsHost,
  ) {
    const status = error instanceof NotFound ? 404 : error instanceof PrecisionError ? 400 : 409;
    const details =
      error instanceof StockDeficit
        ? { code: 'STOCK_DEFICIT', date: error.date, missing: error.missing, productId: error.productId }
        : error instanceof IdConflict
          ? { code: 'ID_CONFLICT' }
          : error instanceof ReconciliationError
            ? { code: 'RECONCILIATION_CONFLICT' }
            : {};
    this.adapter.httpAdapter.reply(
      host.switchToHttp().getResponse(),
      { message: error.message, ...details },
      status,
    );
  }
}
