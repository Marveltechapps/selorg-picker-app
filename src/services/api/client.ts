import { config, ensureReachableApiHost } from '../../constants/config';
import { apiErrorText } from '../../utils/apiErrorText';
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
  /** Internal: do not attempt token refresh / unauthorized logout on 401. */
  skipAuthRecovery?: boolean;
  /** Override the default API timeout (ms). */
  timeoutMs?: number;
  /** Internal: already tried another API host after a network failure. */
  skipHostFailover?: boolean;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta | null;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const base = config.apiBaseUrl.replace(/\/$/, '');
  const pathPart = path.startsWith('/') ? path : `/${path}`;
  let url = `${base}${pathPart}`;
  if (query) {
    const params: string[] = [];
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined) params.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
    }
    if (params.length) url += `?${params.join('&')}`;
  }
  return url;
}

function extractAppCode(parsed: unknown): string | undefined {
  if (!parsed || typeof parsed !== 'object') return undefined;
  const p = parsed as { appCode?: unknown; error?: { appCode?: unknown } };
  if (typeof p.error?.appCode === 'string') return p.error.appCode;
  if (typeof p.appCode === 'string') return p.appCode;
  return undefined;
}

export function isApiError(error: unknown): error is ApiError {
  return (
    error instanceof ApiError ||
    (!!error &&
      typeof error === 'object' &&
      (error as ApiError).name === 'ApiError' &&
      typeof (error as ApiError).status === 'number')
  );
}

/** GET and keyed writes can be sent again. Other POSTs may already have been saved. */
function canRetryAfterNetworkFailure(options: RequestOptions): boolean {
  const method = String(options.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  const headers = (options.headers || {}) as Record<string, string>;
  const headerKey = headers['Idempotency-Key'] || headers['idempotency-key'] || headers['X-Idempotency-Key'];
  if (typeof headerKey === 'string' && headerKey.trim()) return true;
  const body = options.body;
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    const key = (body as { idempotencyKey?: unknown }).idempotencyKey;
    if (typeof key === 'string' && key.trim()) return true;
  }
  return false;
}

function errorText(err: unknown): string {
  return `${(err as Error)?.name || ''} ${(err as Error)?.message || ''}`;
}

function isTimeoutError(err: unknown, aborted: boolean): boolean {
  const text = errorText(err);
  return aborted || /AbortError|aborted|timed out|timeout/i.test(text);
}

/** Connection never established — safe to retry / show "network unavailable". */
function isLikelyNeverReachedServer(err: unknown): boolean {
  const text = errorText(err);
  return /TypeError|Network request failed|Failed to fetch|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|cleartext|SSL|certificate|UnknownHost/i.test(
    text,
  );
}

/** Auth OTP can safely re-probe the API host when the first hop never connected. */
function isAuthOtpPath(path: string): boolean {
  return /\/auth\/(send|resend|verify)-otp/i.test(path);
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
      .map(d => {
        if (typeof d === 'string') return d;
        if (d && typeof d === 'object' && 'message' in d) return String((d as { message: string }).message);
        return null;
      })
      .filter(Boolean);
    if (msgs.length) return apiErrorText(msgs.join(' · '), fallback);
  }
  return apiErrorText(p.error?.detail || p.error?.message || p.message, fallback);
}

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorized = handler;
}

type ConnectivityListener = (online: boolean) => void;
let onConnectivity: ConnectivityListener | null = null;
let lastOnline = true;

/** Notified when requests start failing at the network layer and when the API is reachable again. */
export function setConnectivityListener(listener: ConnectivityListener | null): void {
  onConnectivity = listener;
}

function reportConnectivity(online: boolean): void {
  if (online === lastOnline) return;
  lastOnline = online;
  onConnectivity?.(online);
}

type RefreshOutcome = 'ok' | 'rejected' | 'unavailable';

let refreshInFlight: Promise<RefreshOutcome> | null = null;

/**
 * POST /auth/refresh — rotates the JWT using the existing (even expired) access
 * token. Network and 5xx failures are `unavailable` and must not log the picker out.
 */
async function refreshAccessToken(): Promise<RefreshOutcome> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const existing = await storageService.get<string>('token');
    if (!existing) return 'rejected';

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), config.apiTimeoutMs);
    try {
      const res = await fetch(buildUrl('/auth/refresh'), {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-Selorg-Client': 'picker',
          Authorization: `Bearer ${existing}`,
        },
        signal: controller.signal,
      });
      const text = await res.text();
      const parsed = text ? JSON.parse(text) : null;
      if (res.status >= 500) return 'unavailable';
      if (!res.ok || !parsed?.success) return 'rejected';
      const token = parsed?.data?.token;
      if (typeof token !== 'string' || !token) return 'rejected';
      await storageService.set('token', token);
      return 'ok';
    } catch {
      return 'unavailable';
    } finally {
      clearTimeout(timeout);
    }
  })();

  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}

/**
 * Thin fetch wrapper: base URL, JSON, bearer token, timeout, unified errors.
 * Unwraps `{ success, data, pagination }` envelopes.
 * On 401, tries POST /auth/refresh once then retries the original request.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, query, auth = true, headers, formData, skipAuthRecovery, timeoutMs, skipHostFailover, ...rest } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs ?? config.apiTimeoutMs);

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
      method: rest.method || 'GET',
      headers: finalHeaders,
      body:
        body === undefined
          ? undefined
          : formData
            ? (body as Blob | FormData | string)
            : JSON.stringify(body),
      signal: controller.signal,
    });
    reportConnectivity(true);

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

      if (res.status === 401 && auth && !skipAuthRecovery) {
        const refreshed = await refreshAccessToken();
        if (refreshed === 'ok') {
          return request<T>(path, { ...options, skipAuthRecovery: true });
        }
        if (refreshed === 'unavailable') {
          throw new ApiError(
            0,
            'Network unavailable. Check your connection and try again.',
            parsed,
            'AUTH_REFRESH_UNAVAILABLE',
          );
        }
        // Only an authenticated call can end the session. A 401 from send/verify
        // OTP must stay on the login screen with the number the user typed.
        if (onUnauthorized) onUnauthorized();
      }

      throw new ApiError(res.status, msg, parsed, extractAppCode(parsed));
    }

    if (parsed && typeof parsed === 'object' && 'success' in parsed) {
      const envelope = parsed as {
        success: boolean;
        message?: string;
        data?: T;
        pagination?: PaginationMeta | null;
      };
      if (!envelope.success) {
        throw new ApiError(
          res.status,
          envelope.message || 'Request failed',
          parsed,
          extractAppCode(parsed),
        );
      }
      return (envelope.data ?? parsed) as T;
    }
    return parsed as T;
  } catch (err) {
    if (isApiError(err)) throw err;

    const timedOut = isTimeoutError(err, controller.signal.aborted);
    const neverReached = isLikelyNeverReachedServer(err);
    const canFailover =
      !skipHostFailover &&
      (canRetryAfterNetworkFailure(options) || (isAuthOtpPath(path) && neverReached && !timedOut));

    // Retry only when the first attempt almost certainly never left the device,
    // or the write carries an idempotency key / is a safe GET.
    if (canFailover) {
      await ensureReachableApiHost();
      return request<T>(path, { ...options, skipHostFailover: true });
    }

    if (timedOut) {
      // Ambiguous for non-idempotent POSTs: the body may already be processing.
      if (!canRetryAfterNetworkFailure(options)) {
        throw new ApiError(
          0,
          'This request may have reached the server. Check before trying again.',
          undefined,
          'UNSAFE_RETRY',
        );
      }
      throw new ApiError(0, 'Request timed out. Please try again.', undefined, 'TIMEOUT');
    }

    if (neverReached) {
      reportConnectivity(false);
      throw new ApiError(
        0,
        'Network unavailable. Check your connection and try again.',
        undefined,
        'NETWORK_UNAVAILABLE',
      );
    }

    if (!skipHostFailover && !canRetryAfterNetworkFailure(options)) {
      throw new ApiError(
        0,
        'This request may have reached the server. Check before trying again.',
        undefined,
        'UNSAFE_RETRY',
      );
    }

    reportConnectivity(false);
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
  const { body, query, auth = true, headers, skipAuthRecovery, timeoutMs, ...rest } = options;
  delete (rest as { skipHostFailover?: boolean }).skipHostFailover;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs ?? config.apiTimeoutMs);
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
    reportConnectivity(true);
    const text = await res.text();
    const parsed = text ? JSON.parse(text) : null;
    if (!res.ok) {
      if (res.status === 401 && auth && !skipAuthRecovery) {
        const refreshed = await refreshAccessToken();
        if (refreshed === 'ok') {
          return requestPaginated<T>(path, { ...options, skipAuthRecovery: true });
        }
        if (refreshed === 'unavailable') {
          throw new ApiError(0, 'Network unavailable. Check your connection and try again.', parsed, 'AUTH_REFRESH_UNAVAILABLE');
        }
        if (onUnauthorized) onUnauthorized();
      }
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
    const name = (err as Error)?.name;
    const message = String((err as Error)?.message || '');
    if (name === 'AbortError' || controller.signal.aborted || /aborted|timed out/i.test(message)) {
      throw new ApiError(0, 'Request timed out. Please try again.', undefined, 'TIMEOUT');
    }
    reportConnectivity(false);
    throw new ApiError(0, 'Network unavailable.', undefined, 'NETWORK_UNAVAILABLE');
  } finally {
    clearTimeout(timeout);
  }
}