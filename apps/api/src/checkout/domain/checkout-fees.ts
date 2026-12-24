export const CHECKOUT_FEES = Symbol("CHECKOUT_FEES");

export interface CheckoutFees {
  baseFeeInCents: number;
  deliveryFeeInCents: number;
}
