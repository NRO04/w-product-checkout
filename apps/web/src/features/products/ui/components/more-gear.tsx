import { useListProductsQuery } from "../../api/products.api";
import { ProductCard } from "./product-card";

const MAX_PRODUCTS = 4;

interface MoreGearProps {
  /** Product of the page, so it isn't suggested again. */
  productId: string;
}

export function MoreGear({ productId }: MoreGearProps) {
  const { data } = useListProductsQuery();
  const products = data?.products
    .filter(({ id, stock }) => id !== productId && stock > 0)
    .slice(0, MAX_PRODUCTS);

  // It's an extra, so the page works the same without it.
  if (!products?.length) return null;

  return (
    <section aria-labelledby="more-gear-title" className="page-gutter pt-10 text-ink md:pt-14">
      <h2 id="more-gear-title" className="mb-4 text-title md:mb-6">
        More gear
      </h2>

      <ul className="grid grid-cols-2 gap-x-3 gap-y-5 md:gap-x-5 md:gap-y-9 lg:grid-cols-4">
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
}
