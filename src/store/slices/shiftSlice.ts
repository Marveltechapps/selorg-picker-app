import { initialBreak, type AppState, type ShiftBreak } from '../state';
import type { Action } from '../actions';

function sameBreak(a: ShiftBreak, b: ShiftBreak): boolean {
  return a.onBreak === b.onBreak && a.allowance === b.allowance && Math.abs(a.used - b.used) <= 2;
}

export function shiftSlice(state: AppState, action: Action): AppState | null {
  switch (action.type) {
    case 'shift/setStep':
      return { ...state, shift: { ...state.shift, step: action.step } };
    case 'shift/setTarget':
      return { ...state, shift: { ...state.shift, targetShiftId: action.shiftId } };
    case 'shift/setPresence':
      return { ...state, shift: { ...state.shift, presence: { ...state.shift.presence, ...action.value } } };
    case 'shift/startWork':
      return {
        ...state,
        shift: {
          ...state.shift,
          step: 'none',
          active: true,
          elapsed: Math.max(0, Math.floor(action.elapsed ?? 0)),
          brk: initialBreak,
          syncNonce: state.shift.syncNonce + 1,
        },
      };
    case 'shift/checkout':
      return {
        ...state,
        shift: {
          ...state.shift,
          active: false,
          elapsed: 0,
          brk: initialBreak,
          targetShiftId: null,
          syncNonce: state.shift.syncNonce + 1,
        },
      };
    case 'shift/sync': {
      const s = state.shift;
      if (!action.active) {
        if (!s.active) return state;
        return { ...state, shift: { ...s, active: false, elapsed: 0, brk: initialBreak, targetShiftId: null } };
      }
      // Sources without break-aware time only confirm the flag; a fresh activation asks Home for the figures.
      if (action.elapsed == null) {
        if (s.active) return state;
        return { ...state, shift: { ...s, active: true, elapsed: 0, syncNonce: s.syncNonce + 1 } };
      }
      const elapsed = Math.max(0, Math.floor(action.elapsed));
      const brk = action.brk ?? s.brk;
      if (s.active && Math.abs(s.elapsed - elapsed) <= 2 && sameBreak(s.brk, brk)) return state;
      return { ...state, shift: { ...s, active: true, elapsed, brk } };
    }
    case 'shift/setBreak':
      return { ...state, shift: { ...state.shift, brk: action.brk } };
    case 'shift/resync':
      return { ...state, shift: { ...state.shift, syncNonce: state.shift.syncNonce + 1 } };
    case 'shift/tick': {
      const s = state.shift;
      if (!s.active && s.resendIn <= 0 && state.auth.resendIn <= 0) return state;
      const onBreak = s.active && s.brk.onBreak;
      // The allowance running out only warns; the picker ends the break themselves.
      const limitHit = onBreak && s.brk.allowance > 0 && s.brk.used + 1 === s.brk.allowance;
      return {
        ...state,
        shift: {
          ...s,
          elapsed: s.active ? s.elapsed + 1 : s.elapsed,
          brk: onBreak ? { ...s.brk, used: s.brk.used + 1 } : s.brk,
          resendIn: Math.max(0, s.resendIn - 1),
        },
        auth: { ...state.auth, resendIn: Math.max(0, state.auth.resendIn - 1) },
        ui: limitHit ? { ...state.ui, toast: 'Break time is over · turn off break to resume your shift' } : state.ui,
      };
    }
    default:
      return null;
  }
}
