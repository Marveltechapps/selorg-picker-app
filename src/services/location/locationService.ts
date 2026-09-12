import { PermissionsAndroid, Platform } from 'react-native';
import Geolocation from '@react-native-community/geolocation';

export type DeviceCoords = {
  latitude: number;
  longitude: number;
  accuracyM?: number;
};

async function ensureAndroidPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const fine = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    {
      title: 'Location permission',
      message: 'Selorg Picker needs your location to start and end shifts at the hub.',
      buttonPositive: 'Allow',
      buttonNegative: 'Deny',
    },
  );
  return fine === PermissionsAndroid.RESULTS.GRANTED;
}

/**
 * Current device position for shift/home APIs.
 * Returns null when permission is denied or GPS fails (caller should toast).
 */
export function getCurrentCoords(timeoutMs = 12000): Promise<DeviceCoords | null> {
  return (async () => {
    const allowed = await ensureAndroidPermission();
    if (!allowed) return null;

    return new Promise(resolve => {
      Geolocation.getCurrentPosition(
        pos => {
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracyM:
              typeof pos.coords.accuracy === 'number' ? Math.round(pos.coords.accuracy) : undefined,
          });
        },
        () => resolve(null),
        {
          enableHighAccuracy: true,
          timeout: timeoutMs,
          maximumAge: 10_000,
        },
      );
    });
  })();
}
