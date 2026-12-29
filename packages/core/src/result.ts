export type ErrorCode =
  | 'INVALID_VALUE'
  | 'OUT_OF_BOUNDS'
  | 'CELL_NOT_FREE'
  | 'SHELF_OVERLAP'
  | 'LEVEL_TOO_WIDE'
  | 'DOES_NOT_FIT'
  | 'WRONG_STORAGE'
  | 'SLOT_OCCUPIED'
  | 'SLOT_EMPTY'
  | 'OVER_CAPACITY';

/** A broken business rule. Validators return a list; an empty list means valid. */
export interface DomainError {
  code: ErrorCode;
  message: string;
}

export function domainError(code: ErrorCode, message: string): DomainError {
  return { code, message };
}

export function requirePositive(label: string, value: number): DomainError[] {
  return Number.isFinite(value) && value > 0
    ? []
    : [domainError('INVALID_VALUE', `${label} must be greater than 0.`)];
}

export function requirePositiveInteger(label: string, value: number): DomainError[] {
  return Number.isSafeInteger(value) && value > 0
    ? []
    : [domainError('INVALID_VALUE', `${label} must be a whole number greater than 0.`)];
}

export function requireText(label: string, value: string): DomainError[] {
  return value.trim() !== '' ? [] : [domainError('INVALID_VALUE', `${label} is required.`)];
}
