import { createFileRoute, notFound, stripSearchParams } from "@tanstack/react-router";
import { z } from "zod";
import { MAX_UNITS_PER_PURCHASE } from "#/features/checkout/domain/max-units-per-purchase";
import { ProductNotFound } from "#/features/products/ui/product-not-found";
import { ProductPage } from "#/features/products/ui/product-page";

const productIdSchema = z.uuid();

const searchSchema = z.object({
  quantity: z.number().int().min(1).max(MAX_UNITS_PER_PURCHASE).default(1).catch(1),
});

export const Route = createFileRoute("/products/$productId")({
  validateSearch: searchSchema,
  search: { middlewares: [stripSearchParams({ quantity: 1 })] },
  beforeLoad: ({ params }) => {
    if (!productIdSchema.safeParse(params.productId).success) throw notFound();
  },
  component: ProductRoute,
  notFoundComponent: ProductNotFound,
});

function ProductRoute() {
  const { productId } = Route.useParams();
  const { quantity } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <ProductPage
      productId={productId}
      quantity={quantity}
      onQuantityChange={(units) =>
        void navigate({ search: { quantity: units }, replace: true, resetScroll: false })
      }
    />
  );
}
