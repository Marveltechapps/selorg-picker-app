import type { BadgeTone } from '../types';
import type { PickerShiftStatus, ShiftSlotDto } from '../types/api';

export type ShiftCardKind =
  | 'available'
  | 'full'
  | 'booked_waiting'
  | 'booked_ready'
  | 'started'
  | 'completed'
  | 'expired'
  | 'closed';

export interface ShiftCardState {
  kind: ShiftCardKind;
  badge: string;
  tone: BadgeTone;
  canBook: boolean;
  canStart: boolean;
}

const BADGES: Record<ShiftCardKind, { badge: string; tone: BadgeTone }> = {
  available: { badge: 'Available', tone: 'info' },
  full: { badge: 'Full', tone: 'danger' },
  booked_waiting: { badge: 'Booked', tone: 'info' },
  booked_ready: { badge: 'Active', tone: 'success' },
  started: { badge: 'ON SHIFT', tone: 'success' },
  completed: { badge: 'Completed', tone: 'neutral' },
  expired: { badge: 'Expired', tone: 'warning' },
  closed: { badge: 'Closed', tone: 'neutral' },
};

/** Offset to add to the device clock so it matches the backend clock. */
export function serverClockOffset(serverNowIso: string | null | undefined, receivedAtMs: number): number {
  const server = serverNowIso ? Date.parse(serverNowIso) : NaN;
  return Number.isFinite(server) ? server - receivedAtMs : 0;
}

const KIND_BY_SHIFT_STATUS: Record<PickerShiftStatus, ShiftCardKind> = {
  BOOKED: 'booked_waiting',
  ACTIVE: 'booked_ready',
  STARTED: 'started',
  COMPLETED: 'completed',
  EXPIRED: 'expired',
};

/**
 * UI state for a slot, taken only from the last backend response
 * (`shiftStatus`, else `bookingState` / `canStart` from older backends). The
 * device clock never moves a card from Booked to Active; the app re-reads the
 * backend at each boundary instead (`nextShiftBoundaryMs`).
 */
export function deriveShiftCardState(slot: ShiftSlotDto): ShiftCardState {
  let kind: ShiftCardKind;
  const fromStatus = slot.shiftStatus ? KIND_BY_SHIFT_STATUS[slot.shiftStatus] : undefined;
  const state = slot.bookingState;
  if (fromStatus) kind = fromStatus;
  else if (state === 'booked') kind = slot.canStart ? 'booked_ready' : 'booked_waiting';
  else if (state === 'available' || state === 'full' || state === 'started' || state === 'completed' || state === 'expired' || state === 'closed') kind = state;
  else kind = 'closed';
  return {
    kind,
    ...BADGES[kind],
    canBook: kind === 'available',
    canStart: kind === 'booked_ready',
  };
}

/**
 * Next instant (server clock, ms) at which the backend will report a different
 * status for one of these slots: a booking's start / end, or an open slot
 * closing at its start. Used only to schedule a re-read.
 */
export function nextShiftBoundaryMs(slots: ShiftSlotDto[], serverNowMs: number): number | null {
  const instants: (string | null)[] = [];
  for (const s of slots) {
    if (s.shiftStatus === 'BOOKED' || (!s.shiftStatus && s.bookingState === 'booked')) instants.push(s.startAt, s.startOpensAt, s.endAt);
    else if (s.shiftStatus === 'ACTIVE' || s.shiftStatus === 'STARTED') instants.push(s.endAt);
    else if (s.bookingState === 'available' || s.bookingState === 'full') instants.push(s.startAt);
  }
  const future = instants
    .map(iso => (iso ? Date.parse(iso) : NaN))
    .filter(t => Number.isFinite(t) && t > serverNowMs);
  return future.length ? Math.min(...future) : null;
}

/** `"10h"`, `"24h"`, `"8h 30m"`. */
export function durationLabel(minutes: number | null | undefined): string | null {
  if (!minutes || minutes <= 0) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/** `"1 hour"`, `"30 min"`, `"No break"`. */
export function breakLabel(minutes: number): string {
  if (!minutes) return 'No break';
  if (minutes % 60 === 0) return `${minutes / 60} hour${minutes === 60 ? '' : 's'}`;
  return minutes > 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes} min`;
}
