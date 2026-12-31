import {
  useAiActions as useAiActionsImpl,
  type AiActions,
} from '@sudobility/screenwriter_lib';
import { useCreditPaywall } from './CreditPaywall';

// The AI-action engine (availability, consent gate, busy / error, credit
// balance, run) lives in `@sudobility/screenwriter_lib`. Its one UI coupling
// is opening the out-of-credits paywall, which this wrapper takes from the
// `CreditPaywallProvider` the app mounts.
export { explainAiError, type AiActions } from '@sudobility/screenwriter_lib';

/** The shared `useAiActions`, with the paywall opener from `CreditPaywallProvider`. */
export function useAiActions(): AiActions {
  const { openPaywall } = useCreditPaywall();
  return useAiActionsImpl({ openPaywall });
}
