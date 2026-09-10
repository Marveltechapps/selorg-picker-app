import { config } from '../../constants/config';
import { storageService } from '../storage/storageService';
import type { PaginationMeta } from '../../types/api';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public body?: unknown,
    public appCode?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  auth?: boolean;
  /** When true, skip JSON Content-Type (multipart uploads). */
  formData?: boolean;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta | null;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const base = config.apiBaseUrl.replace(/\/$/, '');
  const url = new URL(base + (path.startsWith('/') ? path : `/${path}`));
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined) url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

function extractMessage(parsed: unknown, fallback: string): string {
  if (!parsed || typeof parsed !== 'object') return fallback;
  const p = parsed as {
    message?: string;
    error?: { message?: string; detail?: string; appCode?: string; details?: unknown };
  };
  const details = p.error?.details;
  if (Array.isArray(details) && details.length) {
    const msgs = details
      .map((d) => {
        if (typeof d === 'string') return d;
        if (d && typeof d === 'object' && 'message' in d) return String((d as { message: string }).message);
        return null;
      })
      .filter(Boolean);
    if (msgs.length) return msgs.join(' · ');
  }
  return p.error?.detail || p.error?.message || p.message || fallback;
}

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorized = handler;
}

/**
 * Thin fetch wrapper: base URL, JSON, bearer token, timeout, unified errors.
 * Unwraps `{ success, data, pagination }` envelopes.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, query, auth = true, headers, formData, ...rest } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.apiTimeoutMs);

  const finalHeaders: Record<string, string> = {
    Accept: 'application/json',
    'X-Selorg-Client': 'picker',
    ...(headers as Record<string, string>),
  };
  if (!formData) finalHeaders['Content-Type'] = 'application/json';

  if (auth) {
    const token = await storageService.get<string>('token');
    if (token) finalHeaders.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(buildUrl(path, query), {
      ...rest,
      headers: finalHeaders,
      body:
        body === undefined
          ? undefined
          : formData
            ? (body as Blob | FormData | string)
            : JSON.stringify(body),
      signal: controller.signal,
    });

    const text = await res.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = { message: text };
      }
    }

    if (!res.ok) {
      const msg = extractMessage(parsed, `HTTP ${res.status}`);
      const appCode =
        parsed && typeof parsed === 'object'
          ? (parsed as { error?: { appCode?: string } }).error?.appCode
          : undefined;
      if (res.status === 401 && onUnauthorized) onUnauthorized();
      throw new ApiError(res.status, msg, parsed, typeof appCode === 'string' ? appCode : undefined);
    }

    if (parsed && typeof parsed === 'object' && 'success' in parsed) {
      const envelope = parsed as {
        success: boolean;
        message?: string;
        data?: T;
        pagination?: PaginationMeta | null;
      };
      if (!envelope.success) {
        throw new ApiError(res.status, envelope.message || 'Request failed', parsed);
      }
      return (envelope.data ?? parsed) as T;
    }
    return parsed as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if ((err as Error).name === 'AbortError') throw new ApiError(0, 'Request timed out', undefined, 'TIMEOUT');
    throw new ApiError(0, 'Network unavailable.', undefined, 'NETWORK_UNAVAILABLE');
  } finally {
    clearTimeout(timeout);
  }
}

/** Same as request but keeps pagination meta for list endpoints. */
export async function requestPaginated<T>(
  path: string,
  options: RequestOptions = {},
): Promise<PaginatedResult<T>> {
  const { body, query, auth = true, headers, ...rest } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.apiTimeoutMs);
  const finalHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Selorg-Client': 'picker',
    ...(headers as Record<string, string>),
  };
  if (auth) {
    const token = await storageService.get<string>('token');
    if (token) finalHeaders.Authorization = `Bearer ${token}`;
  }
  try {
    const res = await fetch(buildUrl(path, query), {
      ...rest,
      headers: finalHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const text = await res.text();
    const parsed = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new ApiError(res.status, extractMessage(parsed, `HTTP ${res.status}`), parsed);
    }
    if (parsed && typeof parsed === 'object' && 'success' in parsed) {
      if (!parsed.success) throw new ApiError(res.status, parsed.message || 'Request failed', parsed);
      const items = Array.isArray(parsed.data) ? (parsed.data as T[]) : [];
      return { items, pagination: parsed.pagination ?? null };
    }
    return { items: Array.isArray(parsed) ? parsed : [], pagination: null };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if ((err as Error).name === 'AbortError') throw new ApiError(0, 'Request timed out', undefined, 'TIMEOUT');
    throw new ApiError(0, 'Network unavailable.', undefined, 'NETWORK_UNAVAILABLE');
  } finally {
    clearTimeout(timeout);
  }
}

/** Resolve a mock payload after a small delay so loading states are exercised. */
export function mockResponse<T>(data: T, delayMs = 350): Promise<T> {
  return new Promise(resolve => setTimeout(() => resolve(data), delayMs));
}
