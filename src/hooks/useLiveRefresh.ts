import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useStore } from '../store/AppStore';

/** Default silent re-read interval for shift / attendance views while focused. */
export const LIVE_REFRESH_MS = 30000;

/**
 * Keeps a backend-backed view current without a manual refresh: re-reads on
 * screen focus, app resume, every shift start/checkout/reconnect (`syncNonce`)
 * and on an interval while the screen is focused. Server-side changes (admin
 * edits, automatic checkout at shift end) therefore reach the UI on their own.
 */
export function useLiveRefresh(refresh: () => void, pollMs: number = LIVE_REFRESH_MS): void {
  const { state } = useStore();
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  useFocusEffect(
    useCallback(() => {
      refreshRef.current();
      const sub = AppState.addEventListener('change', next => {
        if (next === 'active') refreshRef.current();
      });
      const id = setInterval(() => {
        if (AppState.currentState === 'active') refreshRef.current();
      }, pollMs);
      return () => {
        sub.remove();
        clearInterval(id);
      };
    }, [pollMs]),
  );

  const firstNonce = useRef(state.shift.syncNonce);
  useEffect(() => {
    if (state.shift.syncNonce !== firstNonce.current) refreshRef.current();
  }, [state.shift.syncNonce]);
}
