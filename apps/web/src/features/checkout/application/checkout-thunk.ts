import type { Action, ThunkAction } from "@reduxjs/toolkit";
import type { PaymentGateway } from "../domain/payment-gateway";
import type { CheckoutState } from "./checkout.slice";

/** What the checkout needs from outside. The store provides it. */
export interface CheckoutDependencies {
  paymentGateway: PaymentGateway;
}

/** A use case of the checkout that changes the store. */
export type CheckoutThunk<T> = ThunkAction<
  T,
  { checkout: CheckoutState },
  CheckoutDependencies,
  Action
>;
