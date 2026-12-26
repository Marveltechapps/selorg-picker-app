/**
 * Sodakku Picker is a separate app: own ids, own signing, and no Selorg
 * value or host anywhere in its profile.
 */
const fs = require('fs');
const path = require('path');
const { sodakkuProfile } = require('../profiles/sodakku');

const root = path.join(__dirname, '../../..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n');
const exists = rel => fs.existsSync(path.join(root, rel));

describe('Sodakku Picker profile', () => {
  it('contains no Selorg name, host or contact', () => {
    const { assets, ...rest } = sodakkuProfile;
    expect(JSON.stringify(rest)).not.toMatch(/selorg/i);
    expect(JSON.stringify(rest)).not.toContain('9444183378');
  });

  it('uses its own component name and the documented Sodakku hosts', () => {
    expect(sodakkuProfile.rnComponentName).toBe('SodakkuPicker');
    expect(sodakkuProfile.api.prodOriginFallback).toBe('https://api.sodakku.com');
    expect(sodakkuProfile.web.appUrl).toBe('https://www.sodakku.com');
    expect(sodakkuProfile.support.phone).toBe('+919498050649');
    expect(sodakkuProfile.support.email).toBe('support@sodakku.com');
    expect(sodakkuProfile.pendingApprovals.length).toBeGreaterThan(0);
  });

  it('uses the approved logo and the yellow theme from it', () => {
    expect(read('src/brand/profiles/sodakku.ts')).toContain('assets/brand/sodakku/picker-logo.jpg');
    expect(exists('assets/brand/sodakku/picker-logo.jpg')).toBe(true);
    expect(sodakkuProfile.colors.primaryFill).toBe('#FACA02');
    expect(sodakkuProfile.colors.onPrimaryFill).toBe('#A12702');
    expect(sodakkuProfile.colors.primary).toBe('#A12702');
    expect(sodakkuProfile.colors.splashBackground).toBe('#FACA02');
  });
});

describe('Sodakku API isolation', () => {
  const { assertBrandApiIsolation } = require('../../constants/env');

  it('refuses Selorg hosts for a non-Selorg build and leaves Selorg alone', () => {
    expect(() => assertBrandApiIsolation('https://api.selorg.com/api/v1/picker', 'sodakku')).toThrow(/Selorg host/);
    expect(assertBrandApiIsolation('https://api.example.org/api/v1/picker', 'sodakku')).toBe('https://api.example.org/api/v1/picker');
    expect(assertBrandApiIsolation('https://api.selorg.com/api/v1/picker', 'selorg')).toBe('https://api.selorg.com/api/v1/picker');
  });
});

describe('Sodakku Picker Android', () => {
  const gradle = read('android/app/build.gradle');
  const flavor = gradle.match(/sodakku \{[\s\S]*?\n {8}\}/)[0];

  it('has its own application id, component and signing', () => {
    expect(flavor).toContain('applicationId "com.sodakku.picker"');
    expect(flavor).toContain('RN_MAIN_COMPONENT", \'"SodakkuPicker"\'');
    expect(flavor).toContain('signingConfigs.sodakkuRelease');
    expect(flavor).not.toMatch(/signingConfigs\.release\b/);
    expect(gradle).toContain('rootProject.file("keystore-sodakku.properties")');
  });

  it('pins each flavor JS bundle to its brand', () => {
    expect(gradle).toContain("task.nodeExecutableAndArgs.set(['node', 'scripts/brand-exec.js', bundleBrand])");
    expect(gradle).toContain('debuggableVariants = ["selorgDebug", "sodakkuDebug"]');
  });

  it('has its own name, icons and yellow launch splash', () => {
    expect(read('android/app/src/sodakku/res/values/strings.xml')).toContain('Sodakku Picker');
    expect(read('android/app/src/sodakku/res/values/ic_launcher_background.xml')).toContain('#FACA02');
    expect(read('android/app/src/sodakku/res/values/styles.xml')).toContain('@drawable/splash_background');
    expect(exists('android/app/src/sodakku/res/drawable-xxhdpi/splash_logo.png')).toBe(true);
    for (const d of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) {
      for (const n of ['ic_launcher', 'ic_launcher_round', 'ic_launcher_foreground']) {
        expect(exists(`android/app/src/sodakku/res/mipmap-${d}/${n}.png`)).toBe(true);
      }
    }
    expect(read('android/app/src/main/java/com/selorgpickerapp/MainActivity.kt')).toContain('BuildConfig.RN_MAIN_COMPONENT');
  });
});

describe('Sodakku Picker iOS', () => {
  const pbx = read('ios/SelorgPickerApp.xcodeproj/project.pbxproj');
  const plist = read('ios/Sodakku/Info-Sodakku.plist');

  it('has Debug-Sodakku / Release-Sodakku with its own bundle id and no Selorg team', () => {
    expect(pbx.match(/PRODUCT_BUNDLE_IDENTIFIER = com\.sodakku\.picker;/g)).toHaveLength(2);
    expect(pbx.match(/INFOPLIST_FILE = "Sodakku\/Info-Sodakku\.plist";/g)).toHaveLength(2);
    expect(pbx.match(/ASSETCATALOG_COMPILER_APPICON_NAME = "AppIcon-Sodakku";/g)).toHaveLength(2);
    expect(pbx.match(/DEVELOPMENT_TEAM = "\$\(SODAKKU_DEVELOPMENT_TEAM\)";/g)).toHaveLength(2);
    expect(pbx.match(/DEVELOPMENT_TEAM = 387A8ZCB5C;/g)).toHaveLength(2);
    for (const name of ['Debug-Sodakku', 'Release-Sodakku']) {
      let from = 0;
      let found = 0;
      while (from < pbx.length) {
        const start = pbx.indexOf(`/* ${name} */ = {`, from);
        if (start < 0) break;
        const end = pbx.indexOf(`name = "${name}";`, start);
        expect(end).toBeGreaterThan(start);
        expect(pbx.slice(start, end)).not.toContain('387A8ZCB5C');
        found += 1;
        from = end + 1;
      }
      expect(found).toBeGreaterThanOrEqual(1);
    }
  });

  it('has its own name, component and launch screen', () => {
    expect(plist).toContain('<string>Sodakku Picker</string>');
    expect(plist).toContain('<key>RNMainComponent</key>\n\t<string>SodakkuPicker</string>');
    expect(plist).not.toMatch(/selorg/i);
    const launch = read('ios/Sodakku/LaunchScreen-Sodakku.storyboard');
    expect(launch).toContain('image="SodakkuSplashLogo"');
    expect(launch).not.toMatch(/selorg/i);
  });

  it('bundles Sodakku JS for Sodakku configurations', () => {
    expect(read('ios/.xcode.env')).toMatch(/\*Sodakku\*\) export APP_BRAND=sodakku/);
    expect(read('ios/Podfile')).toContain("'Debug-Sodakku' => :debug, 'Release-Sodakku' => :release");
  });
});
