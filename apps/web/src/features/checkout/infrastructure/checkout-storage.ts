import { type CheckoutState, checkoutStateSchema } from "../application/checkout.slice";

const KEY = "ritmo.checkout";

/**
 * Reads the checkout that this tab had before a refresh.
 *
 * @returns `undefined` if there isn't one, or if it isn't valid anymore.
 * @author Nicolas Rengifo
 */
export function loadCheckout(): CheckoutState | undefined {
  try {
    return checkoutStateSchema.safeParse(JSON.parse(sessionStorage.getItem(KEY) ?? "null")).data;
  } catch {
    return undefined;
  }
}

/** The checkout works without it, so it's fine if the browser doesn't allow it. */
export function saveCheckout(state: CheckoutState): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // The user only loses the data if they refresh.
  }
}
