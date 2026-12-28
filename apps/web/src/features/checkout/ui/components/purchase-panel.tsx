import { formatCop } from "#/shared/lib/money";
import type { Purchase } from "../../domain/purchase";
import { OrderTotals } from "./order-totals";

/** It only fits on desktop. */
export function PurchasePanel({ purchase }: { purchase: Purchase }) {
  const { productId, productName, imageUrl, unitPriceInCents, quantity } = purchase;

  return (
    <aside className="hidden flex-col gap-5 bg-surface p-7 md:flex">
      <img src={imageUrl} alt="" width={800} height={800} className="h-48 w-full object-cover" />
      <div>
        <p className="font-semibold">{productName}</p>
        <p className="text-body">
          {quantity} × {formatCop(unitPriceInCents)}
        </p>
      </div>
      <div className="mt-auto border-t border-line pt-5">
        <OrderTotals productId={productId} quantity={quantity} />
      </div>
    </aside>
  );
}
