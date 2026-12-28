import { type Action, configureStore, type ThunkAction } from "@reduxjs/toolkit";
import { checkoutSlice } from "#/features/checkout/application/checkout.slice";
import type { PaymentGateway } from "#/features/checkout/domain/payment-gateway";
import { loadCheckout, saveCheckout } from "#/features/checkout/infrastructure/checkout-storage";
import { api, type ApiDependencies } from "#/shared/api/api";

export interface StoreDependencies extends ApiDependencies {
  paymentGateway: PaymentGateway;
}

/**
 * Creates the store of the app, with the checkout that this tab had before a refresh.
 *
 * @param dependencies - What the store needs from outside, so the tests can replace it.
 * @author Nicolas Rengifo
 */
export function createStore(dependencies: StoreDependencies) {
  const store = configureStore({
    reducer: { [api.reducerPath]: api.reducer, [checkoutSlice.name]: checkoutSlice.reducer },
    preloadedState: { [checkoutSlice.name]: loadCheckout() ?? checkoutSlice.getInitialState() },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ thunk: { extraArgument: dependencies } }).concat(api.middleware),
  });

  let saved = store.getState().checkout;
  store.subscribe(() => {
    const { checkout } = store.getState();
    if (checkout === saved) return;

    saved = checkout;
    saveCheckout(checkout);
  });

  return store;
}

type AppStore = ReturnType<typeof createStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
export type AppThunk<T> = ThunkAction<T, RootState, StoreDependencies, Action>;
