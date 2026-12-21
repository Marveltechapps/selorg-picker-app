/**
 * Build-time environment selection.
 *
 * Values come from `.env` via react-native-dotenv (`@env`):
 *   - APP_MODE=production   → live API even in a Metro debug build
 *   - APP_MODE=development  → local selorg-service (debug/Metro only)
 *   - APP_MODE unset        → debug → local, release APK → production
 *
 * Release builds always resolve to production, even if `.env` says development.
 */
import {
  API_BASE_URL as ENV_API_BASE_URL,
  APP_MODE as ENV_APP_MODE,
  PROD_API_BASE_URL as ENV_PROD_API_BASE_URL,
} from '@env';
import { brand } from '../brand';

export type AppMode = 'development' | 'production';

/** Source default stays empty so tests keep the __DEV__ fallback. `.env` supplies the override. */
const APP_MODE_OVERRIDE: AppMode | '' = '';

/**
 * Pure resolver — exported for regression tests.
 *
 * Release/APK builds (`isDev === false`) always use production. A local `.env`
 * with `APP_MODE=development` must not ship into release bundles: that pointed
 * phones at `http://127.0.0.1:3333`, which Android release blocks (cleartext),
 * and Send OTP failed with "This request may have reached the server…".
 */
export function resolveAppMode(
  isDev: boolean,
  override: AppMode | '' = APP_MODE_OVERRIDE,
): AppMode {
  if (!isDev) {
    return 'production';
  }
  if (override === 'development' || override === 'production') {
    return override;
  }
  return 'development';
}

function readEnvMode(value: string | undefined): AppMode | '' {
  const raw = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (raw === 'development' || raw === 'production') {
    return raw;
  }
  return '';
}

function trimUrl(value: string | undefined): string {
  return typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
}

export const APP_MODE: AppMode = resolveAppMode(
  typeof __DEV__ !== 'undefined' ? __DEV__ : false,
  readEnvMode(ENV_APP_MODE),
);

export const IS_PRODUCTION = APP_MODE === 'production';

// Selorg: https://api.selorg.com (unchanged). Other brands use their own host.
const PROD_ORIGIN_FALLBACK = brand.api.prodOriginFallback;

const SELORG_HOST = /(^|[/.@])selorg\.com\b/i;

/**
 * A non-Selorg build must never call Selorg infrastructure, whatever its env
 * file says. Throws at startup instead of sending a request.
 */
export function assertBrandApiIsolation(url: string, brandId: string = brand.id): string {
  if (brandId !== 'selorg' && SELORG_HOST.test(url)) {
    throw new Error(`${brandId} build is configured to call a Selorg host: ${url}`);
  }
  return url;
}
const PROD_BASE_FALLBACK = `${PROD_ORIGIN_FALLBACK}/api/v1/picker`;

/** Picker routes are mounted at /api/v1/picker. */
export const PROD_API_BASE_URL = assertBrandApiIsolation(
  trimUrl(ENV_PROD_API_BASE_URL) || trimUrl(ENV_API_BASE_URL) || PROD_BASE_FALLBACK,
);

/** Production backend origin (selorg-service behind https://api.selorg.com). */
export const PROD_API_ORIGIN = (() => {
  const match = PROD_API_BASE_URL.match(/^(https?:\/\/[^/]+)/i);
  return match?.[1] || PROD_ORIGIN_FALLBACK;
})();
