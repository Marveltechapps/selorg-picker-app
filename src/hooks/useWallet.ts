import { useCallback } from 'react';
import { useStore } from '../store/AppStore';
import { walletApi } from '../services/api/walletApi';
import { config } from '../constants/config';

const AVAILABLE = 4850;

export function useWallet() {
  const { state, dispatch } = useStore();
  const { wallet } = state;

  const submitWithdraw = useCallback(async () => {
    const amt = parseInt(wallet.wdAmount, 10);
    if (!amt || amt < config.minWithdrawal) {
      dispatch({ type: 'ui/setToast', value: `Enter an amount of ₹${config.minWithdrawal} or more` });
      return;
    }
    if (amt > AVAILABLE) {
      dispatch({ type: 'ui/setToast', value: 'Amount exceeds available balance' });
      return;
    }
    // single-flight: reuse wdKey as idempotencyKey (18 §must-not-double-call)
    await walletApi.withdraw({ amount: amt, idempotencyKey: wallet.wdKey ?? `wd_${Date.now()}` });
    dispatch({ type: 'wallet/closeWithdraw' });
    dispatch({ type: 'ui/setToast', value: 'Withdrawal requested · status: Pending' });
  }, [wallet.wdAmount, wallet.wdKey, dispatch]);

  return {
    ...wallet,
    available: AVAILABLE,
    openWithdraw: () => dispatch({ type: 'wallet/openWithdraw' }),
    closeWithdraw: () => dispatch({ type: 'wallet/closeWithdraw' }),
    setAmount: (value: string) => dispatch({ type: 'wallet/setAmount', value }),
    submitWithdraw,
  };
}
