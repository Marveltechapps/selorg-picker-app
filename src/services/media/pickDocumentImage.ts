import { Alert, Linking, PermissionsAndroid, Platform } from 'react-native';
import {
  launchCamera,
  launchImageLibrary,
  type Asset,
  type CameraType,
  type ImageLibraryOptions,
  type PhotoQuality,
} from 'react-native-image-picker';
import { ensureImageBase64, type EnsuredImage } from './ensureImageBase64';

const PICKER_OPTS: ImageLibraryOptions = {
  mediaType: 'photo',
  selectionLimit: 1,
  quality: 0.7 as PhotoQuality,
  maxWidth: 1600,
  maxHeight: 1600,
  includeBase64: true,
  includeExtra: true,
};

export type PickedDocumentImage = EnsuredImage;

type PickOptions = {
  cameraType?: CameraType;
};

/** Production-safe camera diagnostics (no photo bytes / URIs / PII). */
function cameraLog(event: string, detail?: Record<string, string | boolean | number | undefined>) {
  const parts = Object.entries(detail || {})
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}=${String(v)}`)
    .join(' ');
  console.warn(`[Camera] ${event}${parts ? ` ${parts}` : ''}`);
}

/**
 * Android Alert / permission dialogs leave the Activity mid-transition.
 * launchCamera during that window fails silently or returns "Activity error"
 * more often in release builds than in debug.
 * Use setTimeout only — InteractionManager was removed in RN 0.87+.
 */
function waitForUiSettle(ms = 280): Promise<void> {
  return new Promise(resolve => {
    setTimeout(resolve, ms);
  });
}

function mimeFromAsset(asset: Asset): string {
  const named = (asset.fileName || asset.uri || '').split('.').pop()?.toLowerCase();
  if (asset.type) return String(asset.type).toLowerCase();
  if (named === 'png') return 'image/png';
  if (named === 'webp') return 'image/webp';
  if (named === 'heic' || named === 'heif') return 'image/heic';
  return 'image/jpeg';
}

async function fromAsset(asset?: Asset | null): Promise<PickedDocumentImage | null> {
  if (!asset?.uri) return null;

  if (typeof asset.fileSize === 'number' && asset.fileSize > 10 * 1024 * 1024) {
    Alert.alert('File too large', 'Please use an image smaller than 10 MB.');
    return null;
  }

  const ensured = await ensureImageBase64({
    uri: asset.uri,
    base64: asset.base64 || undefined,
    mimeType: mimeFromAsset(asset),
    fileName: asset.fileName || undefined,
  });
  return ensured;
}

/**
 * react-native-image-picker refuses to open the camera on Android when CAMERA
 * is in the manifest but not granted at runtime. Release APKs hit that path
 * on face verification, profile photos, and KYC capture.
 */
export async function ensureCameraPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    const permission = PermissionsAndroid.PERMISSIONS.CAMERA;
    const already = await PermissionsAndroid.check(permission);
    cameraLog('permission_check', { granted: already });
    if (already) return true;

    const result = await PermissionsAndroid.request(permission, {
      title: 'Camera access',
      message: 'Allow the camera so Selorg can verify your face and photograph your documents.',
      buttonPositive: 'Allow',
      buttonNegative: 'Not now',
    });
    cameraLog('permission_request', { result });

    if (result === PermissionsAndroid.RESULTS.GRANTED) {
      // Native ActivityCompat visibility lags the JS promise on some OEMs.
      await waitForUiSettle(200);
      return true;
    }

    const blocked = result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN;
    Alert.alert(
      'Camera access is off',
      blocked
        ? 'Allow camera access for Selorg in Settings, then capture your photo.'
        : 'Allow camera access to verify your face and photograph documents.',
      blocked
        ? [
            { text: 'Not now', style: 'cancel' },
            { text: 'Open Settings', onPress: () => { void Linking.openSettings(); } },
          ]
        : [{ text: 'OK' }],
    );
    return false;
  } catch (err) {
    cameraLog('permission_error', {
      message: err instanceof Error ? err.message : 'unknown',
    });
    return false;
  }
}

function isCameraPermissionError(errorCode?: string, errorMessage?: string): boolean {
  return (
    errorCode === 'permission' ||
    /permission\.CAMERA|camera permission|obtain the same/i.test(errorMessage || '')
  );
}

function isTransientActivityError(errorCode?: string, errorMessage?: string): boolean {
  return /activity error|current activity|null activity/i.test(
    `${errorCode || ''} ${errorMessage || ''}`,
  );
}

async function launchCameraSafe(cameraType: CameraType) {
  const opts = {
    ...PICKER_OPTS,
    saveToPhotos: false as const,
    cameraType,
  };

  cameraLog('launch', { cameraType, platform: Platform.OS });
  let result = await launchCamera(opts);

  if (
    !result.didCancel &&
    result.errorCode &&
    isTransientActivityError(result.errorCode, result.errorMessage)
  ) {
    cameraLog('launch_retry', { reason: result.errorMessage || result.errorCode });
    await waitForUiSettle(350);
    result = await launchCamera(opts);
  }

  return result;
}

async function fromCamera(cameraType: CameraType = 'back'): Promise<PickedDocumentImage | null> {
  try {
    await waitForUiSettle();
    const allowed = await ensureCameraPermission();
    if (!allowed) {
      cameraLog('launch_blocked', { reason: 'permission_denied' });
      return null;
    }

    const result = await launchCameraSafe(cameraType);
    if (result.didCancel) {
      cameraLog('cancelled');
      return null;
    }
    if (result.errorCode) {
      cameraLog('launch_error', {
        code: result.errorCode,
        message: result.errorMessage,
      });
      if (isCameraPermissionError(result.errorCode, result.errorMessage)) {
        Alert.alert(
          'Camera access is off',
          'Allow camera access for Selorg in Settings, then capture your photo.',
          [
            { text: 'Not now', style: 'cancel' },
            { text: 'Open Settings', onPress: () => { void Linking.openSettings(); } },
          ],
        );
      } else if (result.errorMessage) {
        Alert.alert('Camera', result.errorMessage);
      }
      return null;
    }

    const picked = await fromAsset(result.assets?.[0]);
    cameraLog('capture_ok', { hasAsset: !!picked });
    return picked;
  } catch (err) {
    cameraLog('launch_exception', {
      message: err instanceof Error ? err.message : 'unknown',
    });
    Alert.alert('Camera', 'Could not open the camera. Please try again.');
    return null;
  }
}

/**
 * Gallery selection goes through the Android System Photo Picker
 * (react-native-image-picker -> AndroidX PickVisualMedia, images only).
 * The picker grants temporary read access to the chosen photo, so the app
 * declares no READ_MEDIA_IMAGES / READ_MEDIA_VIDEO / READ_EXTERNAL_STORAGE
 * permission (Google Play Photo & Video Permissions policy).
 */
async function fromGallery(): Promise<PickedDocumentImage | null> {
  const result = await launchImageLibrary(PICKER_OPTS);
  if (result.didCancel || result.errorCode) {
    if (result.errorMessage) {
      Alert.alert('Gallery', result.errorMessage);
    }
    return null;
  }
  return fromAsset(result.assets?.[0]);
}

/** Shows Camera / Gallery chooser and returns a Base64-ready image, or null if cancelled. */
export function pickDocumentImage(
  title = 'Upload document',
  opts?: PickOptions,
): Promise<PickedDocumentImage | null> {
  const cameraType = opts?.cameraType || 'back';
  return new Promise(resolve => {
    Alert.alert(
      title,
      'JPG, PNG, WEBP, or HEIC · max 10 MB',
      [
        {
          text: 'Take photo',
          onPress: () => {
            // Defer past Alert dismiss so permission + camera intents can attach.
            void (async () => {
              await waitForUiSettle();
              resolve(await fromCamera(cameraType));
            })();
          },
        },
        {
          text: 'Choose from gallery',
          onPress: () => {
            void (async () => {
              await waitForUiSettle();
              resolve(await fromGallery());
            })();
          },
        },
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => resolve(null),
        },
      ],
    );
  });
}

/** Profile / avatar pick — prefers the front camera. */
export function pickProfilePhoto(): Promise<PickedDocumentImage | null> {
  return pickDocumentImage('Change profile photo', { cameraType: 'front' });
}

/** Face verification — live front-camera capture only; gallery images are not accepted. */
export function captureFacePhoto(): Promise<PickedDocumentImage | null> {
  return fromCamera('front');
}
