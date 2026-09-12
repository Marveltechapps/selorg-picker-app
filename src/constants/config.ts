import { NativeModules, Platform } from 'react-native';

/**
 * Dev API host resolution:
 * 1. DEV_API_HOST / DEV_API_PORT env override
 * 2. Metro packager LAN IP on physical devices
 * 3. localhost when Metro is loopback (adb reverse tcp:3333)
 * 4. Android emulator → 10.0.2.2
 *
 * Pin this PC's Wi‑Fi IP so physical devices do not fall back to 10.0.2.2.
 */
const LAN_FALLBACK_HOST = '192.168.0.6';

const envHost =
  typeof globalThis !== 'undefined' &&
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.DEV_API_HOST;

const envPort =
  typeof globalThis !== 'undefined' &&
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.DEV_API_PORT;

function getMetroHost(): string {
  try {
    const scriptURL: string | undefined = NativeModules?.SourceCode?.scriptURL;
    if (!scriptURL) return '';
    const match = scriptURL.match(/^https?:\/\/([^/:?#]+)/i);
    return (match?.[1] || '').trim();
  } catch {
    return '';
  }
}

function isLoopbackHost(host: string): boolean {
  const h = host.toLowerCase();
  return h === 'localhost' || h === '127.0.0.1' || h === '0.0.0.0';
}

function isEmulatorOnlyHost(host: string): boolean {
  return host === '10.0.2.2' || host === '10.0.3.2';
}

function resolveDevApiHost(): string {
  const metroHost = getMetroHost();
  // adb reverse → phone localhost tunnels to PC (prefer over stale LAN env).
  if (metroHost && isLoopbackHost(metroHost)) {
    return '127.0.0.1';
  }
  if (envHost) return envHost;
  if (metroHost && !isLoopbackHost(metroHost) && !isEmulatorOnlyHost(metroHost)) {
    return metroHost;
  }
  // Emulator Metro host (10.0.2.2) → same host alias for the API.
  if (metroHost && isEmulatorOnlyHost(metroHost)) {
    return metroHost;
  }
  // Physical phone on same Wi‑Fi as this PC (Metro host unknown yet)
  if (Platform.OS === 'android') {
    return LAN_FALLBACK_HOST;
  }
  return 'localhost';
}

const DEV_API_HOST = resolveDevApiHost();
const DEV_API_PORT = envPort || '3333';

/** App-wide configuration. */
export const config = {
  appVersion: 'Selorg Picker v2.4.1 (build 241)',
  apiBaseUrl: `http://${DEV_API_HOST}:${DEV_API_PORT}/api/v1/picker`,
  /** Fail fast on Send/Verify OTP when backend is unreachable. */
  apiTimeoutMs: 8000,
  USE_MOCKS: false,
  /** Local/dev only: inject a dummy today's shift and short-circuit start/end APIs. Keep false for real backend. */
  USE_DUMMY_SHIFT: false,
  otpLength: 4,
  resendCooldownSec: 24,
  minWithdrawal: 100,
  geofenceMeters: 150,
  supportPhone: '+91 9444183378',
  supportEmail: 'selorginfo@gmail.com',
  termsUrl: 'https://selorg.in/terms',
  privacyUrl: 'https://selorg.in/privacy',
} as const;

if (__DEV__) {
  // eslint-disable-next-line no-console
  console.log('[SelorgPicker] API base URL:', config.apiBaseUrl);
}
