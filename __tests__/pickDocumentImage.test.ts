import { Alert, PermissionsAndroid, Platform } from 'react-native';
import { launchCamera } from 'react-native-image-picker';
import { captureFacePhoto } from '../src/services/media/pickDocumentImage';

const launch = launchCamera as jest.Mock;

describe('captureFacePhoto', () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
    Object.defineProperty(Platform, 'OS', { get: () => 'android' });
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  afterAll(() => {
    Object.defineProperty(Platform, 'OS', { get: () => originalOS });
  });

  it('requests CAMERA before opening the front camera', async () => {
    jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(false);
    jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(PermissionsAndroid.RESULTS.GRANTED);
    launch.mockResolvedValue({ didCancel: true });

    await expect(captureFacePhoto()).resolves.toBeNull();

    expect(PermissionsAndroid.request).toHaveBeenCalledWith(
      PermissionsAndroid.PERMISSIONS.CAMERA,
      expect.objectContaining({ buttonPositive: 'Allow' }),
    );
    expect(launch).toHaveBeenCalledWith(expect.objectContaining({ cameraType: 'front', saveToPhotos: false }));
  });

  it('does not open the camera when CAMERA is denied', async () => {
    jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(false);
    jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(PermissionsAndroid.RESULTS.DENIED);

    await expect(captureFacePhoto()).resolves.toBeNull();

    expect(launch).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith(
      'Camera access is off',
      expect.stringContaining('Allow camera access'),
      expect.any(Array),
    );
  });
});
