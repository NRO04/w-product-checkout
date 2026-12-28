import { act, screen, waitFor } from "@testing-library/react";
import { buildProduct } from "#/testing/build-product";
import { buildTransaction } from "#/testing/build-transaction";
import { failWith, fakeApi } from "#/testing/fake-api";
import { renderApp } from "#/testing/render-app";
import type { TransactionStatus } from "../../../api/transaction.schema";

const shoes = buildProduct();
const { id } = buildTransaction();
const PAGE = `/transactions/${id}`;

/** Answers each request with the next status, and then repeats the last one. */
function fakeTransaction(...statuses: TransactionStatus[]) {
  const answer = jest.fn(() => {
    const status = statuses.length > 1 ? statuses.shift() : statuses[0];
    return Response.json({ data: buildTransaction({ status }) });
  });
  fakeApi([shoes], { [`/api/v1${PAGE}`]: answer });

  return answer;
}

describe("TransactionPage", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows an approved payment", async () => {
    fakeTransaction("APPROVED");
    renderApp(PAGE);

    expect(await screen.findByRole("heading", { name: "Paid. It's all yours." })).toBeVisible();
    expect(await screen.findByText("2 × Road Running Shoes")).toBeVisible();
    expect(screen.getByText("$392.700")).toBeVisible();
    expect(screen.getByText("Visa ending 4242")).toBeVisible();
    expect(screen.getByText("0199c0de…0011")).toBeVisible();
  });

  it.each([
    ["DECLINED", "Your card was declined"],
    ["VOIDED", "Your payment was canceled"],
    ["ERROR", "We couldn't process your payment"],
  ] as const)("lets the user try another card after %s", async (status, title) => {
    fakeTransaction(status);
    const user = renderApp(PAGE);

    expect(await screen.findByRole("heading", { name: title })).toBeVisible();
    await user.click(screen.getByRole("link", { name: "Try another card" }));

    expect(await screen.findByRole("dialog", { name: "Card details" })).toBeVisible();
    expect(window.location.search).toBe("?quantity=2&step=card");
  });

  it("keeps asking until the payment finishes", async () => {
    jest.useFakeTimers();
    const answer = fakeTransaction("PENDING", "PENDING", "APPROVED");
    renderApp(PAGE);
    expect(await screen.findByRole("heading", { name: "Confirming your payment" })).toBeVisible();

    await act(() => jest.advanceTimersByTimeAsync(4_500));
    expect(screen.getByRole("heading", { name: "Paid. It's all yours." })).toBeVisible();

    await act(() => jest.advanceTimersByTimeAsync(20_000));
    expect(answer).toHaveBeenCalledTimes(3);
  });

  it("says when it takes longer than usual, and lets the user check again", async () => {
    jest.useFakeTimers();
    const answer = fakeTransaction("PENDING");
    renderApp(PAGE);
    await screen.findByRole("heading", { name: "Confirming your payment" });

    await act(() => jest.advanceTimersByTimeAsync(31_000));

    expect(screen.getByRole("heading", { name: "This is taking longer than usual" })).toBeVisible();
    expect(screen.getByText(/Please don't pay again/)).toBeVisible();

    const calls = answer.mock.calls.length;
    act(() => screen.getByRole("button", { name: "Check again" }).click());
    await waitFor(() => expect(answer).toHaveBeenCalledTimes(calls + 1));
  });

  it("keeps asking when a request fails", async () => {
    jest.useFakeTimers();
    let requests = 0;
    fakeApi([shoes], {
      [`/api/v1${PAGE}`]: () => {
        requests += 1;
        if (requests === 2) return failWith(503);
        return Response.json({
          data: buildTransaction({ status: requests === 1 ? "PENDING" : "APPROVED" }),
        });
      },
    });
    renderApp(PAGE);
    await screen.findByRole("heading", { name: "Confirming your payment" });

    await act(() => jest.advanceTimersByTimeAsync(2_500));
    expect(screen.getByRole("heading", { name: "Confirming your payment" })).toBeVisible();

    await act(() => jest.advanceTimersByTimeAsync(2_500));
    expect(screen.getByRole("heading", { name: "Paid. It's all yours." })).toBeVisible();
  });

  it("lets the user try again when the order doesn't load", async () => {
    let isDown = true;
    fakeApi([shoes], {
      [`/api/v1${PAGE}`]: () =>
        isDown ? failWith(503) : Response.json({ data: buildTransaction() }),
    });
    const user = renderApp(PAGE);
    expect(await screen.findByRole("heading", { name: "We can't load your order" })).toBeVisible();

    isDown = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { name: "Paid. It's all yours." })).toBeVisible();
  });

  it.each([`${PAGE.slice(0, -1)}9`, "/transactions/1"])(
    "says that %s doesn't exist",
    async (path) => {
      fakeApi([shoes]);
      renderApp(path);

      expect(
        await screen.findByRole("heading", { name: "We can't find this order" }),
      ).toBeVisible();
    },
  );
});
