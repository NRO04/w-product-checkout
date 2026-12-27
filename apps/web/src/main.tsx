import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { RouterProvider } from "@tanstack/react-router";
import { createStore } from "./app/store";
import { env } from "./env";
import { getRouter } from "./router";

const router = getRouter();
const store = createStore({ apiUrl: env.VITE_API_URL });

const rootElement = document.getElementById("app")!;

if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>,
  );
}
