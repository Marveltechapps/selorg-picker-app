import { detectedPlaceError, formatDetectedPlace, movedEnoughMeters } from '../src/utils/detectedPlace';

describe('detected place display', () => {
  it('joins only the address parts that were returned', () => {
    expect(formatDetectedPlace({
      street: 'Lattice Bridge Road',
      area: 'Adyar',
      city: 'Chennai',
      pincode: '600020',
    })).toBe('Lattice Bridge Road, Adyar, Chennai, 600020');
    expect(formatDetectedPlace({ street: '  ', area: 'Adyar', city: '', pincode: null })).toBe('Adyar');
    expect(formatDetectedPlace({})).toBe('');
  });

  it('refreshes the address after a real move and ignores a jitter under 40 m', () => {
    const here = { latitude: 13.0067, longitude: 80.2206 };
    expect(movedEnoughMeters(null, here)).toBe(true);
    expect(movedEnoughMeters(here, { latitude: 13.00672, longitude: 80.22062 })).toBe(false);
    expect(movedEnoughMeters(here, { latitude: 13.008, longitude: 80.2206 })).toBe(true);
  });

  it('uses a distinct message for permission, GPS, timeout, and a failed lookup', () => {
    expect(detectedPlaceError('permission_denied')).toMatch(/permission/i);
    expect(detectedPlaceError('permission_blocked')).toMatch(/Settings/);
    expect(detectedPlaceError('gps_off')).toMatch(/GPS/);
    expect(detectedPlaceError('timeout')).toMatch(/timed out/i);
    expect(detectedPlaceError('unavailable')).toMatch(/Couldn't get your current location/);
  });
});
