import { SiteHeader } from "#/shared/ui/site-header";
import { useListProductsQuery } from "../../api/products.api";
import { CatalogError } from "../components/catalog-error";
import { CatalogSkeleton } from "../components/catalog-skeleton";
import { ProductGrid } from "../components/product-grid";
import { ProductHero } from "../components/product-hero";

const FEATURED_SKU = "SHOE-ROAD";

export function CatalogPage() {
  return (
    <>
      <SiteHeader>
        <p className="text-sm text-muted">Prices in COP</p>
      </SiteHeader>

      <main>
        <Catalog />
      </main>
    </>
  );
}

function Catalog() {
  const { data, isLoading, isFetching, refetch } = useListProductsQuery();

  if (isLoading) return <CatalogSkeleton />;
  if (!data) return <CatalogError isRetrying={isFetching} onRetry={refetch} />;

  const { products, total } = data;
  const featured = products.find(({ sku }) => sku === FEATURED_SKU) ?? products[0];

  return (
    <>
      {featured && <ProductHero product={featured} />}
      <ProductGrid products={products} total={total} />
    </>
  );
}
