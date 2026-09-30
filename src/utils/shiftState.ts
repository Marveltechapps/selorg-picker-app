import type { BadgeTone } from '../types';
import type { ShiftSlotDto } from '../types/api';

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
  booked_waiting: { badge: 'Booked', tone: 'success' },
  booked_ready: { badge: 'Booked', tone: 'success' },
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

/**
 * UI state for a slot. The backend's `bookingState` is authoritative; the
 * server-corrected clock only advances a booked slot across its absolute
 * start / end instants between refreshes (overnight windows included, since
 * `startOpensAt` / `endAt` are full timestamps). The backend re-validates on start.
 */
export function deriveShiftCardState(slot: ShiftSlotDto, serverNowMs: number): ShiftCardState {
  let kind: ShiftCardKind;
  switch (slot.bookingState) {
    case 'booked': {
      const endAt = slot.endAt ? Date.parse(slot.endAt) : NaN;
      const opensAt = slot.startOpensAt ? Date.parse(slot.startOpensAt) : NaN;
      if (Number.isFinite(endAt) && serverNowMs >= endAt) kind = 'expired';
      else if (!Number.isFinite(opensAt)) kind = slot.canStart ? 'booked_ready' : 'booked_waiting';
      else kind = serverNowMs >= opensAt ? 'booked_ready' : 'booked_waiting';
      break;
    }
    case 'available': {
      const startAt = slot.startAt ? Date.parse(slot.startAt) : NaN;
      kind = Number.isFinite(startAt) && serverNowMs >= startAt ? 'closed' : 'available';
      break;
    }
    case 'full':
    case 'started':
    case 'completed':
    case 'expired':
    case 'closed':
      kind = slot.bookingState;
      break;
    default:
      kind = 'closed';
  }
  return {
    kind,
    ...BADGES[kind],
    canBook: kind === 'available',
    canStart: kind === 'booked_ready',
  };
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
