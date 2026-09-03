import { useCallback, useRef } from 'react';
import { useStore } from '../store/AppStore';
import { nowClock } from '../utils/formatters';
import { supportApi } from '../services/api/supportApi';

export function useSupport() {
  const { state, dispatch } = useStore();
  const { support } = state;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sendChat = useCallback(
    (overrideText?: string) => {
      const t = (overrideText ?? support.chatInput).trim();
      if (!t) return;
      dispatch({ type: 'support/pushMessage', who: 'me', text: t, time: nowClock() });
      dispatch({ type: 'support/setTyping', value: true });
      void supportApi.sendMessage({ text: t });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        dispatch({
          type: 'support/pushMessage',
          who: 'agent',
          text: 'Thanks, I’ve noted that. A support agent will follow up shortly — is there anything else I can help with?',
          time: nowClock(),
        });
        dispatch({ type: 'support/setTyping', value: false });
      }, 1400);
    },
    [support.chatInput, dispatch],
  );

  return {
    ...support,
    setChatInput: (value: string) => dispatch({ type: 'support/setChatInput', value }),
    sendChat: () => sendChat(),
    quickChat: (t: string) => sendChat(t),
  };
}
