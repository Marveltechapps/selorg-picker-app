/**
 * The bundled profile follows APP_BRAND. `npm test` runs this as Selorg;
 * `npm run test:sodakku` runs it as Sodakku.
 */
const { resolveBuildBrand } = require('../../../brand.config');

describe('active brand', () => {
  it('matches the build-time APP_BRAND', () => {
    const { brand } = require('..');
    expect(brand.id).toBe(resolveBuildBrand());
  });

  it('feeds the theme, legal URL and support contacts from the same profile', () => {
    const { brand } = require('..');
    const { colors } = require('../../theme/colors');
    const { PROD_WEB_APP_URL } = require('../../constants/legal');
    const { config } = require('../../constants/config');
    expect(colors.primary).toBe(brand.colors.primary);
    expect(colors.primaryFill).toBe(brand.colors.primaryFill);
    expect(PROD_WEB_APP_URL).toBe(brand.web.appUrl);
    expect(config.supportPhone).toBe(brand.support.phone);
    expect(config.supportEmail).toBe(brand.support.email);
    expect(config.appVersion.startsWith(brand.appName)).toBe(true);
  });
});
