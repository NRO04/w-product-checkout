import { configureStore } from "@reduxjs/toolkit";
import { api, type ApiDependencies } from "#/shared/api/api";

/**
 * Creates the store of the app.
 *
 * @param dependencies - What the store needs from outside, so the tests can replace it.
 * @returns A new store, without any data.
 * @author Nicolas Rengifo
 */
export function createStore(dependencies: ApiDependencies) {
  return configureStore({
    reducer: { [api.reducerPath]: api.reducer },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ thunk: { extraArgument: dependencies } }).concat(api.middleware),
  });
}
