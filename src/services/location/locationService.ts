import { Linking, PermissionsAndroid, Platform } from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import {
  classifyPositionError,
  isBetterFix,
  isFreshFix,
  toDeviceFix,
  type DeviceFix,
  type LocationFailure,
  type LocationResult,
  type PermissionLevel,
} from '../../utils/locationFix';

export type DeviceCoords = {
  latitude: number;
  longitude: number;
  accuracyM?: number;
};

// Fused provider (GPS + Wi-Fi + cell) gets an indoor fix in seconds; the native
// module falls back to the platform LocationManager when Play Services is missing.
// Permissions are requested here, never implicitly by the native module.
try {
  Geolocation.setRNConfiguration({
    skipPermissionRequests: true,
    authorizationLevel: 'whenInUse',
    locationProvider: 'playServices',
    enableBackgroundLocationUpdates: false,
  });
} catch {
  // Native module unavailable (tests); acquisition reports `unavailable`.
}

const { FINE, COARSE } = {
  FINE: PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
  COARSE: PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
};

/**
 * Foreground location permission. Android 12+ lets the user grant approximate
 * only, so FINE and COARSE are requested together and reported separately.
 */
export async function ensureLocationPermission(request: boolean): Promise<PermissionLevel> {
  if (Platform.OS === 'android') {
    try {
      const [fine, coarse] = await Promise.all([PermissionsAndroid.check(FINE), PermissionsAndroid.check(COARSE)]);
      if (fine) return 'precise';
      if (!request) return coarse ? 'approximate' : 'denied';

      const result = await Promise.race([
        PermissionsAndroid.requestMultiple([FINE, COARSE]),
        new Promise<null>(resolve => setTimeout(() => resolve(null), 12000)),
      ]);
      if (!result) return 'denied';
      const { GRANTED, NEVER_ASK_AGAIN } = PermissionsAndroid.RESULTS;
      if (result[FINE] === GRANTED) return 'precise';
      if (result[COARSE] === GRANTED || coarse) return 'approximate';
      if (result[FINE] === NEVER_ASK_AGAIN || result[COARSE] === NEVER_ASK_AGAIN) return 'blocked';
      return 'denied';
    } catch {
      return 'denied';
    }
  }

  if (!request) return 'precise';
  return new Promise<PermissionLevel>(resolve => {
    try {
      Geolocation.requestAuthorization(
        () => resolve('precise'),
        error => resolve(error?.code === 1 ? 'denied' : 'precise'),
      );
    } catch {
      resolve('denied');
    }
  });
}

export interface AcquireOptions {
  /** Prompt for permission when it is missing (only on an explicit user action). */
  request?: boolean;
  /** Resolve as soon as a fix at least this accurate arrives. */
  targetAccuracyM?: number;
  /** After this long, settle for the best fix seen so far. */
  settleMs?: number;
  /** Give up after this long. */
  deadlineMs?: number;
  /** Ignore cached fixes older than this. */
  maxFixAgeMs?: number;
}

// The native module shares one watch across subscribers, so acquisitions never overlap.
let inflight: Promise<LocationResult> | null = null;

/**
 * Fresh device fix for the dark-store proximity check. Streams high-accuracy
 * updates, keeps the best one, and retries through transient "unavailable"
 * errors until the deadline instead of failing on the first empty result.
 */
export async function acquireLocation(opts: AcquireOptions = {}): Promise<LocationResult> {
  if (inflight) {
    const pending = await inflight;
    if (pending.ok || !opts.request) return pending;
  }
  const run = runAcquisition(opts);
  inflight = run;
  try {
    return await run;
  } finally {
    if (inflight === run) inflight = null;
  }
}

async function runAcquisition(opts: AcquireOptions): Promise<LocationResult> {
  const {
    request = false,
    targetAccuracyM = 25,
    settleMs = 6000,
    deadlineMs = 20000,
    maxFixAgeMs = 45000,
  } = opts;

  const permission = await ensureLocationPermission(request);
  if (permission === 'denied') return { ok: false, reason: 'permission_denied' };
  if (permission === 'blocked') return { ok: false, reason: 'permission_blocked' };
  const precise = permission === 'precise';

  return new Promise<LocationResult>(resolve => {
    const startedAt = Date.now();
    let best: DeviceFix | null = null;
    let done = false;
    let watchId: number | null = null;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const finish = (result: LocationResult) => {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      if (watchId != null) {
        try { Geolocation.clearWatch(watchId); } catch { /* already cleared */ }
      }
      resolve(result);
    };

    const consider = (position: Parameters<typeof toDeviceFix>[0]) => {
      const fix = toDeviceFix(position, precise, Date.now());
      if (!fix || !isFreshFix(fix, Date.now(), maxFixAgeMs)) return;
      if (isBetterFix(fix, best)) best = fix;
      if (best && best.accuracyM <= targetAccuracyM) finish({ ok: true, fix: best });
      else if (best && Date.now() - startedAt >= settleMs) finish({ ok: true, fix: best });
    };

    const onError = (error: { code?: number; message?: string }) => {
      const kind = classifyPositionError(error);
      if (kind === 'permission_denied') finish({ ok: false, reason: 'permission_denied' });
      else if (kind === 'gps_off') finish({ ok: false, reason: 'gps_off', precise });
      // Transient: keep waiting for the watch to deliver.
    };

    try {
      watchId = Geolocation.watchPosition(consider, onError, {
        // Coarse-only grants cannot use the GPS provider on the platform fallback manager.
        enableHighAccuracy: precise,
        distanceFilter: 0,
        interval: 1000,
        fastestInterval: 500,
        maximumAge: maxFixAgeMs,
      });
    } catch {
      finish({ ok: false, reason: 'unavailable', precise });
      return;
    }

    timers.push(setTimeout(() => {
      if (best) finish({ ok: true, fix: best });
    }, settleMs));

    // Second opinion from the network provider in case GPS cannot fix indoors.
    timers.push(setTimeout(() => {
      if (done || best) return;
      try {
        Geolocation.getCurrentPosition(consider, onError, {
          enableHighAccuracy: false,
          timeout: Math.max(1000, deadlineMs - settleMs),
          maximumAge: maxFixAgeMs,
        });
      } catch { /* watch may still deliver */ }
    }, Math.min(settleMs, 4000)));

    timers.push(setTimeout(() => {
      finish(best ? { ok: true, fix: best } : { ok: false, reason: 'unavailable', precise });
    }, deadlineMs));
  });
}

/** Opens the system Location settings (Android) or the app's settings page. */
export async function openLocationSettings(): Promise<void> {
  if (Platform.OS === 'android') {
    try {
      await Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS');
      return;
    } catch { /* fall through to app settings */ }
  }
  await Linking.openSettings().catch(() => undefined);
}

export async function openAppSettings(): Promise<void> {
  await Linking.openSettings().catch(() => undefined);
}

/**
 * Keep a GPS watch while Home is open. The callback receives real device fixes
 * only. Caller must stop the watch (it shares the native observer with shift start).
 */
export function watchDeviceFix(
  onFix: (fix: DeviceFix) => void,
  onError: (reason: LocationFailure) => void,
  request = true,
): () => void {
  let stopped = false;
  let watchId: number | null = null;

  ensureLocationPermission(request).then(permission => {
    if (stopped) return;
    if (permission === 'denied') {
      onError('permission_denied');
      return;
    }
    if (permission === 'blocked') {
      onError('permission_blocked');
      return;
    }
    const precise = permission === 'precise';
    const deliver = (position: Parameters<typeof toDeviceFix>[0]) => {
      const fix = toDeviceFix(position, precise, Date.now());
      if (!fix || !isFreshFix(fix, Date.now(), 120_000)) return;
      onFix(fix);
    };
    const onPositionError = (error: { code?: number; message?: string }) => {
      const kind = classifyPositionError(error);
      if (kind === 'permission_denied') onError('permission_denied');
      else if (kind === 'gps_off') onError('gps_off');
      else if (kind === 'timeout') onError('timeout');
    };
    try {
      Geolocation.getCurrentPosition(deliver, onPositionError, {
        enableHighAccuracy: precise,
        timeout: 15000,
        maximumAge: 20_000,
      });
      watchId = Geolocation.watchPosition(deliver, onPositionError, {
        enableHighAccuracy: precise,
        distanceFilter: 25,
        interval: 5000,
        fastestInterval: 2000,
        maximumAge: 20_000,
      });
    } catch {
      onError('unavailable');
    }
  }).catch(() => {
    if (!stopped) onError('unavailable');
  });

  return () => {
    stopped = true;
    if (watchId != null) {
      try { Geolocation.clearWatch(watchId); } catch { /* already cleared */ }
    }
  };
}

/** Best-effort coordinates for non-gating calls (e.g. checkout). */
export async function getCurrentCoords(timeoutMs = 12000): Promise<DeviceCoords | null> {
  const result = await acquireLocation({ request: true, settleMs: Math.min(5000, timeoutMs), deadlineMs: timeoutMs });
  if (!result.ok) return null;
  return {
    latitude: result.fix.latitude,
    longitude: result.fix.longitude,
    accuracyM: Math.round(result.fix.accuracyM),
  };
}
