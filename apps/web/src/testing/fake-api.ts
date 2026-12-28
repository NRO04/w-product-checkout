import type { Product } from "#/features/products/api/product.schema";

type Handler = (query: URLSearchParams, request: Request) => Response | Promise<Response>;

export const API_URL = "http://api.test";

const BASE_FEE_IN_CENTS = 300_000;
const DELIVERY_FEE_IN_CENTS = 990_000;

/**
 * Replaces `fetch` with an API that only exists in the test.
 *
 * @param products - The ones that the API has.
 * @param overrides - Handlers by path, like `/api/v1/products`, for the cases that must be different.
 * @author Nicolas Rengifo
 */
export function fakeApi(products: Product[], overrides: Record<string, Handler> = {}) {
  const handlers: Record<string, Handler> = {
    "/api/v1/products": () =>
      Response.json({ data: products, meta: { pagination: { total: products.length } } }),
    "/api/v1/checkout/summary": (query) => summaryOf(products, query),
    ...Object.fromEntries(
      products.map((product) => [
        `/api/v1/products/${product.id}`,
        () => Response.json({ data: product }),
      ]),
    ),
    ...overrides,
  };

  jest
    .spyOn(globalThis, "fetch")
    .mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(input, init);
      const { origin, pathname, searchParams } = new URL(request.url);
      const handler = origin === API_URL ? handlers[pathname] : undefined;

      return handler ? handler(searchParams, request) : failWith(404);
    });
}

export function failWith(status: number): Response {
  return Response.json({ error: { code: "ERROR", message: "Error" } }, { status });
}

function summaryOf(products: Product[], query: URLSearchParams): Response {
  const quantity = Number(query.get("quantity"));
  const product = products.find(({ id }) => id === query.get("productId"));

  if (!product) return failWith(404);
  if (quantity > product.stock) return failWith(409);

  const subtotalInCents = product.priceInCents * quantity;

  return Response.json({
    data: {
      productId: product.id,
      quantity,
      unitPriceInCents: product.priceInCents,
      subtotalInCents,
      baseFeeInCents: BASE_FEE_IN_CENTS,
      deliveryFeeInCents: DELIVERY_FEE_IN_CENTS,
      totalInCents: subtotalInCents + BASE_FEE_IN_CENTS + DELIVERY_FEE_IN_CENTS,
      currency: product.currency,
    },
  });
}
