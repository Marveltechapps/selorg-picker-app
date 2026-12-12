import { isApiError } from '../services/api/client';

export type ShiftAction = 'load' | 'book' | 'start';

const NETWORK_MESSAGE = 'Unable to connect. Please check your internet connection and try again.';

const BY_CODE: Record<string, string> = {
  WRONG_DARK_STORE: "You're not assigned to this Dark Store.",
  NO_DARK_STORE: "You're not assigned to a Dark Store yet. Please contact your hub manager.",
  ROLE_MISMATCH: 'This shift is not available for your role.',
  SHIFT_FULL: 'This shift is already fully booked. Please select another available shift.',
  SHIFT_ALREADY_BOOKED: 'This shift is already booked.',
  SHIFT_TOO_EARLY: 'Your shift has not started yet.',
  SHIFT_EXPIRED: 'This shift has expired.',
  SHIFT_CLOSED: 'This shift is no longer open.',
  ANOTHER_SHIFT_ACTIVE: 'Another shift is already active. End it before starting a new one.',
  ONBOARDING_INCOMPLETE: 'Complete your onboarding before using shifts.',
  ACCOUNT_SUSPENDED: 'Your account has been suspended.',
  ACCOUNT_INACTIVE: 'Your account is inactive. Please contact your hub manager.',
  GPS_ACCURACY_LOW: 'GPS accuracy is too low. Please wait a few seconds and try again.',
  LOCATION_REQUIRED: 'Turn on Location/GPS to start your shift.',
  MOCK_LOCATION: 'Turn off mock location before starting your shift.',
  HUB_REQUIRED: 'Your shift is not linked to a hub. Contact your manager.',
  UNSAFE_RETRY: 'This request may have reached the server. Check before trying again.',
  NETWORK_UNAVAILABLE: NETWORK_MESSAGE,
  TIMEOUT: NETWORK_MESSAGE,
};

/** Codes whose server message is authored for end users and carries useful specifics. */
const PASS_THROUGH = new Set([
  'SHIFT_OVERLAP', 'OUTSIDE_GEOFENCE', 'HUB_LOCATION_MISSING', 'CANCELLATION_WINDOW_CLOSED',
]);

const FALLBACK: Record<ShiftAction, string> = {
  load: "Couldn't load shifts. Please try again.",
  book: 'Unable to book this shift. Please refresh and try again.',
  start: 'Unable to start this shift. Please refresh and try again.',
};

/** Maps a shift API failure to a safe, user-facing message. */
export function shiftErrorMessage(error: unknown, action: ShiftAction): string {
  if (!isApiError(error)) return FALLBACK[action];
  if (error.appCode === 'UNSAFE_RETRY') return BY_CODE.UNSAFE_RETRY;
  if (error.status === 0) return NETWORK_MESSAGE;
  const code = error.appCode || '';
  if (BY_CODE[code]) return BY_CODE[code];
  if (PASS_THROUGH.has(code) && error.message) return error.message;
  return FALLBACK[action];
}

/** Whether the failure means the list on screen is stale and should be re-fetched. */
export function isStaleShiftError(error: unknown): boolean {
  if (!isApiError(error)) return false;
  return [
    'SHIFT_FULL', 'SHIFT_ALREADY_BOOKED', 'SHIFT_CLOSED', 'SHIFT_EXPIRED', 'SHIFT_TOO_EARLY',
    'ASSIGNMENT_NOT_FOUND', 'SHIFT_NOT_FOUND', 'ANOTHER_SHIFT_ACTIVE',
  ].includes(error.appCode || '');
}
