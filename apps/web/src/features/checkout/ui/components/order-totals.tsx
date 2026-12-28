import { formatCop } from "#/shared/lib/money";
import { type CheckoutItem, useGetCheckoutSummaryQuery } from "../../api/checkout.api";

export function OrderTotals({ productId, quantity }: CheckoutItem) {
  const { data, isError, isFetching, refetch } = useGetCheckoutSummaryQuery({
    productId,
    quantity,
  });

  if (isError) {
    return (
      <div role="alert" className="flex items-center justify-between gap-3 text-sm">
        <p className="text-error">We can't calculate the total right now.</p>
        <button
          type="button"
          onClick={refetch}
          className="h-11 shrink-0 cursor-pointer font-semibold underline"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <dl
      aria-busy={isFetching}
      className={`flex flex-col gap-2 tabular-nums ${isFetching ? "opacity-50" : ""}`}
    >
      <Amount label="Products" cents={data?.subtotalInCents} />
      <Amount label="Base fee" cents={data?.baseFeeInCents} />
      <Amount label="Delivery fee" cents={data?.deliveryFeeInCents} />
      <div className="flex items-baseline justify-between font-bold">
        <dt>Total</dt>
        <dd className="text-2xl">{data ? formatCop(data.totalInCents) : "…"}</dd>
      </div>
    </dl>
  );
}

interface AmountProps {
  label: string;
  cents: number | undefined;
}

function Amount({ label, cents }: AmountProps) {
  return (
    <div className="flex justify-between text-body">
      <dt>{label}</dt>
      <dd>{cents === undefined ? "…" : formatCop(cents)}</dd>
    </div>
  );
}
