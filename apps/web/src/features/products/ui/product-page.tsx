import { Link } from "@tanstack/react-router";
import { MAX_UNITS_PER_PURCHASE } from "#/features/checkout/domain/max-units-per-purchase";
import { OrderTotals } from "#/features/checkout/ui/order-totals";
import { SiteHeader } from "#/shared/ui/site-header";
import { useGetProductQuery } from "../api/products.api";
import { CatalogError } from "./catalog-error";
import { MoreGear } from "./more-gear";
import { ProductDetail } from "./product-detail";
import { ProductNotFound } from "./product-not-found";
import { ProductSkeleton } from "./product-skeleton";

interface ProductPageProps {
  productId: string;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
}

export function ProductPage({ productId, quantity, onQuantityChange }: ProductPageProps) {
  // `data` would keep the previous product while the new one arrives.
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
            <ProductDetail
              key={product.id}
              product={product}
              quantity={units}
              maxQuantity={maxQuantity}
              onQuantityChange={onQuantityChange}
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
