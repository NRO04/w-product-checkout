import { screen, waitFor, within } from "@testing-library/react";
import { buildProduct } from "#/testing/build-product";
import { failWith, fakeApi } from "#/testing/fake-api";
import { renderApp } from "#/testing/render-app";

const shoes = buildProduct();
const jacket = buildProduct({
  id: "0199c0de-0000-7000-8000-000000000002",
  name: "Hooded Windbreaker",
  stock: 1,
});
const cap = buildProduct({
  id: "0199c0de-0000-7000-8000-000000000003",
  name: "Perforated Running Cap",
  stock: 0,
});

const SHOES_PAGE = `/products/${shoes.id}`;

function findTitle(name: string) {
  return screen.findByRole("heading", { level: 1, name });
}

function getDetail(name: string) {
  return within(screen.getByRole("region", { name }));
}

/** Text of a row of the totals, like `Total`. */
function getAmount(label: string) {
  return screen.getByText(label, { selector: "dt" }).nextElementSibling;
}

describe("ProductPage", () => {
  it("shows the product and what it costs", async () => {
    fakeApi([shoes]);
    renderApp(SHOES_PAGE);

    expect(await findTitle("Road Running Shoes")).toBeVisible();
    expect(screen.getByText("Lightweight road shoes.")).toBeVisible();
    expect(screen.getByText("12 in stock")).toBeVisible();
    expect(screen.getByRole("button", { name: "Pay with credit card" })).toBeEnabled();

    await waitFor(() => expect(getAmount("Total")).toHaveTextContent("$202.800"));
    expect(getAmount("Products")).toHaveTextContent("$189.900");
    expect(getAmount("Base fee")).toHaveTextContent("$3.000");
    expect(getAmount("Delivery fee")).toHaveTextContent("$9.900");
  });

  it("shows that the product is loading", async () => {
    fakeApi([], { [`/api/v1${SHOES_PAGE}`]: () => new Promise(() => {}) });
    renderApp(SHOES_PAGE);

    expect(await screen.findByRole("status", { name: "Loading product" })).toBeVisible();
  });

  describe("photos", () => {
    it("shows the one that the user chooses", async () => {
      fakeApi([shoes]);
      const user = renderApp(SHOES_PAGE);

      await findTitle("Road Running Shoes");
      expect(screen.getByRole("img", { name: "Road Running Shoes" })).toHaveAttribute(
        "src",
        "/shoe-1.webp",
      );

      const thirdPhoto = screen.getByRole("button", { name: "Show photo 3" });
      await user.click(thirdPhoto);

      expect(screen.getByRole("img", { name: "Road Running Shoes" })).toHaveAttribute(
        "src",
        "/shoe-3.webp",
      );
      expect(thirdPhoto).toHaveAttribute("aria-pressed", "true");
    });

    it("doesn't let the user choose when there's only one", async () => {
      fakeApi([buildProduct({ imageUrls: ["/shoe-1.webp"] })]);
      renderApp(SHOES_PAGE);

      await findTitle("Road Running Shoes");

      expect(screen.queryByRole("button", { name: /Show photo/ })).not.toBeInTheDocument();
    });
  });

  describe("quantity", () => {
    it("updates the total and the URL", async () => {
      fakeApi([shoes]);
      const user = renderApp(SHOES_PAGE);

      await user.click(await screen.findByRole("button", { name: "Add one" }));

      await waitFor(() => expect(getAmount("Total")).toHaveTextContent("$392.700"));
      expect(window.location.search).toBe("?quantity=2");

      await user.click(screen.getByRole("button", { name: "Remove one" }));

      await waitFor(() => expect(getAmount("Total")).toHaveTextContent("$202.800"));
      expect(window.location.search).toBe("");
    });

    it("comes back after a refresh", async () => {
      fakeApi([shoes]);
      renderApp(`${SHOES_PAGE}?quantity=3`);

      await findTitle("Road Running Shoes");

      expect(within(screen.getByRole("group", { name: "Quantity" })).getByText("3")).toBeVisible();
      await waitFor(() => expect(getAmount("Products")).toHaveTextContent("$569.700"));
    });

    it("can't be less than 1", async () => {
      fakeApi([shoes]);
      renderApp(SHOES_PAGE);

      expect(await screen.findByRole("button", { name: "Remove one" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Add one" })).toBeEnabled();
    });

    it("can't be more than 10, even with more units in stock", async () => {
      fakeApi([shoes]);
      renderApp(`${SHOES_PAGE}?quantity=10`);

      expect(await screen.findByRole("button", { name: "Add one" })).toBeDisabled();
    });

    it("can't be more than the stock", async () => {
      fakeApi([buildProduct({ stock: 2 })]);
      renderApp(`${SHOES_PAGE}?quantity=5`);

      expect(await screen.findByRole("button", { name: "Add one" })).toBeDisabled();
      expect(within(screen.getByRole("group", { name: "Quantity" })).getByText("2")).toBeVisible();
      await waitFor(() => expect(getAmount("Total")).toHaveTextContent("$392.700"));
    });

    it.each(["0", "11", "1.5", "abc"])("starts in 1 when the URL says %s", async (quantity) => {
      fakeApi([shoes]);
      renderApp(`${SHOES_PAGE}?quantity=${quantity}`);

      await findTitle("Road Running Shoes");

      expect(within(screen.getByRole("group", { name: "Quantity" })).getByText("1")).toBeVisible();
    });
  });

  it("warns when it's the last one", async () => {
    fakeApi([jacket]);
    renderApp(`/products/${jacket.id}`);

    await findTitle("Hooded Windbreaker");

    expect(getDetail("Hooded Windbreaker").getByText("Last one")).toBeVisible();
    expect(screen.getByRole("button", { name: "Add one" })).toBeDisabled();
  });

  it("doesn't sell a product without stock", async () => {
    fakeApi([cap]);
    renderApp(`/products/${cap.id}`);

    await findTitle("Perforated Running Cap");

    expect(screen.getByRole("button", { name: "Sold out" })).toBeDisabled();
    expect(screen.queryByRole("group", { name: "Quantity" })).not.toBeInTheDocument();
    expect(screen.queryByText("Total")).not.toBeInTheDocument();
  });

  describe("when something fails", () => {
    it("says that the product doesn't exist", async () => {
      fakeApi([]);
      renderApp(SHOES_PAGE);

      expect(await findTitle("We can't find this product")).toBeVisible();
    });

    it("doesn't ask the API for an id that isn't valid", async () => {
      fakeApi([]);
      renderApp("/products/shoes");

      expect(await findTitle("We can't find this product")).toBeVisible();
      expect(fetch).not.toHaveBeenCalled();
    });

    it("lets the user load the product again", async () => {
      const getProduct = jest
        .fn()
        .mockReturnValueOnce(failWith(503))
        .mockImplementation(() => Response.json({ data: shoes }));
      fakeApi([shoes], { [`/api/v1${SHOES_PAGE}`]: getProduct });
      const user = renderApp(SHOES_PAGE);

      await user.click(await screen.findByRole("button", { name: "Try again" }));

      expect(await findTitle("Road Running Shoes")).toBeVisible();
    });

    it("keeps the product when only the total fails", async () => {
      let isDown = true;
      const summary = {
        productId: shoes.id,
        quantity: 1,
        unitPriceInCents: 18_990_000,
        subtotalInCents: 18_990_000,
        baseFeeInCents: 300_000,
        deliveryFeeInCents: 990_000,
        totalInCents: 20_280_000,
        currency: "COP",
      };
      fakeApi([shoes], {
        "/api/v1/checkout/summary": () =>
          isDown ? failWith(503) : Response.json({ data: summary }),
      });
      const user = renderApp(SHOES_PAGE);

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "We can't calculate the total right now.",
      );
      expect(await findTitle("Road Running Shoes")).toBeVisible();

      isDown = false;
      await user.click(screen.getByRole("button", { name: "Try again" }));

      await waitFor(() => expect(getAmount("Total")).toHaveTextContent("$202.800"));
    });
  });

  describe("more gear", () => {
    it("suggests up to 4 other products that are in stock", async () => {
      const others = [4, 5, 6, 7].map((number) =>
        buildProduct({
          id: `0199c0de-0000-7000-8000-00000000000${number}`,
          name: `Product ${number}`,
        }),
      );
      fakeApi([shoes, cap, jacket, ...others]);
      renderApp(SHOES_PAGE);

      const moreGear = within(await screen.findByRole("region", { name: "More gear" }));

      expect(
        moreGear.getAllByRole("heading", { level: 3 }).map(({ textContent }) => textContent),
      ).toEqual(["Hooded Windbreaker", "Product 4", "Product 5", "Product 6"]);
    });

    it("starts from zero in each product, even in one that was open before", async () => {
      fakeApi([shoes, buildProduct({ ...jacket, stock: 5 })]);
      const user = renderApp(`${SHOES_PAGE}?quantity=3`);

      await user.click(await screen.findByRole("link", { name: /Hooded Windbreaker/ }));
      await findTitle("Hooded Windbreaker");
      expect(within(screen.getByRole("group", { name: "Quantity" })).getByText("1")).toBeVisible();

      await user.click(screen.getByRole("button", { name: "Show photo 2" }));
      await user.click(await screen.findByRole("link", { name: /Road Running Shoes/ }));
      await findTitle("Road Running Shoes");
      expect(screen.getByRole("button", { name: "Show photo 1" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });

    it("hides when the other products can't load", async () => {
      fakeApi([shoes], { "/api/v1/products": () => failWith(503) });
      renderApp(SHOES_PAGE);

      // The total arrives after the list, so by then the section would be there.
      await screen.findByText("$202.800");

      expect(screen.queryByText("More gear")).not.toBeInTheDocument();
    });
  });
});
