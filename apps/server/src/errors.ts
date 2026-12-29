import type { DomainError } from '@store-layout/core';

export interface ErrorDetail {
  code: string;
  message: string;
  /** Line of an imported file. */
  line?: number;
}

/** Every failed request answers `{ errors: ErrorDetail[] }`. */
export class ApiError extends Error {
  readonly status: number;
  readonly errors: readonly ErrorDetail[];

  constructor(status: number, errors: readonly ErrorDetail[]) {
    super(errors.map((e) => e.message).join(' '));
    this.status = status;
    this.errors = errors;
  }
}

export function notFound(what: string): ApiError {
  return new ApiError(404, [{ code: 'NOT_FOUND', message: `${what} not found.` }]);
}

export function conflict(code: string, message: string): ApiError {
  return new ApiError(409, [{ code, message }]);
}

/** Throws a 422 when a core validator reported broken rules. */
export function assertValid(errors: readonly DomainError[]): void {
  if (errors.length > 0) throw new ApiError(422, errors);
}

export function found<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw notFound(what);
  return value;
}
