import { useCallback, useRef } from 'react';
import { useStore } from '../store/AppStore';
import { formatElapsed } from '../utils/formatters';
import { shiftApi } from '../services/api/shiftApi';
import { ApiError } from '../services/api/client';
import type { ShiftStep } from '../types';

export function useShift() {
  const { state, dispatch } = useStore();
  const { shift } = state;
  const busy = useRef(false);

  const startShift = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const readiness = await shiftApi.readiness();
      if (!readiness.ready) {
        const reason = readiness.blockers?.[0] || 'Move on-site to start your shift';
        dispatch({ type: 'ui/setToast', value: reason });
        return;
      }
      dispatch({ type: 'shift/setStep', step: 'location' });
    } catch (e) {
      dispatch({ type: 'ui/setToast', value: e instanceof ApiError ? e.message : 'Could not check shift readiness' });
    } finally {
      busy.current = false;
    }
  }, [dispatch]);

  const startWork = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      await shiftApi.start();
      dispatch({ type: 'shift/startWork' });
    } catch (e) {
      dispatch({ type: 'ui/setToast', value: e instanceof ApiError ? e.message : 'Could not start shift' });
    } finally {
      busy.current = false;
    }
  }, [dispatch]);

  const checkout = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      await shiftApi.end();
      dispatch({ type: 'shift/checkout' });
    } catch (e) {
      dispatch({ type: 'ui/setToast', value: e instanceof ApiError ? e.message : 'Could not end shift' });
    } finally {
      busy.current = false;
    }
  }, [dispatch]);

  const setStep = useCallback((step: ShiftStep) => dispatch({ type: 'shift/setStep', step }), [dispatch]);
  const closeSheet = useCallback(() => dispatch({ type: 'shift/setStep', step: 'none' }), [dispatch]);

  return {
    ...shift,
    timer: formatElapsed(shift.elapsed),
    setStep,
    startShift,
    startWork,
    checkout,
    closeSheet,
  };
}
