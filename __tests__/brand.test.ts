import { BRAND_KEY, brandAssets } from '../src/brands';
import selorg from '../src/brands/selorg';
import sodakku from '../src/brands/sodakku';
import { colors } from '../src/theme/colors';
import { config } from '../src/constants/config';
import { LOCATION_MESSAGES } from '../src/utils/locationFix';

describe('active brand', () => {
  it('defaults to selorg with the spinner splash', () => {
    expect(BRAND_KEY).toBe('selorg');
    expect(brandAssets.splash).toBeUndefined();
  });

  it('keeps the original Selorg colours', () => {
    expect(colors.primary).toBe('#1E8E43');
    expect(colors.primaryText).toBe('#1E8E43');
    expect(colors.onPrimary).toBe('#FFFFFF');
    expect(colors.primaryDark).toBe('#14672F');
    expect(colors.primaryDeep).toBe('#0E4A22');
    expect(colors.inkGreen).toBe('#123B22');
    expect(colors.primarySoftBg).toBe('#EAF5EC');
    expect(colors.primaryTintBorder).toBe('#CFE7D5');
    expect(colors.mint).toBe('#8CE0A3');
    expect(colors.railTint).toBe('#BFE6C9');
    expect(colors.inputBorderFocus).toBe('#1E8E43');
  });

  it('keeps the original Selorg contacts, links and copy', () => {
    expect(config.supportPhone).toBe('+91 9444183378');
    expect(config.supportEmail).toBe('selorginfo@gmail.com');
    expect(config.termsUrl).toBe('https://selorg.in/terms');
    expect(config.privacyUrl).toBe('https://selorg.in/privacy');
    expect(config.appVersion).toBe('Selorg Picker v2.4.1 (build 241)');
    expect(LOCATION_MESSAGES.permissionBlocked).toBe(
      'Location permission is required to start your shift. Allow location for Selorg Picker in Settings.',
    );
  });
});

describe('brand registry', () => {
  it('selorg uses the existing logo and no splash artwork', () => {
    expect(selorg.assets.logo).toBeDefined();
    expect(selorg.assets.splash).toBeUndefined();
  });

  it('sodakku uses #F3E008, its logo as a full-screen splash, and its support contacts', () => {
    expect(sodakku.colors.primary).toBe('#F3E008');
    expect(sodakku.colors.onPrimary).not.toBe('#FFFFFF');
    expect(sodakku.assets.splash).toBeDefined();
    expect(sodakku.assets.splashBackground).toMatch(/^#[0-9A-F]{6}$/);
    expect(sodakku.config.supportEmail).toBe('admin@sodakku.com');
    expect(sodakku.config.supportPhone.replace(/\D/g, '')).toBe('919498050649');
  });
});
