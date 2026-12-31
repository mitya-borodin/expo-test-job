import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Marketplace } from '../../domain/catalog/product';
import { CreateExpense, CreateReceipt, Identifier } from './requests';

class ListingDto extends Identifier {
  @ApiProperty({ format: 'uuid' }) productId!: string;
  @ApiProperty({ enum: Marketplace }) marketplace!: Marketplace;
  @ApiProperty() externalId!: string;
}

export class ProductDto extends Identifier {
  @ApiProperty() name!: string;
  @ApiProperty({ type: [ListingDto] }) listings!: ListingDto[];
}

export class ReceiptDto extends CreateReceipt {
  @ApiProperty() name!: string;
  @ApiProperty() totalCost!: number;
}

class LotDto extends CreateReceipt {
  @ApiProperty() remaining!: number;
  @ApiProperty() value!: number;
}

export class InventoryDto {
  @ApiProperty({ format: 'uuid' }) productId!: string;
  @ApiProperty() name!: string;
  @ApiProperty() quantity!: number;
  @ApiProperty() value!: number;
  @ApiProperty({ type: [LotDto] }) lots!: LotDto[];
}

class BreakdownDto {
  @ApiProperty() COMMISSION!: number;
  @ApiProperty() LOGISTICS!: number;
  @ApiProperty() ADVERTISING!: number;
}

class MetricsDto {
  @ApiProperty() revenue!: number;
  @ApiProperty() cost!: number;
  @ApiProperty() expenseTotal!: number;
  @ApiProperty() breakdown!: BreakdownDto;
  @ApiProperty() profit!: number;
  @ApiProperty({ type: Number, nullable: true }) marginPercent!: number | null;
  @ApiProperty({ type: Number, nullable: true }) expensePercent!: number | null;
  @ApiProperty() salesWithPartialExpenses!: number;
  @ApiProperty() expensesToReview!: number;
  @ApiProperty() salesWithoutExpenses!: number;
}

class ProductMetrics extends MetricsDto {
  @ApiProperty({ format: 'uuid' }) productId!: string;
  @ApiProperty() name!: string;
}

class PlatformMetrics extends MetricsDto {
  @ApiProperty({ enum: Marketplace }) marketplace!: Marketplace;
}

class AllocationDto {
  @ApiProperty({ format: 'uuid' }) receiptId!: string;
  @ApiProperty({ format: 'date' }) date!: string;
  @ApiProperty() quantity!: number;
  @ApiProperty() unitCost!: number;
  @ApiProperty() totalCost!: number;
}

class ExpenseDto extends CreateExpense {
  @ApiProperty({ enum: ['MANUAL', 'MARKETPLACE'] }) source!: 'MANUAL' | 'MARKETPLACE';
  @ApiProperty({ enum: ['COUNTED', 'REVIEW', 'DUPLICATE'] }) state!: 'COUNTED' | 'REVIEW' | 'DUPLICATE';
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) matchedExpenseId!: string | null;
  @ApiProperty({ format: 'uuid' }) saleId!: string;
}

export class SaleDto extends ProductMetrics {
  @ApiProperty({ enum: ['WAITING', 'PARTIAL', 'CONFIRMED'] }) expenseStatus!:
    | 'WAITING'
    | 'PARTIAL'
    | 'CONFIRMED';
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) listingId!: string;
  @ApiProperty({ enum: Marketplace }) marketplace!: Marketplace;
  @ApiProperty({ format: 'date' }) date!: string;
  @ApiProperty() quantity!: number;
  @ApiProperty() unitPrice!: number;
  @ApiProperty({ type: [ExpenseDto] }) expenses!: ExpenseDto[];
  @ApiProperty({ type: [AllocationDto] }) allocations!: AllocationDto[];
}

export class ReportDto {
  @ApiProperty() summary!: MetricsDto;
  @ApiProperty({ type: [ProductMetrics] }) products!: ProductMetrics[];
  @ApiProperty({ type: [PlatformMetrics] }) marketplaces!: PlatformMetrics[];
  @ApiProperty({ type: [InventoryDto] }) inventory!: InventoryDto[];
  @ApiProperty({ type: [SaleDto] }) sales!: SaleDto[];
}

export class ConflictDto {
  @ApiProperty({ enum: ['STOCK_DEFICIT', 'ID_CONFLICT', 'RECONCILIATION_CONFLICT'] }) code!: string;
  @ApiProperty() message!: string;
  @ApiPropertyOptional({ format: 'uuid' }) productId?: string;
  @ApiPropertyOptional({ format: 'date' }) date?: string;
  @ApiPropertyOptional() missing?: number;
}
