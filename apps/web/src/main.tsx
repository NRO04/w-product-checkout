import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { RouterProvider } from "@tanstack/react-router";
import { createStore } from "./app/store";
import { env } from "./env";
import { createHttpPaymentGateway } from "./features/checkout/infrastructure/http-payment-gateway";
import { sessionCheckoutStorage } from "./features/checkout/infrastructure/session-checkout-storage";
import { getRouter } from "./router";

const router = getRouter();
const store = createStore({
  apiUrl: env.VITE_API_URL,
  checkoutStorage: sessionCheckoutStorage,
  paymentGateway: createHttpPaymentGateway({
    url: env.VITE_PAYMENT_GATEWAY_URL,
    publicKey: env.VITE_PAYMENT_GATEWAY_PUBLIC_KEY,
  }),
});

const rootElement = document.getElementById("app")!;

if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>,
  );
}
