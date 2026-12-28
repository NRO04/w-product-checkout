import { screen, waitFor, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { buildProduct } from "#/testing/build-product";
import { failWith, fakeApi } from "#/testing/fake-api";
import { buildPaymentGateway } from "#/testing/fake-payment-gateway";
import { err, ok } from "#/shared/lib/result";
import type { CheckoutState } from "../../application/checkout.slice";
import { renderApp } from "#/testing/render-app";

const shoes = buildProduct();
const SHOES_PAGE = `/products/${shoes.id}`;

const CARD = { token: "card-token", brand: "visa", lastFour: "4242", installments: 1 } as const;
const DELIVERY = {
  fullName: "Ana Ruiz",
  email: "ana@example.com",
  phoneNumber: "300 123 4567",
  addressLine1: "Calle 1 # 2-3",
  addressLine2: "",
  city: "Bogotá",
  region: "Cundinamarca",
};
const EMPTY_DELIVERY = Object.fromEntries(
  Object.keys(DELIVERY).map((field) => [field, ""]),
) as typeof DELIVERY;

/** What the tab had before a refresh. */
function saveProgress(state: CheckoutState) {
  sessionStorage.setItem("ritmo.checkout", JSON.stringify(state));
}

function findStep(name: string) {
  return screen.findByRole("dialog", { name });
}

async function openCheckout() {
  const user = renderApp(`${SHOES_PAGE}?quantity=2`);
  await user.click(await screen.findByRole("button", { name: "Pay with credit card" }));
  await findStep("Card details");

  return user;
}

async function fillCard(user: UserEvent) {
  await user.type(screen.getByLabelText("Card number"), "4242424242424242");
  await user.type(screen.getByLabelText("Name on card"), "Ana Ruiz");
  await user.type(screen.getByLabelText("Expiry"), "0899");
  await user.type(screen.getByLabelText("CVC"), "123");
}

describe("CheckoutModal", () => {
  beforeEach(() => {
    fakeApi([shoes]);
  });

  it("opens in the card, with what the user is buying", async () => {
    await openCheckout();

    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText("Step 1 of 2")).toBeVisible();
    expect(dialog.getByText("2 × $189.900")).toBeInTheDocument();
    expect(window.location.search).toBe("?quantity=2&step=card");
  });

  it("closes and keeps the quantity", async () => {
    const user = await openCheckout();

    await user.click(screen.getByRole("button", { name: "Close" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(window.location.search).toBe("?quantity=2");
  });

  it("forgets the card when it closes", async () => {
    const user = await openCheckout();
    await fillCard(user);

    await user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByLabelText("Card number")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "Pay with credit card" }));

    expect(await screen.findByLabelText("Card number")).toHaveValue("");
  });

  it("doesn't open without stock, even if the URL says so", async () => {
    fakeApi([buildProduct({ stock: 0 })]);
    renderApp(`${SHOES_PAGE}?step=card`);

    await screen.findByRole("button", { name: "Sold out" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("ignores a step that doesn't exist", async () => {
    renderApp(`${SHOES_PAGE}?step=gift`);

    await screen.findByRole("button", { name: "Pay with credit card" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  describe("card", () => {
    it("shows the brand while the user types", async () => {
      const user = await openCheckout();
      const number = screen.getByLabelText("Card number");

      await user.type(number, "42");
      expect(screen.getByRole("img", { name: "visa" })).toBeVisible();

      await user.clear(number);
      await user.type(number, "55");
      expect(screen.getByRole("img", { name: "mastercard" })).toBeVisible();
    });

    it("shows what is wrong only after the user tries to continue", async () => {
      const user = await openCheckout();
      const number = screen.getByLabelText("Card number");
      await user.type(number, "4242");
      expect(number).toBeValid();

      await user.click(screen.getByRole("button", { name: "Continue to delivery" }));

      expect(number).toHaveAccessibleDescription("Enter the 16 digits of your card.");
      expect(number).toHaveFocus();
      expect(screen.getByLabelText("Name on card")).toBeInvalid();
      expect(screen.getByLabelText("Expiry")).toBeInvalid();
      expect(screen.getByLabelText("CVC")).toBeInvalid();
      expect(window.location.search).toContain("step=card");
    });

    it("continues to the delivery when everything is right", async () => {
      const user = await openCheckout();
      await fillCard(user);

      await user.click(screen.getByRole("button", { name: "Continue to delivery" }));

      expect(await findStep("Delivery")).toBeVisible();
      expect(window.location.search).toBe("?quantity=2&step=delivery");
      const title = screen.getByRole("heading", { name: "Delivery" });
      expect(title).toHaveFocus();
      expect(title.closest(".animate-step-forward")).toBeInTheDocument();
    });

    it("sends the card only to the gateway", async () => {
      const tokenizeCard = jest.fn().mockResolvedValue(ok("card-token"));
      const user = renderApp(`${SHOES_PAGE}?step=card`, buildPaymentGateway({ tokenizeCard }));
      await findStep("Card details");
      await fillCard(user);
      await user.selectOptions(screen.getByLabelText("Installments"), "3 payments");

      await user.click(screen.getByRole("button", { name: "Continue to delivery" }));
      await findStep("Delivery");

      expect(tokenizeCard).toHaveBeenCalledWith({
        number: "4242 4242 4242 4242",
        holder: "Ana Ruiz",
        expiry: "08/99",
        cvc: "123",
      });
      const saved = sessionStorage.getItem("ritmo.checkout") ?? "";
      expect(JSON.parse(saved)).toMatchObject({ card: { ...CARD, installments: 3 } });
      expect(saved).not.toMatch(/4242 ?4242/);
      expect(saved).not.toContain("123");
    });

    it.each([
      ["REJECTED", "The payment gateway rejected this card. Check the details or use another one."],
      ["UNAVAILABLE", "We can't check the card right now. Try again in a moment."],
    ] as const)("stays in the card when the gateway says %s", async (error, message) => {
      const tokenizeCard = jest
        .fn()
        .mockResolvedValueOnce(err(error))
        .mockResolvedValue(ok("card-token"));
      const user = renderApp(`${SHOES_PAGE}?step=card`, buildPaymentGateway({ tokenizeCard }));
      await findStep("Card details");
      await fillCard(user);
      const next = screen.getByRole("button", { name: "Continue to delivery" });

      await user.click(next);
      expect(await screen.findByRole("alert")).toHaveTextContent(message);
      expect(screen.getByLabelText("Card number")).toHaveValue("4242 4242 4242 4242");

      await user.click(next);
      expect(await findStep("Delivery")).toBeVisible();
    });

    it("stays closed if the user closes it while the gateway answers", async () => {
      let answer = () => {};
      const tokenizeCard = () =>
        new Promise<ReturnType<typeof ok<string>>>((resolve) => {
          answer = () => resolve(ok("card-token"));
        });
      const user = renderApp(`${SHOES_PAGE}?step=card`, buildPaymentGateway({ tokenizeCard }));
      await findStep("Card details");
      await fillCard(user);
      await user.click(screen.getByRole("button", { name: "Continue to delivery" }));

      await user.click(screen.getByRole("button", { name: "Close" }));
      await waitFor(() => expect(screen.queryByLabelText("Card number")).not.toBeInTheDocument());
      answer();
      await waitFor(() => expect(sessionStorage.getItem("ritmo.checkout")).toContain("card-token"));

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(window.location.search).toBe("");
    });

    it("can't be sent twice", async () => {
      const tokenizeCard = jest.fn(() => new Promise<never>(() => {}));
      const user = renderApp(`${SHOES_PAGE}?step=card`, buildPaymentGateway({ tokenizeCard }));
      await findStep("Card details");
      await fillCard(user);

      await user.click(screen.getByRole("button", { name: "Continue to delivery" }));

      expect(screen.getByRole("button", { name: "Checking the card…" })).toBeDisabled();
    });
  });

  describe("delivery", () => {
    beforeEach(() => {
      saveProgress({ card: CARD, delivery: EMPTY_DELIVERY });
    });

    it("needs a card first", async () => {
      sessionStorage.clear();
      renderApp(`${SHOES_PAGE}?step=delivery`);

      expect(await findStep("Card details")).toBeVisible();
    });

    it("keeps what the user wrote after a refresh", async () => {
      saveProgress({ card: CARD, delivery: { ...EMPTY_DELIVERY, fullName: "Ana Ruiz" } });
      renderApp(`${SHOES_PAGE}?step=delivery`);

      expect(await screen.findByLabelText("Full name")).toHaveValue("Ana Ruiz");
    });

    it("goes back to the card", async () => {
      const user = renderApp(`${SHOES_PAGE}?step=delivery`);

      await user.click(await screen.findByRole("button", { name: "Back to card" }));

      expect(await findStep("Card details")).toBeVisible();
      expect(
        screen.getByRole("heading", { name: "Card details" }).closest(".animate-step-back"),
      ).toBeInTheDocument();
    });

    it("takes the user to the first thing that is wrong", async () => {
      const user = renderApp(`${SHOES_PAGE}?step=delivery`);
      await user.type(await screen.findByLabelText("Full name"), "Ana Ruiz");
      await user.type(screen.getByLabelText("Email"), "ana@example");
      await user.type(screen.getByLabelText("Phone"), "3001234567");

      await user.click(screen.getByRole("button", { name: "Review order" }));

      expect(screen.getByLabelText("Email")).toHaveFocus();
      expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
        "Enter an email like ana@example.com.",
      );
      expect(screen.getByLabelText("Phone")).toHaveValue("300 123 4567");
      expect(screen.getByLabelText("Phone")).toBeValid();
      expect(screen.getByLabelText("Address")).toBeInvalid();
      expect(screen.getByLabelText("Apartment (optional)")).toBeValid();
      expect(screen.getByLabelText("City")).toBeInvalid();
      expect(screen.getByLabelText("Department")).toBeInvalid();
    });

    it("continues to the summary with a complete address", async () => {
      const user = renderApp(`${SHOES_PAGE}?step=delivery`);
      await user.type(await screen.findByLabelText("Full name"), DELIVERY.fullName);
      await user.type(screen.getByLabelText("Email"), DELIVERY.email);
      await user.type(screen.getByLabelText("Phone"), DELIVERY.phoneNumber);
      await user.type(screen.getByLabelText("Address"), DELIVERY.addressLine1);
      await user.type(screen.getByLabelText("Apartment (optional)"), "Apto 101");
      await user.type(screen.getByLabelText("City"), DELIVERY.city);
      await user.type(screen.getByLabelText("Department"), DELIVERY.region);

      await user.click(screen.getByRole("button", { name: "Review order" }));

      expect(await findStep("Review and pay")).toBeVisible();
      expect(window.location.search).toBe("?step=summary");
    });

    it("asks who receives it only when it's someone else", async () => {
      const user = renderApp(`${SHOES_PAGE}?step=delivery`);
      const checkbox = await screen.findByLabelText("Someone else will receive it");
      expect(screen.queryByLabelText("Who will receive it?")).not.toBeInTheDocument();

      await user.click(checkbox);
      await user.click(screen.getByRole("button", { name: "Review order" }));
      const recipient = screen.getByLabelText("Who will receive it?");
      expect(recipient).toBeInvalid();

      await user.type(recipient, "Luis Ruiz");
      expect(recipient).toBeValid();

      await user.click(checkbox);
      expect(screen.queryByLabelText("Who will receive it?")).not.toBeInTheDocument();
    });
  });

  describe("summary", () => {
    beforeEach(() => {
      saveProgress({ card: CARD, delivery: DELIVERY });
    });

    it("comes back after a refresh, with everything that the user chose", async () => {
      renderApp(`${SHOES_PAGE}?quantity=2&step=summary`);

      const summary = within(await findStep("Review and pay"));
      expect(summary.getByText("Road Running Shoes")).toBeVisible();
      expect(summary.getByText("2 × $189.900")).toBeVisible();
      expect(summary.getByText("Visa ending 4242")).toBeVisible();
      expect(summary.getByText("1 payment")).toBeVisible();
      expect(summary.getByText("Ana Ruiz")).toBeVisible();
      expect(summary.getByText("Calle 1 # 2-3, Bogotá")).toBeVisible();
      expect(await summary.findByRole("button", { name: "Pay $392.700" })).toBeVisible();
    });

    it("shows who receives it and the installments", async () => {
      saveProgress({
        card: { ...CARD, brand: "mastercard", installments: 12 },
        delivery: { ...DELIVERY, recipientName: "Luis Ruiz" },
      });
      renderApp(`${SHOES_PAGE}?step=summary`);

      const summary = within(await findStep("Review and pay"));
      expect(summary.getByText("Mastercard ending 4242")).toBeVisible();
      expect(summary.getByText("12 payments")).toBeVisible();
      expect(summary.getByText("Luis Ruiz")).toBeVisible();
    });

    it("needs a complete delivery first", async () => {
      saveProgress({ card: CARD, delivery: { ...DELIVERY, city: "" } });
      renderApp(`${SHOES_PAGE}?step=summary`);

      expect(await findStep("Delivery")).toBeVisible();
    });

    it("starts again when the saved data isn't valid", async () => {
      sessionStorage.setItem("ritmo.checkout", "{");
      renderApp(`${SHOES_PAGE}?step=summary`);

      expect(await findStep("Card details")).toBeVisible();
    });

    it("goes back to the delivery", async () => {
      const user = renderApp(`${SHOES_PAGE}?step=summary`);

      await user.click(await screen.findByRole("button", { name: "Back to delivery" }));

      expect(await findStep("Delivery")).toBeVisible();
    });

    it("asks to accept both documents before paying", async () => {
      const user = renderApp(`${SHOES_PAGE}?step=summary`);
      const terms = await screen.findByLabelText(/terms and privacy policy/);
      expect(screen.getByRole("link", { name: "terms and privacy policy" })).toHaveAttribute(
        "href",
        "https://gateway.test/terms.pdf",
      );
      expect(screen.getByRole("link", { name: "use of my personal data" })).toHaveAttribute(
        "href",
        "https://gateway.test/personal-data.pdf",
      );
      expect(terms).not.toBeChecked();

      await user.click(terms);
      await user.click(await screen.findByRole("button", { name: "Pay $202.800" }));
      expect(screen.getByRole("alert")).toHaveTextContent("Accept both to continue.");

      await user.click(screen.getByLabelText(/use of my personal data/));
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("doesn't let the user pay without the documents, but lets them try again", async () => {
      const working = buildPaymentGateway();
      const getAcceptance = jest
        .fn()
        .mockResolvedValueOnce(err("UNAVAILABLE"))
        .mockImplementation(() => working.getAcceptance());
      const user = renderApp(`${SHOES_PAGE}?step=summary`, { ...working, getAcceptance });

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "We can't load the terms of the payment gateway.",
      );
      expect(screen.getByRole("button", { name: /^Pay \$/ })).toBeDisabled();

      await user.click(screen.getByRole("button", { name: "Try again" }));

      expect(await screen.findByLabelText(/terms and privacy policy/)).toBeVisible();
      expect(screen.getByRole("button", { name: /^Pay \$/ })).toBeEnabled();
    });

    it("doesn't let the user pay without a total", async () => {
      fakeApi([shoes], { "/v1/checkout/summary": () => failWith(503) });
      renderApp(`${SHOES_PAGE}?step=summary`);

      await screen.findByLabelText(/terms and privacy policy/);

      expect(screen.getByRole("button", { name: "Pay" })).toBeDisabled();
    });
  });
});
