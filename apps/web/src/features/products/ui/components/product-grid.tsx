import type { Product } from "../../api/product.schema";
import { ProductCard } from "./product-card";

interface ProductGridProps {
  products: Product[];
  total: number;
}

export function ProductGrid({ products, total }: ProductGridProps) {
  return (
    <section aria-labelledby="catalog-title" className="page-gutter pt-8 pb-18 text-ink md:pt-14">
      <div className="mb-4 flex items-baseline justify-between md:mb-6">
        <h2 id="catalog-title" className="text-title">
          All gear
        </h2>
        <p className="text-sm text-muted md:text-base">{total} products</p>
      </div>

      <ul className="product-grid">
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
}
