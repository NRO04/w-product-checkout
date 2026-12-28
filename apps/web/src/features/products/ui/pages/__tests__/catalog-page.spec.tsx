import { screen, within } from "@testing-library/react";
import { buildProduct } from "#/testing/build-product";
import { failWith, fakeApi } from "#/testing/fake-api";
import { renderApp } from "#/testing/render-app";

const shoes = buildProduct();
const jacket = buildProduct({
  id: "0199c0de-0000-7000-8000-000000000002",
  sku: "JACKET-WIND",
  name: "Hooded Windbreaker",
  imageUrls: ["/jacket-1.webp"],
  priceInCents: 9_990_000,
  stock: 1,
});
const cap = buildProduct({
  id: "0199c0de-0000-7000-8000-000000000003",
  sku: "CAP-RUN",
  name: "Perforated Running Cap",
  stock: 0,
});

function getCatalog() {
  return within(screen.getByRole("region", { name: "All gear" }));
}

function getHero() {
  return within(screen.getByRole("region", { name: "Run to your own ritmo" }));
}

describe("CatalogPage", () => {
  it("shows the products with their price and stock", async () => {
    fakeApi([shoes, jacket, cap]);
    renderApp("/");

    expect(await screen.findByText("3 products")).toBeVisible();

    const [first, second, third] = getCatalog().getAllByRole("listitem");
    expect(first).toHaveTextContent("Road Running Shoes$189.90012 left");
    expect(second).toHaveTextContent("Hooded Windbreaker$99.900Last one");
    expect(third).toHaveTextContent("Perforated Running Cap$189.900Sold out");
  });

  it("features the road shoes, wherever they are in the list", async () => {
    fakeApi([jacket, shoes]);
    renderApp("/");

    await screen.findByText("2 products");

    expect(getHero().getByRole("img", { name: "Road Running Shoes" })).toBeVisible();
    expect(getHero().getByRole("link")).toHaveAttribute("href", `/products/${shoes.id}`);
  });

  it("features the first product when there are no road shoes", async () => {
    fakeApi([jacket, cap]);
    renderApp("/");

    await screen.findByText("2 products");

    // It only has one photo, so the hero can't use the second one.
    expect(getHero().getByRole("img", { name: "Hooded Windbreaker" })).toHaveAttribute(
      "src",
      "/jacket-1.webp",
    );
  });

  it("works without products", async () => {
    fakeApi([]);
    renderApp("/");

    expect(await screen.findByText("0 products")).toBeVisible();
    expect(screen.queryByText("Run to your own ritmo")).not.toBeInTheDocument();
  });

  it("shows that the products are loading", async () => {
    fakeApi([], { "/api/v1/products": () => new Promise(() => {}) });
    renderApp("/");

    expect(await screen.findByRole("status", { name: "Loading products" })).toBeVisible();
  });

  it("lets the user try again when the API fails", async () => {
    const listProducts = jest
      .fn()
      .mockReturnValueOnce(failWith(503))
      .mockImplementation(() =>
        Response.json({ data: [shoes, jacket], meta: { pagination: { total: 2 } } }),
      );
    fakeApi([], { "/api/v1/products": listProducts });
    const user = renderApp("/");

    expect(await screen.findByRole("alert")).toHaveTextContent("We can't load the store right now");
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("2 products")).toBeVisible();
  });

  it("shows the error when the API sends something unexpected", async () => {
    fakeApi([], {
      "/api/v1/products": () =>
        Response.json({
          data: [{ ...shoes, priceInCents: "free" }],
          meta: { pagination: { total: 1 } },
        }),
    });
    renderApp("/");

    expect(await screen.findByRole("alert")).toHaveTextContent("We can't load the store right now");
  });

  it("opens a product", async () => {
    fakeApi([shoes, jacket]);
    const user = renderApp("/");

    await screen.findByText("2 products");
    await user.click(getCatalog().getByRole("link", { name: /Hooded Windbreaker/ }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Hooded Windbreaker" }),
    ).toBeVisible();
    expect(window.location.pathname).toBe(`/products/${jacket.id}`);
  });
});
