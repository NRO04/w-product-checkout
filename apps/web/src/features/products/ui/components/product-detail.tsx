import type { ReactNode } from "react";
import { formatCop } from "#/shared/lib/money";
import { primaryButton } from "#/shared/ui/primary-button";
import type { Product } from "../../api/product.schema";
import { ProductGallery } from "./product-gallery";
import { QuantitySelector } from "./quantity-selector";

interface ProductDetailProps {
  product: Product;
  quantity: number;
  maxQuantity: number;
  onQuantityChange: (quantity: number) => void;
  onPay: () => void;
  /** What the purchase costs. It isn't shown when the product is sold out. */
  totals: ReactNode;
}

export function ProductDetail({
  product,
  quantity,
  maxQuantity,
  onQuantityChange,
  onPay,
  totals,
}: ProductDetailProps) {
  const { name, description, priceInCents, imageUrls, stock } = product;
  const isSoldOut = stock === 0;

  return (
    <section
      aria-labelledby="product-title"
      className="text-ink md:grid md:grid-cols-[minmax(0,1fr)_20rem] md:items-start md:gap-8 md:px-8 md:pt-2 lg:grid-cols-[minmax(0,1fr)_21.25rem] lg:gap-14 xl:px-12"
    >
      <ProductGallery name={name} imageUrls={imageUrls} />

      <div className="flex flex-col gap-5 px-5 pt-6 md:px-0 md:pt-4">
        <div className="flex flex-col gap-2.5">
          <h1 id="product-title" className="text-title">
            {name}
          </h1>
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-2xl font-semibold">{formatCop(priceInCents)}</p>
            <p className={`font-semibold ${stock > 1 ? "text-success" : "text-error"}`}>
              {stock === 1 ? "Last one" : `${stock} in stock`}
            </p>
          </div>
          <p className="text-body">{description}</p>
        </div>

        {!isSoldOut && (
          <>
            <div className="flex items-center justify-between border-t border-line pt-5">
              <p className="font-semibold">Quantity</p>
              <QuantitySelector value={quantity} max={maxQuantity} onChange={onQuantityChange} />
            </div>
            <div className="border-y border-line py-5">{totals}</div>
          </>
        )}

        <button
          type="button"
          disabled={isSoldOut}
          onClick={onPay}
          className={`${primaryButton} w-full gap-2.5 disabled:cursor-default disabled:bg-line disabled:text-muted`}
        >
          {isSoldOut ? (
            "Sold out"
          ) : (
            <>
              <CardIcon />
              Pay with credit card
            </>
          )}
        </button>
      </div>
    </section>
  );
}

function CardIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 22 22"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
      className="size-5.5"
    >
      <rect x="2" y="4.5" width="18" height="13" rx="2.5" />
      <path d="M2 9h18" />
    </svg>
  );
}
