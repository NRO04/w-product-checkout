import { type ReactNode, type Ref, type SubmitEvent, useState } from "react";
import { formatCop } from "#/shared/lib/money";
import { primaryButton } from "#/shared/ui/primary-button";
import { useGetAcceptanceQuery, useGetCheckoutSummaryQuery } from "../api/checkout.api";
import type { CheckoutState, SavedCard } from "../application/checkout.slice";
import type { CardBrand } from "../domain/card";
import type { Purchase } from "../domain/purchase";
import { OrderTotals } from "./order-totals";

const BRAND_NAMES: Record<CardBrand, string> = { visa: "Visa", mastercard: "Mastercard" };

interface SummaryStepProps {
  className: string;
  purchase: Purchase;
  card: SavedCard;
  delivery: CheckoutState["delivery"];
  titleRef: Ref<HTMLHeadingElement>;
  onBack: () => void;
}

export function SummaryStep({
  className,
  purchase,
  card,
  delivery,
  titleRef,
  onBack,
}: SummaryStepProps) {
  const { productId, productName, imageUrl, unitPriceInCents, quantity } = purchase;
  const { data: summary } = useGetCheckoutSummaryQuery({ productId, quantity });
  const acceptance = useGetAcceptanceQuery();
  const [accepted, setAccepted] = useState({ terms: false, personalData: false });
  const [submitted, setSubmitted] = useState(false);
  const isMissing = !accepted.terms || !accepted.personalData;

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
  };

  return (
    <form noValidate onSubmit={submit} className={`flex flex-col bg-ink text-white ${className}`}>
      <div className="flex flex-col gap-4 p-5 md:gap-6 md:p-8">
        <header className="flex items-center gap-1 pr-11">
          <button
            type="button"
            aria-label="Back to delivery"
            onClick={onBack}
            className="-ml-3 flex size-11 shrink-0 cursor-pointer items-center justify-center"
          >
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
          </button>
          <h2 ref={titleRef} className="text-title outline-none">
            Review and pay
          </h2>
        </header>

        <div className="grid grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-[2fr_1fr_1fr] md:gap-x-10">
          <div className="col-span-2 flex items-center gap-4 md:col-span-1">
            <img
              src={imageUrl}
              alt=""
              width={800}
              height={800}
              className="size-16 rounded-xl object-cover md:size-18"
            />
            <div className="min-w-0">
              <p className="font-semibold">{productName}</p>
              <p className="text-white/75">
                {quantity} × {formatCop(unitPriceInCents)}
              </p>
            </div>
          </div>
          <Detail label="Card">
            <p>
              {BRAND_NAMES[card.brand]} ending {card.lastFour}
            </p>
            <p>{card.installments === 1 ? "1 payment" : `${card.installments} payments`}</p>
          </Detail>
          <Detail label="Deliver to">
            <p>{delivery.recipientName ?? delivery.fullName}</p>
            <p>
              {delivery.addressLine1}, {delivery.city}
            </p>
          </Detail>
        </div>
      </div>

      <div className="grid flex-1 grid-rows-[auto_auto_1fr] gap-5 rounded-t-2xl bg-white p-5 text-ink md:grid-cols-2 md:grid-rows-[auto_1fr] md:gap-x-14 md:p-8">
        <div className="md:col-start-2">
          <OrderTotals productId={productId} quantity={quantity} />
        </div>

        <div className="flex flex-col gap-1 text-sm md:col-start-1 md:row-span-2 md:row-start-1 md:text-base">
          <h3 className="hidden text-xl font-bold md:block">Before you pay</h3>
          {acceptance.data ? (
            <>
              <AcceptanceCheckbox
                checked={accepted.terms}
                onChange={(terms) => setAccepted((current) => ({ ...current, terms }))}
              >
                I accept the payment gateway's{" "}
                <DocumentLink url={acceptance.data.termsUrl}>terms and privacy policy</DocumentLink>
              </AcceptanceCheckbox>
              <AcceptanceCheckbox
                checked={accepted.personalData}
                onChange={(personalData) =>
                  setAccepted((current) => ({ ...current, personalData }))
                }
              >
                I authorize the{" "}
                <DocumentLink url={acceptance.data.personalDataUrl}>
                  use of my personal data
                </DocumentLink>
              </AcceptanceCheckbox>
              {submitted && isMissing && (
                <p role="alert" className="text-sm text-error">
                  Accept both to continue.
                </p>
              )}
            </>
          ) : acceptance.isError && !acceptance.isFetching ? (
            <div role="alert" className="flex items-center justify-between gap-3">
              <p className="text-error">We can't load the terms of the payment gateway.</p>
              <button
                type="button"
                onClick={acceptance.refetch}
                className="h-11 shrink-0 cursor-pointer font-semibold underline"
              >
                Try again
              </button>
            </div>
          ) : (
            <p role="status" className="py-3 text-muted">
              Loading the terms of the payment gateway…
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={!summary || !acceptance.data}
          className={`${primaryButton} w-full self-end disabled:cursor-default disabled:opacity-60 md:col-start-2 md:self-start`}
        >
          {summary ? `Pay ${formatCop(summary.totalInCents)}` : "Pay"}
        </button>
      </div>
    </form>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 text-sm break-words md:text-base">
      <p className="text-sm text-white/75">{label}</p>
      {children}
    </div>
  );
}

interface AcceptanceCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}

function AcceptanceCheckbox({ checked, onChange, children }: AcceptanceCheckboxProps) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input
        type="checkbox"
        className="size-5.5 shrink-0 accent-ink"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{children}</span>
    </label>
  );
}

function DocumentLink({ url, children }: { url: string; children: ReactNode }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className="font-semibold underline">
      {children}
    </a>
  );
}
