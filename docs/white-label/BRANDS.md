# Picker app brands (Selorg, Sodakku)

One codebase builds two separate apps. The brand is chosen **when the app is
built**, never at runtime.

| | Selorg (unchanged) | Sodakku |
|---|---|---|
| Android application ID | `com.selorg.picker` | `com.sodakku.picker` |
| iOS bundle ID | `com.selorg.picker` | `com.sodakku.picker` |
| App name | SelorgPickerApp (Android) / Picker Pro (iOS) | Sodakku Picker |
| RN component | `SelorgPickerApp` | `SodakkuPicker` |
| JS env file | `.env` | `.env.sodakku` |
| Android signing | `android/keystore.properties` | `android/keystore-sodakku.properties` |
| Launch splash | none on Android (as before); iOS text launch screen | approved logo on yellow `#FACA02` (Android flavor + iOS `LaunchScreen-Sodakku`) |
| Theme | green `#1E8E43` | yellow `#FACA02` actions with navy `#173966` text |

The Picker app has no Firebase, deep links or Maps key, so there is nothing
to separate there.

## How the brand is chosen

- `APP_BRAND` (unset = `selorg`, unknown value = error) is read by
  `brand.config.js`, which Babel, Metro, Jest and `scripts/brand-exec.js` share.
- Metro resolves `@active-brand-profile` to one file in `src/brand/profiles/`,
  so a bundle contains one brand only. App code imports `brand` from
  `src/brand`.
- Android: flavors `selorg` and `sodakku`. Each flavor's release JS bundle
  task is pinned to its brand in `android/app/build.gradle`.
- iOS: `Debug-Sodakku` / `Release-Sodakku` configurations (scheme `Sodakku`).
  `ios/.xcode.env` sets `APP_BRAND` from the configuration.
- The native code starts the component of its own brand, so a bundle of the
  other brand cannot start.

## Commands

| | Selorg | Sodakku |
|---|---|---|
| Metro | `npm start` | `npm run start:sodakku` |
| Run Android | `npm run android` | `npm run android:sodakku` |
| Run iOS | `npm run ios` | `npm run ios:sodakku` (after `pod install`) |
| Release AAB | `npm run android:bundle:release` (`:app:bundleSelorgRelease`) | `npm run android:bundle:release:sodakku` |
| Tests | `npm test` | `npm run test:sodakku` |

Gradle task names now include the flavor: `assembleSelorgDebug`,
`bundleSelorgRelease`, `assembleSodakkuDebug`, and so on. Build output still
goes to `C:/n/...` (set in `android/settings.gradle`).

## Safety checks

- `.env.sodakku` must say `APP_BRAND=sodakku` and may not contain any
  `selorg.com` URL. A Sodakku release bundle also needs a real https API URL
  (not the `sodakku-placeholder.invalid` placeholder).
- At startup a Sodakku build refuses to call any `selorg.com` host.
- A Sodakku Android release is refused without its own keystore.

## Before the first Sodakku release

See `pendingApprovals` in `src/brand/profiles/sodakku.ts`, plus: upload
keystore, Apple team, API URL, support contacts and version numbers.
