import { RouterProvider } from "@tanstack/react-router";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { createStore } from "#/app/store";
import { createHttpOrderService } from "#/features/checkout/infrastructure/http-order-service";
import { sessionCheckoutStorage } from "#/features/checkout/infrastructure/session-checkout-storage";
import { getRouter } from "#/router";
import { API_URL } from "./fake-api";
import { buildPaymentGateway } from "./fake-payment-gateway";

/**
 * Opens the app in a page, with a new store, as a visit or a refresh does.
 *
 * @param path - Page to open, like `/products/1?quantity=2`.
 * @param paymentGateway - Only for the cases where it must be different.
 * @returns The user that clicks and types in it.
 * @author Nicolas Rengifo
 */
export function renderApp(path: string, paymentGateway = buildPaymentGateway()) {
  window.history.replaceState(null, "", path);

  const store = createStore({
    apiUrl: API_URL,
    checkoutStorage: sessionCheckoutStorage,
    orderService: createHttpOrderService(API_URL),
    paymentGateway,
  });

  render(
    <Provider store={store}>
      <RouterProvider router={getRouter()} />
    </Provider>,
  );

  return userEvent.setup();
}
