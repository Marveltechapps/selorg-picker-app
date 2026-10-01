jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import { deriveShiftCardState, nextShiftBoundaryMs, serverClockOffset, breakLabel } from '../src/utils/shiftState';
import { shiftErrorMessage, isStaleShiftError } from '../src/utils/shiftErrors';
import { ApiError } from '../src/services/api/client';
import type { ShiftSlotDto } from '../src/types/api';

/** Instant for a wall-clock time in IST (UTC+5:30). */
const ist = (y: number, m: number, d: number, h = 0, mi = 0) =>
  Date.UTC(y, m - 1, d, h, mi) - 330 * 60000;
const iso = (ms: number) => new Date(ms).toISOString();

function slot(over: Partial<ShiftSlotDto> = {}): ShiftSlotDto {
  return {
    id: 's1', label: 'Morning Shift', date: '2026-09-29', dateDisplay: 'Tue, 29 Sep',
    startTime: '08:00', endTime: '18:00', timeDisplay: '8:00 AM – 6:00 PM', endDisplay: '6:00 PM',
    startAt: iso(ist(2026, 9, 29, 8)), endAt: iso(ist(2026, 9, 29, 18)), durationMinutes: 600,
    isOvernight: false, breakMinutes: 60, capacity: 5, bookedCount: 2, remainingSlots: 3,
    hubId: 'adyar', hubName: 'Adyar Dark Store', workforceRole: 'picker',
    bookingState: 'booked', shiftStatus: 'BOOKED', myStatus: 'ASSIGNED', myStartedAt: null, myStartedAtDisplay: null,
    startOpensAt: iso(ist(2026, 9, 29, 8)), startOpensDisplay: '8:00 AM',
    canBook: false, canStart: false, serverNow: iso(ist(2026, 9, 29, 7, 30)), timezone: 'Asia/Kolkata',
    ...over,
  };
}

describe('deriveShiftCardState (server status only)', () => {
  it('shows a BOOKED shift as Booked with Start My Shift disabled', () => {
    const ui = deriveShiftCardState(slot());
    expect(ui.kind).toBe('booked_waiting');
    expect(ui.badge).toBe('Booked');
    expect(ui.canStart).toBe(false);
  });

  it('never turns BOOKED into Active on its own, whatever canStart says', () => {
    expect(deriveShiftCardState(slot({ canStart: true })).canStart).toBe(false);
  });

  it('shows an ACTIVE shift as Active with Start My Shift enabled', () => {
    const ui = deriveShiftCardState(slot({ shiftStatus: 'ACTIVE', canStart: true }));
    expect(ui.kind).toBe('booked_ready');
    expect(ui.badge).toBe('Active');
    expect(ui.canStart).toBe(true);
  });

  it('never allows starting an expired, completed or started shift', () => {
    expect(deriveShiftCardState(slot({ shiftStatus: 'EXPIRED', bookingState: 'expired' })).canStart).toBe(false);
    expect(deriveShiftCardState(slot({ shiftStatus: 'COMPLETED', bookingState: 'completed' })).canStart).toBe(false);
    const started = deriveShiftCardState(slot({ shiftStatus: 'STARTED', bookingState: 'started', myStatus: 'STARTED' }));
    expect(started.badge).toBe('ON SHIFT');
    expect(started.canStart).toBe(false);
  });

  it('offers booking only for available slots and shows full / closed slots correctly', () => {
    const open = { shiftStatus: null, myStatus: null } as const;
    expect(deriveShiftCardState(slot({ ...open, bookingState: 'available' })).canBook).toBe(true);
    const full = deriveShiftCardState(slot({ ...open, bookingState: 'full', bookedCount: 5, remainingSlots: 0 }));
    expect(full.badge).toBe('Full');
    expect(full.canBook).toBe(false);
    expect(deriveShiftCardState(slot({ ...open, bookingState: 'closed' })).canBook).toBe(false);
  });

  it('falls back to bookingState + canStart for backends without shiftStatus', () => {
    expect(deriveShiftCardState(slot({ shiftStatus: undefined, canStart: false })).kind).toBe('booked_waiting');
    expect(deriveShiftCardState(slot({ shiftStatus: undefined, canStart: true })).kind).toBe('booked_ready');
  });
});

describe('nextShiftBoundaryMs', () => {
  it('wakes at the start of a BOOKED shift (5 PM booked at 4:55 PM)', () => {
    const five = slot({
      startAt: iso(ist(2026, 9, 29, 17)), startOpensAt: iso(ist(2026, 9, 29, 17)), endAt: iso(ist(2026, 9, 29, 22)),
    });
    expect(nextShiftBoundaryMs([five], ist(2026, 9, 29, 16, 55))).toBe(ist(2026, 9, 29, 17));
  });

  it('wakes at the end of an ACTIVE / STARTED shift and ignores past instants', () => {
    const active = slot({ shiftStatus: 'ACTIVE' });
    expect(nextShiftBoundaryMs([active], ist(2026, 9, 29, 9))).toBe(ist(2026, 9, 29, 18));
    expect(nextShiftBoundaryMs([active], ist(2026, 9, 29, 19))).toBeNull();
  });

  it('picks the earliest boundary across several shifts and days', () => {
    const later = slot({ id: 's2', startAt: iso(ist(2026, 9, 30, 8)), startOpensAt: iso(ist(2026, 9, 30, 8)), endAt: iso(ist(2026, 9, 30, 18)) });
    const open = slot({ id: 's3', shiftStatus: null, bookingState: 'available', startAt: iso(ist(2026, 9, 29, 7, 45)) });
    expect(nextShiftBoundaryMs([later, slot(), open], ist(2026, 9, 29, 7, 30))).toBe(ist(2026, 9, 29, 7, 45));
  });
});

describe('clock and labels', () => {
  it('derives the server clock offset', () => {
    expect(serverClockOffset('2026-09-29T02:30:00.000Z', Date.parse('2026-09-29T02:29:00.000Z'))).toBe(60000);
    expect(serverClockOffset(null, 123)).toBe(0);
  });

  it('formats break durations', () => {
    expect(breakLabel(60)).toBe('1 hour');
    expect(breakLabel(30)).toBe('30 min');
    expect(breakLabel(0)).toBe('No break');
  });
});

describe('shiftErrorMessage', () => {
  const err = (status: number, appCode?: string, message = 'E11000 duplicate key error collection') =>
    new ApiError(status, message, undefined, appCode);

  it('maps backend codes to the specified messages', () => {
    expect(shiftErrorMessage(err(403, 'WRONG_DARK_STORE'), 'book')).toBe("You're not assigned to this Dark Store.");
    expect(shiftErrorMessage(err(403, 'ROLE_MISMATCH'), 'book')).toBe('This shift is not available for your role.');
    expect(shiftErrorMessage(err(409, 'SHIFT_FULL'), 'book')).toBe('This shift is already fully booked. Please select another available shift.');
    expect(shiftErrorMessage(err(409, 'SHIFT_ALREADY_BOOKED'), 'book')).toBe('This shift is already booked.');
    expect(shiftErrorMessage(err(409, 'SHIFT_TOO_EARLY'), 'start')).toBe('Your shift has not started yet.');
    expect(shiftErrorMessage(err(409, 'SHIFT_EXPIRED'), 'start')).toBe('This shift has expired.');
    expect(shiftErrorMessage(err(404, 'ASSIGNMENT_NOT_FOUND'), 'start')).toBe('Unable to start this shift. Please refresh and try again.');
    expect(shiftErrorMessage(err(0, 'NETWORK_UNAVAILABLE'), 'load')).toBe('Unable to connect. Please check your internet connection and try again.');
  });

  it('never exposes raw server errors', () => {
    expect(shiftErrorMessage(err(500, 'INTERNAL'), 'book')).not.toMatch(/E11000/);
    expect(shiftErrorMessage(new Error('boom'), 'start')).toBe('Unable to start this shift. Please refresh and try again.');
  });

  it('flags errors that make the list stale', () => {
    expect(isStaleShiftError(err(409, 'SHIFT_FULL'))).toBe(true);
    expect(isStaleShiftError(err(0, 'NETWORK_UNAVAILABLE'))).toBe(false);
  });
});
