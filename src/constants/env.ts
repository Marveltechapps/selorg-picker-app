/**
 * Build-time environment selection.
 *
 * This app has no dotenv babel plugin (`babel.config.js` loads only the RN
 * preset), so the mode is resolved here instead of from `.env`:
 *   - 'production'   → https://api.selorg.com (current)
 *   - 'development'  → local selorg-service host probing in `./config`
 *   - ''             → release uses production, debug uses local
 *
 * Set `APP_MODE_OVERRIDE` to 'development' to point a Metro build back at localhost.
 */
export type AppMode = 'development' | 'production';

const APP_MODE_OVERRIDE: AppMode | '' = 'production';

export const APP_MODE: AppMode =
  APP_MODE_OVERRIDE || (__DEV__ ? 'development' : 'production');

export const IS_PRODUCTION = APP_MODE === 'production';

/** Production backend origin (selorg-service behind https://api.selorg.com). */
export const PROD_API_ORIGIN = 'https://api.selorg.com';

/** Picker routes are mounted at /api/v1/picker. */
export const PROD_API_BASE_URL = `${PROD_API_ORIGIN}/api/v1/picker`;
