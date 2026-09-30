import { PermissionsAndroid, Platform } from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import {
  LOCATION_MESSAGES,
  classifyPositionError,
  failureMessage,
  failurePresence,
  formatAccuracy,
  formatDistance,
  isBetterFix,
  presenceFromStatus,
  presenceLabel,
  toDeviceFix,
  type DeviceFix,
} from '../src/utils/locationFix';
import { acquireLocation, ensureLocationPermission } from '../src/services/location/locationService';
import { shiftErrorMessage } from '../src/utils/shiftErrors';
import { ApiError } from '../src/services/api/client';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-native-community/geolocation', () => ({
  __esModule: true,
  default: {
    setRNConfiguration: jest.fn(),
    watchPosition: jest.fn(),
    clearWatch: jest.fn(),
    getCurrentPosition: jest.fn(),
    requestAuthorization: jest.fn(),
  },
}));

const geo = Geolocation as unknown as {
  watchPosition: jest.Mock; clearWatch: jest.Mock; getCurrentPosition: jest.Mock;
};
const { ACCESS_FINE_LOCATION: FINE, ACCESS_COARSE_LOCATION: COARSE } = PermissionsAndroid.PERMISSIONS;

const position = (accuracy: number, ageMs = 0, lat = 13.0005, lng = 80.2562) => ({
  coords: { latitude: lat, longitude: lng, accuracy, altitude: null, altitudeAccuracy: null, heading: null, speed: null },
  timestamp: Date.now() - ageMs,
});

function grant(perms: { fine?: boolean; coarse?: boolean }, onRequest?: Record<string, string>) {
  jest.spyOn(PermissionsAndroid, 'check').mockImplementation(async p => (p === FINE ? !!perms.fine : !!perms.coarse));
  return jest.spyOn(PermissionsAndroid, 'requestMultiple').mockResolvedValue((onRequest || {}) as never);
}

describe('locationFix helpers', () => {
  it('classifies GPS-off errors from both native managers', () => {
    expect(classifyPositionError({ code: 2, message: 'No location provider available.' })).toBe('gps_off');
    expect(classifyPositionError({ code: 2, message: 'Location not available (FusedLocationProvider/settings).' })).toBe('gps_off');
    expect(classifyPositionError({ code: 1, message: 'denied' })).toBe('permission_denied');
    expect(classifyPositionError({ code: 2, message: 'Location not available (FusedLocationProvider).' })).toBe('transient');
    expect(classifyPositionError({ code: 3, message: 'Location request timed out' })).toBe('transient');
  });

  it('prefers the more accurate fix, then the newer one', () => {
    const a: DeviceFix = { latitude: 1, longitude: 1, accuracyM: 40, timestamp: 1, precise: true, mocked: false };
    expect(isBetterFix({ ...a, accuracyM: 12 }, a)).toBe(true);
    expect(isBetterFix({ ...a, accuracyM: 80 }, a)).toBe(false);
    expect(isBetterFix({ ...a, timestamp: 2 }, a)).toBe(true);
    expect(isBetterFix(a, null)).toBe(true);
  });

  it('rejects invalid coordinates', () => {
    expect(toDeviceFix(position(10, 0, 0, 0), true, Date.now())).toBeNull();
    expect(toDeviceFix(position(10, 0, 91, 80), true, Date.now())).toBeNull();
    expect(toDeviceFix(position(12), true, Date.now())?.accuracyM).toBe(12);
  });

  it('uses the specified user-facing messages', () => {
    expect(failureMessage('permission_denied')).toBe('Location permission is required to start your shift.');
    expect(failureMessage('gps_off')).toBe('Turn on Location/GPS to start your shift.');
    expect(LOCATION_MESSAGES.locating).toBe('Getting your current location...');
    expect(LOCATION_MESSAGES.poorAccuracy).toBe('GPS accuracy is too low. Please wait a few seconds and try again.');
    for (const reason of ['permission_denied', 'permission_blocked', 'gps_off', 'unavailable'] as const) {
      expect(failureMessage(reason)).not.toMatch(/Location is required to start a shift/);
    }
  });

  it('formats the home card accuracy and status', () => {
    expect(formatAccuracy(12.4)).toBe('12 m');
    expect(formatAccuracy(null)).toBe('—');
    expect(formatDistance(3900)).toBe('3.9 km');
    expect(presenceLabel(presenceFromStatus('inside', true))).toBe('On site');
    expect(presenceLabel(presenceFromStatus('outside', false))).toBe('Off site');
    expect(presenceFromStatus('poor_accuracy', false)).toBe('poor_accuracy');
    expect(presenceFromStatus('hub_unconfigured', false)).toBe('hub_unconfigured');
    expect(failurePresence('gps_off')).toBe('gps_off');
    expect(failurePresence('permission_blocked')).toBe('permission_denied');
  });

  it('maps geofence API errors to the specified messages', () => {
    const err = (code: string, message = 'server text') => new ApiError(422, message, undefined, code);
    expect(shiftErrorMessage(err('GPS_ACCURACY_LOW'), 'start')).toBe(LOCATION_MESSAGES.poorAccuracy);
    expect(shiftErrorMessage(err('OUTSIDE_GEOFENCE', 'You are approximately 420 m from Adyar Darkstore. Move closer to start your shift.'), 'start'))
      .toBe('You are approximately 420 m from Adyar Darkstore. Move closer to start your shift.');
    expect(shiftErrorMessage(err('LOCATION_REQUIRED'), 'start')).toBe(LOCATION_MESSAGES.gpsOff);
  });
});

describe('location permission (Android)', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.replaceProperty(Platform, 'OS', 'android');
  });

  it('requests FINE and COARSE together', async () => {
    const req = grant({}, { [FINE]: 'granted', [COARSE]: 'granted' });
    await expect(ensureLocationPermission(true)).resolves.toBe('precise');
    expect(req).toHaveBeenCalledWith([FINE, COARSE]);
  });

  it('reports approximate-only grants (Android 12+)', async () => {
    grant({}, { [FINE]: 'denied', [COARSE]: 'granted' });
    await expect(ensureLocationPermission(true)).resolves.toBe('approximate');
  });

  it('distinguishes denied from "don\'t ask again"', async () => {
    grant({}, { [FINE]: 'denied', [COARSE]: 'denied' });
    await expect(ensureLocationPermission(true)).resolves.toBe('denied');
    grant({}, { [FINE]: 'never_ask_again', [COARSE]: 'never_ask_again' });
    await expect(ensureLocationPermission(true)).resolves.toBe('blocked');
  });

  it('never prompts for passive checks', async () => {
    const req = grant({});
    await expect(ensureLocationPermission(false)).resolves.toBe('denied');
    expect(req).not.toHaveBeenCalled();
  });
});

describe('acquireLocation', () => {
  let emit: { success?: (p: unknown) => void; error?: (e: unknown) => void };

  beforeEach(() => {
    jest.restoreAllMocks();
    jest.useFakeTimers();
    jest.replaceProperty(Platform, 'OS', 'android');
    emit = {};
    geo.watchPosition.mockReset().mockImplementation((s, e) => { emit = { success: s, error: e }; return 1000; });
    geo.clearWatch.mockReset();
    geo.getCurrentPosition.mockReset();
  });
  afterEach(() => jest.useRealTimers());

  const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };

  it('B. permission denied → no GPS request', async () => {
    grant({}, { [FINE]: 'denied', [COARSE]: 'denied' });
    await expect(acquireLocation({ request: true })).resolves.toEqual({ ok: false, reason: 'permission_denied' });
    expect(geo.watchPosition).not.toHaveBeenCalled();
  });

  it('A. GPS off → gps_off', async () => {
    grant({ fine: true });
    const p = acquireLocation({ request: true });
    await flush();
    emit.error?.({ code: 2, message: 'Location not available (FusedLocationProvider/settings).' });
    await expect(p).resolves.toMatchObject({ ok: false, reason: 'gps_off' });
    expect(geo.clearWatch).toHaveBeenCalled();
  });

  it('D. precise fix resolves immediately with real accuracy, high accuracy requested', async () => {
    grant({ fine: true });
    const p = acquireLocation({ request: true });
    await flush();
    expect(geo.watchPosition.mock.calls[0][2]).toMatchObject({ enableHighAccuracy: true });
    emit.success?.(position(8));
    const r = await p;
    expect(r).toMatchObject({ ok: true, fix: { accuracyM: 8, precise: true } });
  });

  it('I. waits through transient errors and keeps the best fix until settle', async () => {
    grant({ fine: true });
    const p = acquireLocation({ request: true, targetAccuracyM: 25, settleMs: 6000, deadlineMs: 20000 });
    await flush();
    emit.error?.({ code: 2, message: 'Location not available (FusedLocationProvider).' });
    emit.success?.(position(90));
    emit.success?.(position(45));
    jest.advanceTimersByTime(6000);
    await expect(p).resolves.toMatchObject({ ok: true, fix: { accuracyM: 45 } });
  });

  it('ignores stale cached fixes', async () => {
    grant({ fine: true });
    const p = acquireLocation({ request: true, maxFixAgeMs: 15000, deadlineMs: 20000 });
    await flush();
    emit.success?.(position(5, 10 * 60_000));
    jest.advanceTimersByTime(20000);
    await expect(p).resolves.toMatchObject({ ok: false, reason: 'unavailable' });
  });

  it('C. approximate grant uses non-GPS provider and flags the fix as not precise', async () => {
    grant({ coarse: true }, { [FINE]: 'denied', [COARSE]: 'granted' });
    const p = acquireLocation({ request: true, settleMs: 6000 });
    await flush();
    expect(geo.watchPosition.mock.calls[0][2]).toMatchObject({ enableHighAccuracy: false });
    emit.success?.(position(1500));
    jest.advanceTimersByTime(6000);
    await expect(p).resolves.toMatchObject({ ok: true, fix: { precise: false, accuracyM: 1500 } });
  });

  it('falls back to a network fix when GPS delivers nothing', async () => {
    grant({ fine: true });
    geo.getCurrentPosition.mockImplementation(s => s(position(35)));
    const p = acquireLocation({ request: true, settleMs: 6000, deadlineMs: 20000 });
    await flush();
    jest.advanceTimersByTime(4000);
    jest.advanceTimersByTime(2000);
    await expect(p).resolves.toMatchObject({ ok: true, fix: { accuracyM: 35 } });
    expect(geo.getCurrentPosition.mock.calls[0][2]).toMatchObject({ enableHighAccuracy: false });
  });
});
