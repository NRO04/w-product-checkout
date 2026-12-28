import { MAX_UNITS_PER_PURCHASE } from "#/features/checkout/domain/max-units-per-purchase";
import type { CheckoutStep } from "#/features/checkout/domain/checkout-step";
import { CheckoutModal } from "#/features/checkout/ui/checkout-modal";
import { useUnconfirmedPayment } from "#/features/checkout/ui/hooks/use-unconfirmed-payment";
import { OrderTotals } from "#/features/checkout/ui/components/order-totals";
import { SiteHeader } from "#/shared/ui/site-header";
import { Link } from "@tanstack/react-router";
import { useGetProductQuery } from "../../api/products.api";
import { CatalogError } from "../components/catalog-error";
import { MoreGear } from "../components/more-gear";
import { ProductDetail } from "../components/product-detail";
import { ProductNotFound } from "./product-not-found";
import { ProductSkeleton } from "../components/product-skeleton";

interface ProductPageProps {
  productId: string;
  quantity: number;
  /** Step of the checkout that is open. */
  step: CheckoutStep | undefined;
  onQuantityChange: (quantity: number) => void;
  onStepChange: (step: CheckoutStep | undefined) => void;
  onPaid: (transactionId: string) => Promise<void>;
}

export function ProductPage({
  productId,
  quantity,
  step,
  onQuantityChange,
  onStepChange,
  onPaid,
}: ProductPageProps) {
  // `data` would keep the previous product while the new one arrives.
  const isUnconfirmed = useUnconfirmedPayment({ productId, quantity }) !== undefined;
  const { currentData: product, error, isFetching, refetch } = useGetProductQuery(productId);

  if (error && "status" in error && error.status === 404) return <ProductNotFound />;

  const maxQuantity = Math.min(product?.stock ?? 0, MAX_UNITS_PER_PURCHASE);
  // The URL can ask for more units than the ones left.
  const units = Math.min(quantity, maxQuantity);

  return (
    <>
      <SiteHeader>
        <Link to="/" className="flex h-11 items-center font-semibold text-ink">
          All gear
        </Link>
      </SiteHeader>

      <main className="mx-auto max-w-7xl pb-18">
        {product ? (
          <>
            <CheckoutModal
              // There is nothing to buy without stock, even if the URL has a step.
              step={units > 0 || isUnconfirmed ? step : undefined}
              onStepChange={onStepChange}
              onPaid={onPaid}
              purchase={{
                productId: product.id,
                productName: product.name,
                imageUrl: product.imageUrls[0],
                unitPriceInCents: product.priceInCents,
                quantity: isUnconfirmed ? quantity : units,
              }}
            />
            <ProductDetail
              key={product.id}
              product={product}
              quantity={units}
              maxQuantity={maxQuantity}
              onQuantityChange={onQuantityChange}
              onPay={() => onStepChange("card")}
              totals={<OrderTotals productId={product.id} quantity={units} />}
            />
            <MoreGear productId={product.id} />
          </>
        ) : error ? (
          <CatalogError isRetrying={isFetching} onRetry={refetch} />
        ) : (
          <ProductSkeleton />
        )}
      </main>
    </>
  );
}
