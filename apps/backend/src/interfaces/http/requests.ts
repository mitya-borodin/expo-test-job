import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsIn,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsUUID,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { Marketplace } from '../../domain/catalog/product';
import { ExpenseCategory } from '../../domain/sales/sale';

function Uuid() {
  return applyDecorators(
    ApiProperty({ format: 'uuid' }),
    IsUUID(),
    Transform(({ value }) => (typeof value === 'string' ? value.toLowerCase() : value)),
  );
}

function Day() {
  return applyDecorators(Matches(/^\d{4}-\d{2}-\d{2}$/), IsDateString({ strict: true }));
}

function Money() {
  return applyDecorators(
    ApiProperty({ type: 'integer', description: 'Целое число копеек', minimum: 0 }),
    IsInt(),
    Min(0),
    Max(Number.MAX_SAFE_INTEGER),
  );
}

export class AsOf {
  @ApiPropertyOptional({ format: 'date' }) @IsOptional() @Day() to?: string;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() productId?: string;
}

export class Period extends AsOf {
  @ApiPropertyOptional({ format: 'date' }) @IsOptional() @Day() from?: string;
}

export class SalesFilter extends Period {
  @ApiPropertyOptional({ enum: Marketplace }) @IsOptional() @IsEnum(Marketplace) marketplace?: Marketplace;
}

export class Identifier {
  @Uuid() id!: string;
}

class Operation extends Identifier {
  @ApiProperty({ format: 'date' }) @Day() date!: string;
  @ApiProperty({ type: 'integer', minimum: 1 }) @IsInt() @Min(1) @Max(2147483647) quantity!: number;
}

export class CreateReceipt extends Operation {
  @Uuid() productId!: string;
  @Money() unitCost!: number;
}

export class CreateSale extends Operation {
  @Uuid() listingId!: string;
  @Money() unitPrice!: number;
}

export class CreateExpense extends Identifier {
  @ApiProperty({ enum: ExpenseCategory }) @IsEnum(ExpenseCategory) category!: ExpenseCategory;
  @Money() amount!: number;
}

export class ResolveExpense {
  @Uuid() matchedExpenseId!: string;
  @ApiProperty({ enum: ['DUPLICATE', 'SEPARATE'] })
  @IsIn(['DUPLICATE', 'SEPARATE'])
  decision!: 'DUPLICATE' | 'SEPARATE';
}

export class ConfirmExpenses {
  @ApiProperty({ type: [String], description: 'UUID всех строк расходов, включая исключённые' })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  expenseIds!: string[];
}
