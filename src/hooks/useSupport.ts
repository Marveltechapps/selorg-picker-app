import { useCallback, useEffect, useRef } from 'react';
import { useStore } from '../store/AppStore';
import { nowClock } from '../utils/formatters';
import { supportApi } from '../services/api/supportApi';
import { ApiError } from '../services/api/client';

export function useSupport() {
  const { state, dispatch } = useStore();
  const { support } = state;
  const busy = useRef(false);

  const loadChat = useCallback(async () => {
    try {
      const messages = await supportApi.getChatMessages();
      dispatch({ type: 'support/setMessages', messages });
    } catch {
      // Keep whatever is already in state if the inbox cannot load.
    }
  }, [dispatch]);

  useEffect(() => {
    void loadChat();
  }, [loadChat]);

  const sendChat = useCallback(
    async (overrideText?: string) => {
      const t = (overrideText ?? support.chatInput).trim();
      if (!t || busy.current) return;
      busy.current = true;
      dispatch({ type: 'support/pushMessage', who: 'me', text: t, time: nowClock() });
      dispatch({ type: 'support/setTyping', value: true });
      try {
        await supportApi.sendMessage({ text: t });
        const messages = await supportApi.getChatMessages();
        dispatch({ type: 'support/setMessages', messages });
      } catch (e) {
        dispatch({
          type: 'ui/setToast',
          value: e instanceof ApiError ? e.message : 'Failed to send message',
        });
      } finally {
        dispatch({ type: 'support/setTyping', value: false });
        busy.current = false;
      }
    },
    [support.chatInput, dispatch],
  );

  return {
    ...support,
    setChatInput: (value: string) => dispatch({ type: 'support/setChatInput', value }),
    sendChat: () => {
      void sendChat();
    },
    quickChat: (t: string) => {
      void sendChat(t);
    },
  };
}
