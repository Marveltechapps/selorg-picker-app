import { config } from '../../constants/config';
import { storageService } from '../storage/storageService';

export class ApiError extends Error {
  constructor(public status: number, message: string, public body?: unknown) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  auth?: boolean;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = new URL(config.apiBaseUrl + path);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined) url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

/**
 * Thin fetch wrapper: base URL, JSON, bearer token, timeout, unified errors.
 * When config.USE_MOCKS is true the domain API modules short-circuit and never
 * call this — see each *Api.ts file.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, query, auth = true, headers, ...rest } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.apiTimeoutMs);

  const finalHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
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
      throw new ApiError(res.status, parsed?.message || `HTTP ${res.status}`, parsed);
    }
    // Unwrap the service envelope: { success, data, message }
    if (parsed && typeof parsed === 'object' && 'success' in parsed) {
      if (!parsed.success) {
        throw new ApiError(res.status, parsed.message || 'Request failed', parsed);
      }
      return (parsed.data ?? parsed) as T;
    }
    return parsed as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if ((err as Error).name === 'AbortError') throw new ApiError(0, 'Request timed out');
    throw new ApiError(0, 'Network error — check your connection');
  } finally {
    clearTimeout(timeout);
  }
}

/** Resolve a mock payload after a small delay so loading states are exercised. */
export function mockResponse<T>(data: T, delayMs = 350): Promise<T> {
  return new Promise(resolve => setTimeout(() => resolve(data), delayMs));
}
