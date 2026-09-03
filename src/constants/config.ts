/** App-wide configuration. Swap USE_MOCKS to false once the real API is wired. */
export const config = {
  appVersion: 'Selorg Picker v2.4.1 (build 241)',
  apiBaseUrl: 'https://api.selorg.in/api/v1/picker',
  apiTimeoutMs: 20000,
  USE_MOCKS: true,
  otpLength: 4,
  resendCooldownSec: 24,
  minWithdrawal: 100,
  geofenceMeters: 150,
  supportPhone: '1800 123 456',
  supportEmail: 'help@selorg.in',
} as const;
