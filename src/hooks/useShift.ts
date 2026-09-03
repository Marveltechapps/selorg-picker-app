import { useCallback } from 'react';
import { useStore } from '../store/AppStore';
import { formatElapsed } from '../utils/formatters';
import { shiftApi } from '../services/api/shiftApi';
import type { ShiftStep } from '../types';

export function useShift() {
  const { state, dispatch } = useStore();
  const { shift } = state;

  const startShift = useCallback(async () => {
    await shiftApi.readiness();
    dispatch({ type: 'shift/setStep', step: 'location' });
  }, [dispatch]);

  const startWork = useCallback(async () => {
    await shiftApi.start();
    dispatch({ type: 'shift/startWork' });
  }, [dispatch]);

  const checkout = useCallback(async () => {
    await shiftApi.end();
    dispatch({ type: 'shift/checkout' });
  }, [dispatch]);

  return {
    ...shift,
    timer: formatElapsed(shift.elapsed),
    setStep: (step: ShiftStep) => dispatch({ type: 'shift/setStep', step }),
    startShift,
    startWork,
    checkout,
    closeSheet: () => dispatch({ type: 'shift/setStep', step: 'none' }),
  };
}
