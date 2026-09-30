jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import { deriveShiftCardState, serverClockOffset, breakLabel } from '../src/utils/shiftState';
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
    bookingState: 'booked', myStatus: 'ASSIGNED', myStartedAt: null, myStartedAtDisplay: null,
    startOpensAt: iso(ist(2026, 9, 29, 8)), startOpensDisplay: '8:00 AM',
    canBook: false, canStart: false, serverNow: iso(ist(2026, 9, 29, 7, 30)), timezone: 'Asia/Kolkata',
    ...over,
  };
}

describe('deriveShiftCardState', () => {
  it('keeps Start My Shift disabled before the scheduled start', () => {
    const ui = deriveShiftCardState(slot(), ist(2026, 9, 29, 7, 30));
    expect(ui.kind).toBe('booked_waiting');
    expect(ui.canStart).toBe(false);
  });

  it('enables Start My Shift exactly at the start time', () => {
    expect(deriveShiftCardState(slot(), ist(2026, 9, 29, 8)).canStart).toBe(true);
  });

  it('handles an overnight 6 PM → 4 AM shift across midnight', () => {
    const night = slot({
      startAt: iso(ist(2026, 9, 29, 18)), startOpensAt: iso(ist(2026, 9, 29, 18)),
      endAt: iso(ist(2026, 9, 30, 4)), isOvernight: true,
    });
    expect(deriveShiftCardState(night, ist(2026, 9, 29, 17)).canStart).toBe(false);
    expect(deriveShiftCardState(night, ist(2026, 9, 30, 2)).canStart).toBe(true);
    expect(deriveShiftCardState(night, ist(2026, 9, 30, 4)).kind).toBe('expired');
  });

  it('never allows starting an expired, completed or started shift', () => {
    const after = ist(2026, 9, 29, 19);
    expect(deriveShiftCardState(slot(), after).kind).toBe('expired');
    expect(deriveShiftCardState(slot({ bookingState: 'expired' }), ist(2026, 9, 29, 9)).canStart).toBe(false);
    expect(deriveShiftCardState(slot({ bookingState: 'completed' }), ist(2026, 9, 29, 9)).canStart).toBe(false);
    const started = deriveShiftCardState(slot({ bookingState: 'started', myStatus: 'STARTED' }), ist(2026, 9, 29, 9));
    expect(started.badge).toBe('ON SHIFT');
    expect(started.canStart).toBe(false);
  });

  it('offers booking only for available slots and shows full slots as Full', () => {
    const before = ist(2026, 9, 29, 7);
    expect(deriveShiftCardState(slot({ bookingState: 'available', myStatus: null }), before).canBook).toBe(true);
    const full = deriveShiftCardState(slot({ bookingState: 'full', myStatus: null, bookedCount: 5, remainingSlots: 0 }), before);
    expect(full.badge).toBe('Full');
    expect(full.canBook).toBe(false);
    expect(deriveShiftCardState(slot({ bookingState: 'available', myStatus: null }), ist(2026, 9, 29, 8, 1)).canBook).toBe(false);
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
