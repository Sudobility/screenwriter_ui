import { createContext, useContext, type ReactNode } from 'react';

/**
 * The out-of-credits paywall seam. An AI action refused for want of credits
 * (`INSUFFICIENT_CREDITS`, surfaced by `useAiActions`) opens the store
 * instead of only reporting an error. The store UI itself (RevenueCat) lives
 * in each app, which hands its openers to `CreditPaywallProvider`. Without a
 * provider both are no-ops, so an AI component in a unit test is safe.
 */
export interface CreditPaywallContextValue {
  /** Opens the store because a job was refused for credits. */
  openPaywall: () => void;
  /** Closes it without buying. */
  closePaywall: () => void;
}

const CreditPaywallContext = createContext<CreditPaywallContextValue>({
  openPaywall: () => {},
  closePaywall: () => {},
});

/** The app supplies the openers of its own store / paywall UI. */
export function CreditPaywallProvider({
  value,
  children,
}: {
  value: CreditPaywallContextValue;
  children: ReactNode;
}) {
  return (
    <CreditPaywallContext.Provider value={value}>
      {children}
    </CreditPaywallContext.Provider>
  );
}

export function useCreditPaywall(): CreditPaywallContextValue {
  return useContext(CreditPaywallContext);
}
