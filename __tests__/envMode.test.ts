import { resolveAppMode } from '../src/constants/env';

describe('picker APP_MODE resolution', () => {
  it('debug builds select development when override is empty', () => {
    expect(resolveAppMode(true, '')).toBe('development');
  });

  it('release builds select production when override is empty', () => {
    expect(resolveAppMode(false, '')).toBe('production');
  });

  it('module default override is empty (debug → development)', () => {
    expect(resolveAppMode(true)).toBe('development');
  });

  it('module default override is empty (release → production)', () => {
    expect(resolveAppMode(false)).toBe('production');
  });

  it('explicit production override still wins in debug (point Metro at live API)', () => {
    expect(resolveAppMode(true, 'production')).toBe('production');
  });

  it('release builds ignore APP_MODE=development from local .env', () => {
    // Prevents cleartext localhost OTP failures on release APKs.
    expect(resolveAppMode(false, 'development')).toBe('production');
  });
});
