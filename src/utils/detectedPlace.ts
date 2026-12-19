import { LOCATION_MESSAGES, type LocationFailure } from './locationFix';

export interface DetectedParts {
  street?: string | null;
  area?: string | null;
  city?: string | null;
  pincode?: string | null;
}

/** Street, area, city, and PIN joined only from parts the geocoder actually returned. */
export function formatDetectedPlace(parts: DetectedParts): string {
  const bits = [parts.street, parts.area, parts.city, parts.pincode]
    .map(part => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean);
  return bits.join(', ');
}

/** Re-geocode after the picker has moved far enough that the street may have changed. */
export function movedEnoughMeters(
  from: { latitude: number; longitude: number } | null,
  to: { latitude: number; longitude: number },
  thresholdM = 40,
): boolean {
  if (!from) return true;
  const dLat = ((to.latitude - from.latitude) * Math.PI) / 180;
  const dLng = ((to.longitude - from.longitude) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos((from.latitude * Math.PI) / 180) * Math.cos((to.latitude * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  const metres = 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return metres >= thresholdM;
}

export function detectedPlaceError(reason: LocationFailure): string {
  switch (reason) {
    case 'permission_denied':
      return 'Location permission is off. Allow location to see where you are.';
    case 'permission_blocked':
      return LOCATION_MESSAGES.permissionBlocked;
    case 'gps_off':
      return 'Turn on GPS to see your current location.';
    case 'timeout':
      return LOCATION_MESSAGES.timeout;
    default:
      return LOCATION_MESSAGES.unavailable;
  }
}
