import type { AppState } from '../state';
import type { Action } from '../actions';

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
          syncNonce: state.shift.syncNonce + 1,
        },
      };
    case 'shift/checkout':
      return {
        ...state,
        shift: { ...state.shift, active: false, elapsed: 0, targetShiftId: null, syncNonce: state.shift.syncNonce + 1 },
      };
    case 'shift/sync': {
      const elapsed = Math.max(0, Math.floor(action.elapsed));
      const s = state.shift;
      if (s.active === action.active && (!action.active || Math.abs(s.elapsed - elapsed) <= 2)) return state;
      return {
        ...state,
        shift: {
          ...s,
          active: action.active,
          elapsed: action.active ? elapsed : 0,
          targetShiftId: action.active ? s.targetShiftId : null,
        },
      };
    }
    case 'shift/resync':
      return { ...state, shift: { ...state.shift, syncNonce: state.shift.syncNonce + 1 } };
    case 'shift/tick': {
      const s = state.shift;
      if (!s.active && s.resendIn <= 0 && state.auth.resendIn <= 0) return state;
      return {
        ...state,
        shift: {
          ...s,
          elapsed: s.active ? s.elapsed + 1 : s.elapsed,
          resendIn: Math.max(0, s.resendIn - 1),
        },
        auth: { ...state.auth, resendIn: Math.max(0, state.auth.resendIn - 1) },
      };
    }
    default:
      return null;
  }
}
