import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { RouterProvider } from "@tanstack/react-router";
import { createStore } from "./app/store";
import { appConfig } from "./config/app.config";
import { createHttpPaymentGateway } from "./features/checkout/infrastructure/http-payment-gateway";
import { sessionCheckoutStorage } from "./features/checkout/infrastructure/session-checkout-storage";
import { getRouter } from "./router";

const router = getRouter();
const store = createStore({
  apiUrl: appConfig.apiUrl,
  checkoutStorage: sessionCheckoutStorage,
  paymentGateway: createHttpPaymentGateway(appConfig.paymentGateway),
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
