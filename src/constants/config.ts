import { NativeModules, Platform } from 'react-native';
import { DEV_LAN_HOSTS } from './devHosts.generated';
import { DEV_LAN_HOSTS_LOCAL } from './devHosts.local';
import { APP_MODE, IS_PRODUCTION, PROD_API_BASE_URL, PROD_API_ORIGIN } from './env';
import { getLegalUrls } from './legal';
import { brand } from '../brand';

/**
 * Dev API host:
 * Android emulator → 10.0.2.2 (host loopback).
 * Physical Android → 127.0.0.1 via `adb reverse tcp:3333`, then Metro LAN IP.
 * Never pin a stale Wi‑Fi IP as the only target — that is what produced
 * "Network unavailable" when Send OTP never reached selorg-service.
 */
const envHostRaw =
  typeof globalThis !== 'undefined' &&
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.DEV_API_HOST;
const envHost = typeof envHostRaw === 'string' ? envHostRaw.trim() : '';

const envPortRaw =
  typeof globalThis !== 'undefined' &&
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.DEV_API_PORT;
const envPort = typeof envPortRaw === 'string' ? envPortRaw.trim() : '';

export const DEV_API_PORT = envPort || '3333';

function getMetroHost(): string {
  try {
    const scriptURL: string | undefined = NativeModules?.SourceCode?.scriptURL;
    if (!scriptURL) return '';
    const ipv6 = scriptURL.match(/^https?:\/\/\[([^\]]+)\]/i);
    if (ipv6?.[1]) {
      return ipv6[1].toLowerCase() === '::1' ? '127.0.0.1' : ipv6[1];
    }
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

function isAndroidEmulator(): boolean {
  if (Platform.OS !== 'android') return false;
  const fromNative = (NativeModules.PlatformConstants || {}) as Record<string, string>;
  const fromPlatform = ((Platform as unknown as { constants?: Record<string, string> }).constants || {});
  const constants = { ...fromNative, ...fromPlatform };
  const blob = `${constants.Fingerprint || ''} ${constants.Model || ''} ${constants.Brand || ''} ${constants.Manufacturer || ''}`.toLowerCase();
  return (
    blob.includes('generic') ||
    blob.includes('emulator') ||
    blob.includes('sdk_gphone') ||
    blob.includes('goldfish') ||
    blob.includes('ranchu')
  );
}

function pushUnique(list: string[], host?: string): void {
  const value = (host || '').trim();
  if (!value || list.includes(value)) return;
  list.push(value);
}

/** Ordered hosts to try until GET /health succeeds. */
export function getApiHostCandidates(): string[] {
  const metroHost = getMetroHost();
  const hosts: string[] = [];

  if (envHost) pushUnique(hosts, envHost);

  if (Platform.OS === 'android') {
    const emulator = isAndroidEmulator() || isEmulatorOnlyHost(metroHost);
    if (emulator) {
      pushUnique(hosts, metroHost === '10.0.3.2' ? '10.0.3.2' : '10.0.2.2');
      pushUnique(hosts, '127.0.0.1');
    } else {
      // Physical: use the same LAN host Metro already loaded JS from.
      // 127.0.0.1 only works while `adb reverse` is alive — wireless ADB drops
      // that tunnel on reconnect, which produced the Home error card.
      if (metroHost && !isLoopbackHost(metroHost) && !isEmulatorOnlyHost(metroHost)) {
        pushUnique(hosts, metroHost);
      }
      // Dev PC's current Wi‑Fi IPs, recorded when Metro started.
      [...DEV_LAN_HOSTS, ...DEV_LAN_HOSTS_LOCAL].forEach(h => pushUnique(hosts, h));
      pushUnique(hosts, '127.0.0.1');
    }
  } else {
    pushUnique(hosts, 'localhost');
    pushUnique(hosts, '127.0.0.1');
    if (metroHost && !isLoopbackHost(metroHost)) pushUnique(hosts, metroHost);
  }

  return hosts;
}

let activeHost: string | null = null;

export function getActiveApiHost(): string {
  if (!activeHost) activeHost = getApiHostCandidates()[0] || '127.0.0.1';
  return activeHost;
}

export function pinApiHost(host: string): void {
  activeHost = host;
}

export function apiOriginFor(host: string): string {
  if (IS_PRODUCTION) return PROD_API_ORIGIN;
  return `http://${host}:${DEV_API_PORT}`;
}

async function probeHost(host: string): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(`${apiOriginFor(host)}/health`, { method: 'GET', signal: controller.signal });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** Probe candidates and pin the first host that answers. Safe to call on every Send OTP. */
export async function ensureReachableApiHost(): Promise<string> {
  // Production has a single fixed HTTPS origin — nothing to probe.
  if (IS_PRODUCTION) return PROD_API_ORIGIN;

  const current = getActiveApiHost();
  const ordered = [current, ...getApiHostCandidates().filter(h => h !== current)];
  for (const host of ordered) {
    if (await probeHost(host)) {
      pinApiHost(host);
      if (__DEV__) {
        console.log(`[${brand.logTag}] API host:`, host, 'base:', `http://${host}:${DEV_API_PORT}/api/v1/picker`);
      }
      return host;
    }
  }
  if (__DEV__) {
    console.warn(
      `[${brand.logTag}] No API host reachable. Tried:`,
      ordered.join(', '),
      '— start selorg-service and run: adb reverse tcp:3333 tcp:3333',
    );
  }
  return current;
}

/** App-wide configuration. `apiBaseUrl` follows the host pinned by `ensureReachableApiHost`. */
export const config = {
  appVersion: `${brand.appName} v1.2 (build 5)`,
  get apiBaseUrl() {
    if (IS_PRODUCTION) return PROD_API_BASE_URL;
    return `http://${getActiveApiHost()}:${DEV_API_PORT}/api/v1/picker`;
  },
  apiTimeoutMs: 15000,
  otpLength: 4,
  resendCooldownSec: 24,
  minWithdrawal: 100,
  geofenceMeters: 150,
  supportPhone: brand.support.phone,
  supportEmail: brand.support.email,
  /** Resolved from shared legal helpers (production webapp by default). */
  get termsUrl() {
    return getLegalUrls().terms;
  },
  get privacyUrl() {
    return getLegalUrls().privacy;
  },
};

if (__DEV__) {
  console.log(`[${brand.logTag}] APP_MODE:`, APP_MODE, 'API base URL:', config.apiBaseUrl);
}
