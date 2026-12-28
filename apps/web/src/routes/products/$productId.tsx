import { createFileRoute, notFound, stripSearchParams } from "@tanstack/react-router";
import { z } from "zod";
import { CHECKOUT_STEPS } from "#/features/checkout/domain/checkout-step";
import { MAX_UNITS_PER_PURCHASE } from "#/features/checkout/domain/max-units-per-purchase";
import { ProductNotFound } from "#/features/products/ui/pages/product-not-found";
import { ProductPage } from "#/features/products/ui/pages/product-page";

const productIdSchema = z.uuid();

const searchSchema = z.object({
  quantity: z.number().int().min(1).max(MAX_UNITS_PER_PURCHASE).default(1).catch(1),
  step: z.enum(CHECKOUT_STEPS).optional().catch(undefined),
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
  const { quantity, step } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <ProductPage
      productId={productId}
      quantity={quantity}
      step={step}
      onQuantityChange={(units) =>
        void navigate({ search: { quantity: units }, replace: true, resetScroll: false })
      }
      onStepChange={(nextStep) =>
        void navigate({
          search: (current) => ({ ...current, step: nextStep }),
          // Each step is an entry of the history, so the back button of the browser works.
          replace: nextStep === undefined,
          resetScroll: false,
        })
      }
      onPaid={(transactionId) =>
        // It takes the place of the summary, so going back doesn't open an order that was paid.
        navigate({ to: "/transactions/$transactionId", params: { transactionId }, replace: true })
      }
    />
  );
}
