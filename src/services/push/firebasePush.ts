import { setPushTokenProvider } from './pushTokenProvider';

type MessagingModule = {
  AuthorizationStatus: { AUTHORIZED: number; PROVISIONAL: number };
  (): {
    requestPermission: () => Promise<number>;
    getToken: () => Promise<string>;
    deleteToken: () => Promise<void>;
  };
};

/**
 * Registers a real FCM/APNs token when `@react-native-firebase/messaging` is linked.
 * Without that native module (and its Google/Apple config) registration stays off.
 */
export function installPushTokenProvider(): void {
  setPushTokenProvider(async () => {
    let messaging: MessagingModule;
    try {
      messaging = require('@react-native-firebase/messaging').default as MessagingModule;
    } catch {
      return null;
    }
    try {
      const app = messaging();
      const status = await app.requestPermission();
      const allowed =
        status === messaging.AuthorizationStatus.AUTHORIZED ||
        status === messaging.AuthorizationStatus.PROVISIONAL;
      if (!allowed) return null;
      const token = String((await app.getToken()) || '').trim();
      return token || null;
    } catch {
      return null;
    }
  });
}

export async function deleteDevicePushToken(): Promise<void> {
  try {
    const messaging = require('@react-native-firebase/messaging').default as MessagingModule;
    await messaging().deleteToken();
  } catch {
    // Logout still clears the server token.
  }
}
