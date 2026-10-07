import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useStore } from '../store/AppStore';
import { notificationApi } from '../services/api/notificationApi';

/** How often the app checks for shift changes made from the dashboard. */
export const SHIFT_WATCH_MS = 20000;
/** On first check, unread shift notices this recent still count as news. */
const FRESH_ON_START_MS = 10 * 60 * 1000;

/**
 * App-wide watcher for admin shift changes (created / edited / cancelled).
 * The backend writes a `shift` notification for each change; when a new one
 * appears the picker sees it as a toast and every shift view re-reads the
 * backend at once (`shift/resync`), so a deleted or edited shift is never
 * left on screen. Runs on any screen while the app is in the foreground.
 */
export function useShiftChangeWatcher(): void {
  const { state, dispatch } = useStore();
  const signedIn = state.auth.isAuthenticated;
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!signedIn) {
      seen.current = null;
      return undefined;
    }
    let cancelled = false;
    let busy = false;

    const check = async () => {
      if (busy || AppState.currentState !== 'active') return;
      busy = true;
      try {
        const { items } = await notificationApi.listPage(1, 15);
        if (cancelled) return;
        const first = seen.current === null;
        const known = seen.current ?? new Set<string>();
        const fresh = items.filter(n => {
          if (known.has(n.id) || n.read || n.type !== 'shift') return false;
          if (!first) return true;
          const at = n.createdAt ? Date.parse(n.createdAt) : NaN;
          return Number.isFinite(at) && Date.now() - at < FRESH_ON_START_MS;
        });
        items.forEach(n => known.add(n.id));
        seen.current = known;
        if (fresh.length) {
          dispatch({ type: 'shift/resync' });
          const latest = fresh[0];
          dispatch({
            type: 'ui/setToast',
            value: fresh.length > 1 ? `${latest.title} (+${fresh.length - 1} more shift updates)` : `${latest.title}: ${latest.body}`,
          });
        }
      } catch {
        // offline or session ending — try again on the next tick
      } finally {
        busy = false;
      }
    };

    check();
    const id = setInterval(check, SHIFT_WATCH_MS);
    const sub = AppState.addEventListener('change', next => {
      if (next === 'active') check();
    });
    return () => {
      cancelled = true;
      clearInterval(id);
      sub.remove();
    };
  }, [signedIn, dispatch]);
}
