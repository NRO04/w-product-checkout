import { type SubmitEvent, useState } from "react";
import { useAppDispatch, useAppSelector } from "#/app/hooks";
import { focusFirstError } from "#/shared/lib/focus-first-error";
import { primaryButton } from "#/shared/ui/primary-button";
import { TextField } from "#/shared/ui/text-field";
import { deliveryChanged } from "../../application/checkout.slice";
import { type DeliveryForm, formatPhone, getDeliveryErrors } from "../../domain/delivery";
import type { CheckoutStepProps } from "./checkout-step-props";

export function DeliveryStep({ onNext, onBack }: CheckoutStepProps) {
  const [submitted, setSubmitted] = useState(false);
  const delivery = useAppSelector((state) => state.checkout.delivery);
  const dispatch = useAppDispatch();
  const errors = getDeliveryErrors(delivery);
  const shownErrors = submitted ? errors : {};

  const change = (field: keyof DeliveryForm, value: string | undefined) =>
    dispatch(deliveryChanged({ [field]: value }));

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);

    if (Object.keys(errors).length === 0) onNext();
    else focusFirstError(event.currentTarget, errors);
  };

  return (
    <form noValidate className="flex flex-1 flex-col justify-between gap-8" onSubmit={submit}>
      <div className="grid gap-4 md:grid-cols-2 md:gap-x-3">
        <div className="md:col-span-2">
          <TextField
            label="Full name"
            name="fullName"
            autoComplete="name"
            value={delivery.fullName}
            error={shownErrors.fullName}
            onChange={(event) => change("fullName", event.target.value)}
          />
        </div>
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={delivery.email}
          error={shownErrors.email}
          onChange={(event) => change("email", event.target.value)}
        />
        <TextField
          label="Phone"
          name="phoneNumber"
          type="tel"
          autoComplete="tel-national"
          startAdornment="+57"
          value={delivery.phoneNumber}
          error={shownErrors.phoneNumber}
          onChange={(event) => change("phoneNumber", formatPhone(event.target.value))}
        />
        <TextField
          label="Address"
          name="addressLine1"
          autoComplete="address-line1"
          value={delivery.addressLine1}
          error={shownErrors.addressLine1}
          onChange={(event) => change("addressLine1", event.target.value)}
        />
        <TextField
          label="Apartment (optional)"
          name="addressLine2"
          autoComplete="address-line2"
          value={delivery.addressLine2}
          error={shownErrors.addressLine2}
          onChange={(event) => change("addressLine2", event.target.value)}
        />
        <div className="grid grid-cols-2 gap-3 md:col-span-2">
          <TextField
            label="City"
            name="city"
            autoComplete="address-level2"
            value={delivery.city}
            error={shownErrors.city}
            onChange={(event) => change("city", event.target.value)}
          />
          <TextField
            label="Department"
            name="region"
            autoComplete="address-level1"
            value={delivery.region}
            error={shownErrors.region}
            onChange={(event) => change("region", event.target.value)}
          />
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 md:col-span-2">
          <input
            type="checkbox"
            className="size-5.5 accent-ink"
            checked={delivery.recipientName !== undefined}
            onChange={(event) => change("recipientName", event.target.checked ? "" : undefined)}
          />
          Someone else will receive it
        </label>
        {delivery.recipientName !== undefined && (
          <div className="md:col-span-2">
            <TextField
              label="Who will receive it?"
              name="recipientName"
              value={delivery.recipientName}
              error={shownErrors.recipientName}
              onChange={(event) => change("recipientName", event.target.value)}
            />
          </div>
        )}
      </div>

      <div className="flex flex-col items-center gap-2 md:flex-row md:gap-5">
        <button type="submit" className={`${primaryButton} w-full md:flex-1`}>
          Review order
        </button>
        <button
          type="button"
          onClick={onBack}
          className="h-11 cursor-pointer font-semibold underline"
        >
          Back to card
        </button>
      </div>
    </form>
  );
}
