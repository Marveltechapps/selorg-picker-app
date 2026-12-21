import { brand } from '../brand';
/**
 * Pure helpers for the Start My Shift location check. The native acquisition
 * lives in `services/location/locationService`; the geofence decision itself is
 * made by the backend (`/shifts/readiness`, `/shifts/:id/start`).
 */

export type PermissionLevel = 'precise' | 'approximate' | 'denied' | 'blocked';

export type LocationFailure = 'permission_denied' | 'permission_blocked' | 'gps_off' | 'timeout' | 'unavailable';

export interface DeviceFix {
  latitude: number;
  longitude: number;
  accuracyM: number;
  /** Device time (ms) the fix was taken. */
  timestamp: number;
  /** False when only approximate (coarse) location is granted. */
  precise: boolean;
  mocked: boolean;
}

export type LocationResult =
  | { ok: true; fix: DeviceFix }
  | { ok: false; reason: LocationFailure; precise?: boolean };

/** Backend `locationStatus` from `/shifts/readiness`. */
export type GeofenceStatus = 'inside' | 'outside' | 'poor_accuracy' | 'no_location' | 'hub_unconfigured';

export type PresenceKind =
  | 'unknown'
  | 'locating'
  | 'on_site'
  | 'off_site'
  | 'poor_accuracy'
  | 'gps_off'
  | 'permission_denied'
  | 'hub_unconfigured'
  | 'unavailable';

export const LOCATION_MESSAGES = {
  permissionDenied: 'Location permission is required to start your shift.',
  permissionBlocked: `Location permission is required to start your shift. Allow location for ${brand.appName} in Settings.`,
  gpsOff: 'Turn on Location/GPS to start your shift.',
  locating: 'Getting your current location...',
  poorAccuracy: 'GPS accuracy is too low. Please wait a few seconds and try again.',
  approximateOnly: `Precise location is off. Allow precise location for ${brand.appName} to start your shift.`,
  unavailable: "Couldn't get your current location. Move near a door or window and try again.",
  timeout: 'Location request timed out. Try again.',
  lookupFailed: 'Could not look up this place. Check your connection and try again.',
} as const;

export function failureMessage(reason: LocationFailure): string {
  switch (reason) {
    case 'permission_denied': return LOCATION_MESSAGES.permissionDenied;
    case 'permission_blocked': return LOCATION_MESSAGES.permissionBlocked;
    case 'gps_off': return LOCATION_MESSAGES.gpsOff;
    case 'timeout': return LOCATION_MESSAGES.timeout;
    default: return LOCATION_MESSAGES.unavailable;
  }
}

export function failurePresence(reason: LocationFailure): PresenceKind {
  switch (reason) {
    case 'permission_denied':
    case 'permission_blocked':
      return 'permission_denied';
    case 'gps_off':
      return 'gps_off';
    default:
      return 'unavailable';
  }
}

export function presenceFromStatus(status: GeofenceStatus | null | undefined, onSite: boolean): PresenceKind {
  if (onSite || status === 'inside') return 'on_site';
  switch (status) {
    case 'outside': return 'off_site';
    case 'poor_accuracy': return 'poor_accuracy';
    case 'hub_unconfigured': return 'hub_unconfigured';
    case 'no_location': return 'unavailable';
    default: return 'unknown';
  }
}

/** Home card "Status" label. */
export function presenceLabel(kind: PresenceKind): string {
  switch (kind) {
    case 'on_site': return 'On site';
    case 'off_site': return 'Off site';
    case 'locating': return 'Locating…';
    case 'poor_accuracy': return 'Weak GPS';
    case 'gps_off': return 'GPS off';
    case 'permission_denied': return 'Permission needed';
    case 'hub_unconfigured': return 'Hub not configured';
    case 'unavailable': return 'No GPS fix';
    default: return '—';
  }
}

export function formatAccuracy(accuracyM: number | null | undefined): string {
  if (accuracyM == null || !Number.isFinite(accuracyM) || accuracyM < 0) return '—';
  return `${Math.max(1, Math.round(accuracyM))} m`;
}

export function formatDistance(metres: number | null | undefined): string {
  if (metres == null || !Number.isFinite(metres)) return '—';
  if (metres < 1000) return `${Math.max(10, Math.round(metres / 10) * 10)} m`;
  return `${(metres / 1000).toFixed(1)} km`;
}

/** `@react-native-community/geolocation` error → what the caller can do about it. */
export function classifyPositionError(error: { code?: number; message?: string } | null | undefined):
  'permission_denied' | 'gps_off' | 'timeout' | 'transient' {
  if (!error) return 'transient';
  if (error.code === 1) return 'permission_denied';
  if (error.code === 3) return 'timeout';
  const message = String(error.message || '');
  // Both native managers use these messages only when every location provider is disabled.
  if (error.code === 2 && /no location provider available|\/settings\)/i.test(message)) return 'gps_off';
  return 'transient';
}

export function isFreshFix(fix: Pick<DeviceFix, 'timestamp'>, nowMs: number, maxAgeMs: number): boolean {
  return nowMs - fix.timestamp <= maxAgeMs;
}

/** Lower accuracy radius wins; ties go to the newer fix. */
export function isBetterFix(candidate: DeviceFix, best: DeviceFix | null): boolean {
  if (!best) return true;
  if (candidate.accuracyM !== best.accuracyM) return candidate.accuracyM < best.accuracyM;
  return candidate.timestamp > best.timestamp;
}

export function toDeviceFix(
  position: { coords: { latitude: number; longitude: number; accuracy?: number | null }; timestamp?: number; mocked?: boolean },
  precise: boolean,
  nowMs: number,
): DeviceFix | null {
  const { latitude, longitude, accuracy } = position.coords;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude === 0 && longitude === 0) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return {
    latitude,
    longitude,
    accuracyM: typeof accuracy === 'number' && Number.isFinite(accuracy) && accuracy > 0 ? accuracy : 9999,
    timestamp: typeof position.timestamp === 'number' && position.timestamp > 0 ? position.timestamp : nowMs,
    precise,
    mocked: Boolean(position.mocked),
  };
}
