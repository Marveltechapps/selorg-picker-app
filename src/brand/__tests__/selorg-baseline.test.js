/**
 * Selorg must behave exactly as before white-labelling. These values are the
 * literals the Picker app used before; if one changes, Selorg changed.
 */
const fs = require('fs');
const path = require('path');
const { selorgProfile } = require('../profiles/selorg');

const root = path.join(__dirname, '../../..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n');

describe('Selorg Picker profile (unchanged values)', () => {
  it('keeps names, links and contacts', () => {
    expect(selorgProfile).toMatchObject({
      id: 'selorg',
      rnComponentName: 'SelorgPickerApp',
      displayName: 'Selorg',
      appName: 'Selorg Picker',
      logTag: 'SelorgPicker',
      support: { phone: '+91 9444183378', email: 'selorginfo@gmail.com' },
      web: { appUrl: 'https://www.selorg.com' },
      api: { prodOriginFallback: 'https://api.selorg.com' },
      pendingApprovals: [],
    });
  });

  it('keeps the green theme; fills equal the old primary with white text', () => {
    expect(selorgProfile.colors).toEqual({
      primary: '#1E8E43',
      primaryDark: '#14672F',
      primaryDeep: '#0E4A22',
      inkGreen: '#123B22',
      primarySoftBg: '#EAF5EC',
      primaryTintBorder: '#CFE7D5',
      neutralGreenBg: '#EFF3EE',
      neutralGreenBg2: '#F6F9F5',
      neutralGreenBg3: '#F6F8F5',
      mint: '#8CE0A3',
      railTint: '#BFE6C9',
      // Hard-coded literals before Phase 6 (upload boxes, muted bars / ring track).
      dashedBorder: '#9AC7A6',
      trackMuted: '#CDE7D5',
      inputBorderFocus: '#1E8E43',
      buttonDisabled: '#B7C9BC',
      primaryFill: '#1E8E43',
      onPrimaryFill: '#FFFFFF',
      // in-app loading screen: old colors.screenBg background, old primary spinner
      splashBackground: '#FFFFFF',
      splashSpinner: '#1E8E43',
    });
  });

  // Only meaningful in the Selorg run (`npm test`); `npm run test:sodakku` bundles Sodakku.
  const selorgRun = require('../../../brand.config').resolveBuildBrand() === 'selorg';
  (selorgRun ? it : it.skip)('active app values (npm test) are the old Selorg literals', () => {
    const { colors } = require('../../theme/colors');
    const { config } = require('../../constants/config');
    const { PROD_API_BASE_URL } = require('../../constants/env');
    expect(colors.primary).toBe('#1E8E43');
    expect(colors.splashBackground).toBe(colors.screenBg);
    expect(config.appVersion).toBe('Selorg Picker v1.2 (build 5)');
    expect(PROD_API_BASE_URL).toMatch(/^https:\/\/api\.selorg\.com\/api\/v1\/picker$/);
  });
});

describe('Selorg Picker native config (unchanged)', () => {
  const gradle = read('android/app/build.gradle');

  it('keeps applicationId com.selorg.picker and version in defaultConfig', () => {
    expect(gradle).toMatch(/defaultConfig \{\s*applicationId "com\.selorg\.picker"/);
    expect(gradle).toContain('versionCode 6');
    expect(gradle).toContain('versionName "1.2"');
  });

  it('signs Selorg releases with keystore.properties exactly as before', () => {
    const selorgFlavor = gradle.match(/selorg \{[\s\S]*?\n {8}\}/)[0];
    expect(selorgFlavor).toContain('RN_MAIN_COMPONENT", \'"SelorgPickerApp"\'');
    expect(selorgFlavor).toContain('signingConfig signingConfigs.release');
    expect(selorgFlavor).not.toContain('sodakku');
  });

  it('keeps the Selorg iOS settings and has no Selorg native splash change', () => {
    const pbx = read('ios/SelorgPickerApp.xcodeproj/project.pbxproj');
    expect(pbx.match(/PRODUCT_BUNDLE_IDENTIFIER = com\.selorg\.picker;/g)).toHaveLength(2);
    expect(pbx.match(/DEVELOPMENT_TEAM = 387A8ZCB5C;/g)).toHaveLength(2);
    expect(read('ios/SelorgPickerApp/AppDelegate.swift')).toContain('?? "SelorgPickerApp"');
    expect(read('android/app/src/main/res/values/styles.xml')).not.toContain('windowBackground');
  });

  it('uses the Selorg release task in the release npm script', () => {
    const pkg = JSON.parse(read('package.json'));
    expect(pkg.scripts['android:bundle:release']).toContain(':app:bundleSelorgRelease');
  });
});
