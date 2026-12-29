import type { Shelf, Store } from '@store-layout/core';
import { useCallback, useEffect, useState } from 'react';

export type StoreSummary = Pick<Store, 'id' | 'name' | 'width' | 'height'>;
export type StoreDetail = Store & { shelves: Shelf[] };

export interface ApiErrorDetail {
  code: string;
  message: string;
  line?: number;
}

export class ApiFailure extends Error {
  readonly errors: ApiErrorDetail[];

  constructor(errors: ApiErrorDetail[]) {
    super(errors.map((e) => e.message).join(' '));
    this.errors = errors;
  }
}

export async function api<T = void>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  body?: object | string,
): Promise<T> {
  const init: RequestInit = { method };
  if (body !== undefined) {
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
    init.headers = { 'Content-Type': typeof body === 'string' ? 'text/csv' : 'application/json' };
  }
  let response: Response;
  let text: string;
  try {
    response = await fetch(`/api${path}`, init);
    text = await response.text();
  } catch {
    throw unreachable();
  }
  let data: unknown;
  try {
    data = text === '' ? undefined : JSON.parse(text);
  } catch {
    throw unreachable();
  }
  if (response.ok) return data as T;
  const errors = (data as { errors?: ApiErrorDetail[] } | undefined)?.errors;
  throw errors ? new ApiFailure(errors) : unreachable();
}

/** Turns anything thrown into a list that <ErrorList> can show. */
export function toErrors(error: unknown): ApiErrorDetail[] {
  if (error instanceof ApiFailure) return error.errors;
  return [{ code: 'UNKNOWN', message: error instanceof Error ? error.message : String(error) }];
}

export interface Resource<T> {
  data: T | undefined;
  errors: ApiErrorDetail[];
  reload: () => Promise<void>;
}

/** Loads a GET endpoint. Pass null to load nothing. Old data stays visible while reloading. */
export function useResource<T>(path: string | null): Resource<T> {
  const [state, setState] = useState<{ path: string | null; data?: T; errors: ApiErrorDetail[] }>({
    path: null,
    errors: [],
  });

  const load = useCallback(
    async (isCurrent: () => boolean) => {
      if (path === null) return;
      try {
        const data = await api<T>('GET', path);
        if (isCurrent()) setState({ path, data, errors: [] });
      } catch (error) {
        if (isCurrent()) setState({ path, errors: toErrors(error) });
      }
    },
    [path],
  );

  useEffect(() => {
    let current = true;
    void load(() => current);
    return () => {
      current = false;
    };
  }, [load]);

  const reload = useCallback(() => load(() => true), [load]);
  const matches = state.path === path;
  return { data: matches ? state.data : undefined, errors: matches ? state.errors : [], reload };
}

/** Runs a mutation, tracking its errors and whether it is in progress. */
export function useAction(): {
  errors: ApiErrorDetail[];
  busy: boolean;
  run: (work: () => Promise<unknown>) => Promise<boolean>;
  clear: () => void;
} {
  const [errors, setErrors] = useState<ApiErrorDetail[]>([]);
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (work: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await work();
      setErrors([]);
      return true;
    } catch (error) {
      setErrors(toErrors(error));
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  const clear = useCallback(() => setErrors([]), []);
  return { errors, busy, run, clear };
}

function unreachable(): ApiFailure {
  return new ApiFailure([{ code: 'UNREACHABLE', message: 'Cannot reach the server. Check that it is running.' }]);
}
