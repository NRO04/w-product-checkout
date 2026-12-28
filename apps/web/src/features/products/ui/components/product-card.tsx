import { Link } from "@tanstack/react-router";
import { formatCop } from "#/shared/lib/money";
import type { Product } from "../../api/product.schema";
import { getStockLabel } from "./stock-label";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { id, name, imageUrls, priceInCents, stock } = product;

  return (
    <Link
      to="/products/$productId"
      params={{ productId: id }}
      className="flex flex-col gap-2.5 md:gap-3.5"
    >
      <div className="aspect-square overflow-hidden rounded-xl bg-surface">
        <img
          src={imageUrls[0]}
          alt=""
          width={800}
          height={800}
          loading="lazy"
          className={`size-full object-cover ${stock === 0 ? "opacity-45" : ""}`}
        />
      </div>

      <div className="flex flex-col gap-0.5 text-sm md:gap-1 md:text-base">
        {/* Two lines on mobile, so the prices of a row stay aligned. */}
        <h3 className="min-h-10 font-semibold md:min-h-0">{name}</h3>
        <div className="flex items-baseline justify-between gap-1.5">
          <p>{formatCop(priceInCents)}</p>
          <p className={`text-sm ${stock === 1 ? "text-error" : "text-muted"}`}>
            {getStockLabel(stock)}
          </p>
        </div>
      </div>
    </Link>
  );
}
