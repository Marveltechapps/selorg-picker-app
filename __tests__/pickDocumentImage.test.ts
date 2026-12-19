import { Alert, PermissionsAndroid, Platform } from 'react-native';
import { launchCamera } from 'react-native-image-picker';
import { captureFacePhoto } from '../src/services/media/pickDocumentImage';

const launch = launchCamera as jest.Mock;

async function runCameraFlow<T>(work: Promise<T>): Promise<T> {
  const pending = work;
  // fromCamera: settle → permission (maybe settle) → launch (maybe retry settle)
  for (let i = 0; i < 6; i += 1) {
    await Promise.resolve();
    jest.advanceTimersByTime(400);
    await Promise.resolve();
  }
  return pending;
}

describe('captureFacePhoto', () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    Object.defineProperty(Platform, 'OS', { get: () => 'android' });
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  afterAll(() => {
    Object.defineProperty(Platform, 'OS', { get: () => originalOS });
  });

  it('requests CAMERA before opening the front camera', async () => {
    jest
      .spyOn(PermissionsAndroid, 'check')
      .mockResolvedValueOnce(false)
      .mockResolvedValue(true);
    jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(PermissionsAndroid.RESULTS.GRANTED);
    launch.mockResolvedValue({ didCancel: true });

    await expect(runCameraFlow(captureFacePhoto())).resolves.toBeNull();

    expect(PermissionsAndroid.request).toHaveBeenCalledWith(
      PermissionsAndroid.PERMISSIONS.CAMERA,
      expect.objectContaining({ buttonPositive: 'Allow' }),
    );
    expect(launch).toHaveBeenCalledWith(
      expect.objectContaining({ cameraType: 'front', saveToPhotos: false }),
    );
  });

  it('does not open the camera when CAMERA is denied', async () => {
    jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(false);
    jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(PermissionsAndroid.RESULTS.DENIED);

    await expect(runCameraFlow(captureFacePhoto())).resolves.toBeNull();

    expect(launch).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith(
      'Camera access is off',
      expect.stringContaining('Allow camera access'),
      expect.any(Array),
    );
  });

  it('retries once when launchCamera reports a transient Activity error', async () => {
    jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(true);
    launch
      .mockResolvedValueOnce({
        errorCode: 'others',
        errorMessage: 'Activity error',
      })
      .mockResolvedValueOnce({ didCancel: true });

    await expect(runCameraFlow(captureFacePhoto())).resolves.toBeNull();

    expect(launch).toHaveBeenCalledTimes(2);
  });
});
