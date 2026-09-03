# Selorg Picker App — React Native (CLI + TypeScript)

Native reproduction of `../_source/Selorg Picker Pro (Standalone).html` (the design
source of truth). A **picker workforce app**: OTP login, onboarding wizard, status
gates, shift attendance, performance, payouts/withdraw, profile & sub-flows, support
chat. No handheld picking / barcode scanner UI (that is a separate HHD app).

## Quick start

```bash
npm install
npx react-native start
```

```bash
npx react-native run-android
```

- iOS: `cd ios && pod install && cd .. && npx react-native run-ios`
- Fonts: drop the 6 `.ttf` files named in `src/assets/fonts/README.txt`, then
  `npx react-native-asset`. Falls back to the system font until then.

## Checks

```bash
npx tsc --noEmit
```

```bash
npm run lint
```

Both are clean (0 TS errors, 0 ESLint errors). The JS bundle builds with
`npx react-native bundle --platform android --entry-file index.js --bundle-output /tmp/b.js`.

## Layout

`src/` — `screens/`, `overlays/`, `components/`, `navigation/`, `store/` (slices),
`hooks/`, `services/api/` (+ typed mocks in `mock/`), `theme/`, `types/`, `utils/`,
`constants/`. See **`../PICKER_ARCHITECTURE.md`** for the full map and
**`../PICKER_SCREEN_MATRIX.md`** / **`../PICKER_INTERACTION_AUDIT.md`** for the
screen + interaction inventory.

## Notes

- `src/constants/config.ts` → `USE_MOCKS: true`. Set `false` and point `apiBaseUrl`
  at the real `/api/v1/picker` backend to go live; the service layer is already typed.
- `__DEV__` builds show a small **DS** button (bottom-right) to preview the
  loading / empty / error / offline data-state variants from the design.
