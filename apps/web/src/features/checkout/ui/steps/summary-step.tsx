import { type Ref, type SubmitEvent, useState } from "react";
import { formatCop } from "#/shared/lib/money";
import { primaryButton } from "#/shared/ui/primary-button";
import { useGetAcceptanceQuery, useGetCheckoutSummaryQuery } from "../../api/checkout.api";
import type { SavedCard } from "../../domain/card";
import type { DeliveryForm } from "../../domain/delivery";
import type { PlaceOrderError } from "../../domain/order";
import type { Purchase } from "../../domain/purchase";
import { AcceptanceFields } from "../components/acceptance-fields";
import { OrderReview } from "../components/order-review";
import { OrderTotals } from "../components/order-totals";
import { getStepAnimation, stepHeight } from "../components/step-styles";
import { usePay } from "../hooks/use-pay";
import { useUnconfirmedPayment } from "../hooks/use-unconfirmed-payment";
import type { StepDirection } from "../hooks/use-checkout-steps";

const PAY_ERRORS: Record<PlaceOrderError, string> = {
  OUT_OF_STOCK:
    "Someone bought these units first, so you haven't been charged. We updated your order with what is left.",
  INVALID:
    "We can't accept this order, so you haven't been charged. Go back and check your details.",
  ORDER_CHANGED:
    "We already received a different order from you and couldn't show its result. Check with your bank before paying again.",
  UNCONFIRMED: "We couldn't confirm your payment. Try again: you won't be charged twice.",
};

interface SummaryStepProps {
  purchase: Purchase;
  card: SavedCard;
  delivery: DeliveryForm;
  titleRef: Ref<HTMLHeadingElement>;
  direction: StepDirection;
  onBack: () => void;
  onPaid: (transactionId: string) => Promise<void>;
}

export function SummaryStep({
  purchase,
  card,
  delivery,
  titleRef,
  direction,
  onBack,
  onPaid,
}: SummaryStepProps) {
  const { productId, quantity } = purchase;
  const { data: summary } = useGetCheckoutSummaryQuery({ productId, quantity });
  const { data: acceptance } = useGetAcceptanceQuery();
  const [accepted, setAccepted] = useState({ terms: false, personalData: false });
  const [submitted, setSubmitted] = useState(false);
  const unconfirmedPayment = useUnconfirmedPayment({ productId, quantity });
  const { pay, isPaying, error: payError } = usePay(onPaid);
  const error = payError ?? (unconfirmedPayment && !isPaying ? "UNCONFIRMED" : undefined);
  const totalInCents = summary?.totalInCents ?? unconfirmedPayment?.totalInCents;
  const isMissing = !accepted.terms || !accepted.personalData;

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);

    if (!acceptance || isMissing || totalInCents === undefined) return;
    void pay({ productId, quantity, totalInCents, acceptance });
  };

  return (
    <form
      noValidate
      onSubmit={submit}
      className={`flex flex-col bg-ink text-white ${stepHeight} ${getStepAnimation(direction)}`}
    >
      <div className="flex flex-col gap-4 p-5 md:gap-6 md:p-8">
        <header className="flex items-center gap-1 pr-11">
          <button
            type="button"
            aria-label="Back to delivery"
            onClick={onBack}
            className="-ml-3 flex size-11 shrink-0 cursor-pointer items-center justify-center"
          >
            <BackIcon />
          </button>
          <h2 ref={titleRef} className="text-title outline-none">
            Review and pay
          </h2>
        </header>

        <OrderReview purchase={purchase} card={card} delivery={delivery} />
      </div>

      <div className="grid flex-1 grid-rows-[auto_auto_1fr] gap-5 rounded-t-2xl bg-white p-5 text-ink md:grid-cols-2 md:grid-rows-[auto_1fr] md:gap-x-14 md:p-8">
        <div className="md:col-start-2">
          {/* The order may have taken the last units, and then there is nothing to calculate. */}
          {(summary || !unconfirmedPayment) && (
            <OrderTotals productId={productId} quantity={quantity} />
          )}
        </div>

        <div className="flex flex-col gap-1 text-sm md:col-start-1 md:row-span-2 md:row-start-1 md:text-base">
          <h3 className="hidden text-xl font-bold md:block">Before you pay</h3>
          <AcceptanceFields
            value={accepted}
            error={submitted && isMissing ? "Accept both to continue." : undefined}
            onChange={setAccepted}
          />
        </div>

        <div className="flex flex-col justify-end gap-3 md:col-start-2 md:justify-start">
          {error && (
            <p role="alert" className="text-sm text-error">
              {PAY_ERRORS[error]}
            </p>
          )}
          <button
            type="submit"
            disabled={totalInCents === undefined || !acceptance || isPaying}
            className={`${primaryButton} w-full disabled:cursor-default disabled:opacity-60`}
          >
            {isPaying
              ? "Paying…"
              : totalInCents !== undefined
                ? `Pay ${formatCop(totalInCents)}`
                : "Pay"}
          </button>
        </div>
      </div>
    </form>
  );
}

function BackIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5"
    >
      <path d="M12 4l-6 6 6 6" />
    </svg>
  );
}
