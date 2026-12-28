import { configureStore } from "@reduxjs/toolkit";
import { checkoutSlice } from "#/features/checkout/application/checkout.slice";
import type { CheckoutStorage } from "#/features/checkout/application/checkout-storage";
import type { CheckoutDependencies } from "#/features/checkout/application/checkout-thunk";
import { api, type ApiDependencies } from "#/shared/api/api";

export interface StoreDependencies extends ApiDependencies, CheckoutDependencies {
  checkoutStorage: CheckoutStorage;
}

/**
 * Creates the store of the app, with the checkout that was saved.
 *
 * @param dependencies - What the store needs from outside, so the tests can replace it.
 * @author Nicolas Rengifo
 */
export function createStore(dependencies: StoreDependencies) {
  const { checkoutStorage } = dependencies;
  const store = configureStore({
    reducer: { [api.reducerPath]: api.reducer, [checkoutSlice.name]: checkoutSlice.reducer },
    preloadedState: {
      [checkoutSlice.name]: checkoutStorage.load() ?? checkoutSlice.getInitialState(),
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ thunk: { extraArgument: dependencies } }).concat(api.middleware),
  });

  let saved = store.getState().checkout;
  store.subscribe(() => {
    const { checkout } = store.getState();
    if (checkout === saved) return;

    saved = checkout;
    checkoutStorage.save(checkout);
  });

  return store;
}

type AppStore = ReturnType<typeof createStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
