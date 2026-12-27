import { RouterProvider } from "@tanstack/react-router";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { createStore } from "#/app/store";
import { getRouter } from "#/router";
import { API_URL } from "./fake-api";

/**
 * Opens the app in a page, with an empty store, as a new visit does.
 *
 * @param path - Page to open, like `/products/1?quantity=2`.
 * @returns The user that clicks and types in it.
 * @author Nicolas Rengifo
 */
export function renderApp(path: string) {
  window.history.replaceState(null, "", path);

  render(
    <Provider store={createStore({ apiUrl: API_URL })}>
      <RouterProvider router={getRouter()} />
    </Provider>,
  );

  return userEvent.setup();
}
