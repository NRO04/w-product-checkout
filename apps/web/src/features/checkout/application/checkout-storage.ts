import type { CheckoutState } from "./checkout.slice";

/** Where the checkout is kept, so a refresh doesn't lose it. */
export interface CheckoutStorage {
  /**
   * Gets the checkout that was saved.
   *
   * @returns `undefined` if there isn't one, or if it isn't valid anymore.
   * @author Nicolas Rengifo
   */
  load(): CheckoutState | undefined;
  /**
   * Saves the checkout. It never fails: at worst, a refresh loses the data.
   *
   * @author Nicolas Rengifo
   */
  save(state: CheckoutState): void;
}
