export class PrecisionError extends Error {
  constructor() {
    super('Сумма в копейках превышает точность целого числа.');
  }
}

// All monetary operations use non-negative inputs until the final profit subtraction.
export function exact(value: number): number {
  if (!Number.isSafeInteger(value)) throw new PrecisionError();
  return value;
}

export function sum<T>(items: T[], amount: (item: T) => number): number {
  return items.reduce((total, item) => exact(total + amount(item)), 0);
}
