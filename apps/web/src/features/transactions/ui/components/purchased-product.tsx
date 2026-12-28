import { useGetProductQuery } from "#/features/products/api/products.api";

interface PurchasedProductProps {
  productId: string;
  quantity: number;
  /** What happens with its units. */
  note: string;
}

export function PurchasedProduct({ productId, quantity, note }: PurchasedProductProps) {
  const { data: product } = useGetProductQuery(productId);

  return (
    <div className="flex items-center gap-4">
      <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-surface md:size-18">
        {product && (
          <img
            src={product.imageUrls[0]}
            alt=""
            width={800}
            height={800}
            className="size-full object-cover"
          />
        )}
      </div>
      <div className="min-w-0">
        <p className="font-semibold">
          {quantity} × {product?.name ?? "…"}
        </p>
        <p className="text-muted">{note}</p>
      </div>
    </div>
  );
}
