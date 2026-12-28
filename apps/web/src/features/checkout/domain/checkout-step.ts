/** In the order that the user follows. */
export const CHECKOUT_STEPS = ["card", "delivery", "summary"] as const;

export type CheckoutStep = (typeof CHECKOUT_STEPS)[number];

interface CheckoutProgress {
  hasCard: boolean;
  hasDelivery: boolean;
}

/**
 * Finds the step that the user can really see. The URL can ask for one that needs data that isn't
 * there yet, like the summary in a new tab.
 *
 * @author Nicolas Rengifo
 */
export function getReachableStep(
  step: CheckoutStep,
  { hasCard, hasDelivery }: CheckoutProgress,
): CheckoutStep {
  if (step === "card" || !hasCard) return "card";
  if (step === "delivery" || !hasDelivery) return "delivery";

  return "summary";
}
