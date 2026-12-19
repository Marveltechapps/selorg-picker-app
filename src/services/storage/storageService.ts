import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = '@selorg-picker/';
const TOKEN_KEY = 'token';
const TOKEN_SERVICE = 'selorg.picker.session';

type KeychainModule = {
  ACCESSIBLE?: { AFTER_FIRST_UNLOCK?: string };
  getGenericPassword: (options: { service: string }) => Promise<false | { password: string }>;
  setGenericPassword: (username: string, password: string, options: { service: string; accessible?: string }) => Promise<unknown>;
  resetGenericPassword: (options: { service: string }) => Promise<unknown>;
};

function keychainOptions(): { service: string; accessible?: string } {
  const accessible = loadKeychain()?.ACCESSIBLE?.AFTER_FIRST_UNLOCK;
  return accessible ? { service: TOKEN_SERVICE, accessible } : { service: TOKEN_SERVICE };
}

let installChecked = false;

/** Reinstall wipes AsyncStorage but iOS can keep Keychain. An upgrade still has app keys. */
async function respectInstallBoundary(): Promise<void> {
  if (installChecked) return;
  installChecked = true;
  const marker = PREFIX + 'installMarker';
  const existing = await AsyncStorage.getItem(marker);
  if (existing) return;
  const keys = await AsyncStorage.getAllKeys();
  const hasAppData = keys.some(key => key.startsWith(PREFIX));
  await AsyncStorage.setItem(marker, '1');
  if (!hasAppData) await clearSecureToken();
}

function loadKeychain(): KeychainModule | null {
  try {
    return require('react-native-keychain') as KeychainModule;
  } catch {
    return null;
  }
}

async function readSecureToken(): Promise<string | null> {
  const keychain = loadKeychain();
  if (!keychain) return null;
  try {
    const creds = await keychain.getGenericPassword({ service: TOKEN_SERVICE });
    return creds && creds.password ? creds.password : null;
  } catch {
    return null;
  }
}

async function writeSecureToken(value: string): Promise<boolean> {
  const keychain = loadKeychain();
  if (!keychain) return false;
  try {
    await keychain.setGenericPassword('session', value, keychainOptions());
    return true;
  } catch {
    return false;
  }
}

async function clearSecureToken(): Promise<void> {
  const keychain = loadKeychain();
  if (!keychain) return;
  try {
    await keychain.resetGenericPassword({ service: TOKEN_SERVICE });
  } catch {
    // A missing native module must not block logout.
  }
}

export const storageService = {
  async get<T>(key: string): Promise<T | null> {
    try {
      if (key === TOKEN_KEY) {
        await respectInstallBoundary();
        const secure = await readSecureToken();
        if (secure) return secure as T;
        const legacy = await AsyncStorage.getItem(PREFIX + TOKEN_KEY);
        if (!legacy) return null;
        const parsed = JSON.parse(legacy) as T;
        if (typeof parsed === 'string') await writeSecureToken(parsed);
        return parsed;
      }
      const raw = await AsyncStorage.getItem(PREFIX + key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  },
  async set<T>(key: string, value: T): Promise<void> {
    try {
      if (key === TOKEN_KEY && typeof value === 'string') {
        await writeSecureToken(value);
      }
      await AsyncStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      /* noop */
    }
  },
  async remove(key: string): Promise<void> {
    try {
      if (key === TOKEN_KEY) await clearSecureToken();
      await AsyncStorage.removeItem(PREFIX + key);
    } catch {
      /* noop */
    }
  },
  async loadPartial<K extends string>(keys: readonly K[]): Promise<Record<K, unknown>> {
    const out = {} as Record<K, unknown>;
    for (const k of keys) {
      const v = await this.get(k);
      if (v != null) out[k] = v;
    }
    return out;
  },
  async savePartial(subset: Record<string, unknown>): Promise<void> {
    for (const [k, v] of Object.entries(subset)) await this.set(k, v);
  },
};
