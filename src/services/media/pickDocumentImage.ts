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
    if (await PermissionsAndroid.check(permission)) return true;

    const result = await PermissionsAndroid.request(permission, {
      title: 'Camera access',
      message: 'Allow the camera so Selorg can verify your face and photograph your documents.',
      buttonPositive: 'Allow',
      buttonNegative: 'Not now',
    });
    if (result === PermissionsAndroid.RESULTS.GRANTED) return true;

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
  } catch {
    return false;
  }
}

function isCameraPermissionError(errorCode?: string, errorMessage?: string): boolean {
  return errorCode === 'permission' || /permission\.CAMERA|camera permission/i.test(errorMessage || '');
}

async function fromCamera(cameraType: CameraType = 'back'): Promise<PickedDocumentImage | null> {
  const allowed = await ensureCameraPermission();
  if (!allowed) return null;

  const result = await launchCamera({
    ...PICKER_OPTS,
    saveToPhotos: false,
    cameraType,
  });
  if (result.didCancel || result.errorCode) {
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
  return fromAsset(result.assets?.[0]);
}

async function fromGallery(): Promise<PickedDocumentImage | null> {
  const result = await launchImageLibrary(PICKER_OPTS);
  if (result.didCancel || result.errorCode) {
    if (result.errorCode === 'permission') {
      Alert.alert('Permission needed', 'Allow photo library access in Settings to choose a photo.');
    } else if (result.errorMessage) {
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
      Platform.OS === 'ios'
        ? 'JPG, PNG, WEBP, or HEIC · max 10 MB'
        : 'JPG, PNG, WEBP, or HEIC · max 10 MB',
      [
        {
          text: 'Take photo',
          onPress: () => {
            void fromCamera(cameraType).then(resolve);
          },
        },
        {
          text: 'Choose from gallery',
          onPress: () => {
            void fromGallery().then(resolve);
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
