import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { GetReport } from '../../application/use-cases/get-report';
import { RecordOperations } from '../../application/use-cases/record-operations';
import {
  ConfirmExpenses,
  ResolveExpense,
  AsOf,
  CreateExpense,
  CreateReceipt,
  CreateSale,
  Identifier,
  Period,
  SalesFilter,
} from './requests';
import { ConflictDto, InventoryDto, ProductDto, ReceiptDto, ReportDto, SaleDto } from './responses';

function period(filter: Period) {
  if (filter.from && filter.to && filter.from > filter.to) {
    throw new BadRequestException('Начало периода позже окончания.');
  }
  return filter;
}

@ApiTags('Reports')
@ApiBadRequestResponse({ description: 'Некорректный период или параметры фильтра' })
@Controller()
export class ReportsController {
  constructor(private readonly reports: GetReport) {}

  @Get('products')
  @ApiOperation({ summary: 'Каталог товаров с карточками площадок' })
  @ApiOkResponse({ type: [ProductDto] })
  products(): Promise<ProductDto[]> {
    return this.reports.products();
  }

  @Get('receipts')
  @ApiOperation({ summary: 'Поступления за период' })
  @ApiOkResponse({ type: [ReceiptDto] })
  receipts(@Query() filter: Period): Promise<ReceiptDto[]> {
    return this.reports.receipts(period(filter));
  }

  @Get('sales')
  @ApiOperation({ summary: 'Продажи с расходами и детализацией FIFO' })
  @ApiOkResponse({ type: [SaleDto] })
  async sales(@Query() filter: SalesFilter): Promise<SaleDto[]> {
    period(filter);
    return (await this.reports.report(filter)).sales;
  }

  @Get('inventory')
  @ApiOperation({ summary: 'Остатки и их стоимость на конец дня' })
  @ApiOkResponse({ type: [InventoryDto] })
  async inventory(@Query() filter: AsOf): Promise<InventoryDto[]> {
    return (await this.reports.report(filter)).inventory;
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Финансовая аналитика, продажи за период и общий склад на конец периода' })
  @ApiOkResponse({ type: ReportDto })
  analytics(@Query() filter: SalesFilter): Promise<ReportDto> {
    period(filter);
    return this.reports.report(filter);
  }
}

@ApiTags('Operations')
@ApiConflictResponse({ type: ConflictDto })
@ApiBadRequestResponse({ description: 'Ошибка валидации' })
@ApiNotFoundResponse({ description: 'Товар, карточка или продажа не найдены' })
@Controller()
export class OperationsController {
  constructor(private readonly commands: RecordOperations) {}

  @ApiCreatedResponse({ type: Identifier, description: 'Операция зарегистрирована или получена повторно' })
  @Post('receipts')
  @ApiOperation({ summary: 'Добавить поступление' })
  receipt(@Body() receipt: CreateReceipt) {
    return this.commands.record(receipt);
  }

  @ApiCreatedResponse({ type: Identifier, description: 'Операция зарегистрирована или получена повторно' })
  @Post('sales')
  @ApiOperation({ summary: 'Добавить продажу' })
  sale(@Body() sale: CreateSale) {
    return this.commands.record(sale);
  }

  @ApiCreatedResponse({ type: Identifier, description: 'Операция зарегистрирована или получена повторно' })
  @Post('sales/:saleId/expenses')
  @ApiOperation({ summary: 'Зарегистрировать расход по продаже' })
  expense(@Param('saleId', ParseUUIDPipe) saleId: string, @Body() expense: CreateExpense) {
    return this.commands.addExpense({ ...expense, saleId: saleId.toLowerCase() });
  }

  @ApiCreatedResponse({ type: Identifier })
  @Post('sales/:saleId/expenses/:expenseId/resolve')
  @ApiOperation({ summary: 'Решить, относятся ли две строки к одному расходу' })
  resolve(
    @Param('saleId', ParseUUIDPipe) saleId: string,
    @Param('expenseId', ParseUUIDPipe) expenseId: string,
    @Body() input: ResolveExpense,
  ) {
    return this.commands.resolve(
      saleId.toLowerCase(),
      expenseId.toLowerCase(),
      input.matchedExpenseId,
      input.decision,
    );
  }

  @ApiCreatedResponse({ type: Identifier })
  @Post('sales/:saleId/expenses/confirm')
  @ApiOperation({ summary: 'Подтвердить полноту проверенного набора расходов' })
  confirm(@Param('saleId', ParseUUIDPipe) saleId: string, @Body() input: ConfirmExpenses) {
    return this.commands.confirm(
      saleId.toLowerCase(),
      input.expenseIds.map((id) => id.toLowerCase()),
    );
  }
}
