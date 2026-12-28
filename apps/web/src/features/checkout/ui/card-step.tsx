import { type SubmitEvent, useEffect, useRef, useState } from "react";
import { useAppDispatch } from "#/app/hooks";
import { focusFirstError } from "#/shared/lib/focus-first-error";
import { primaryButton } from "#/shared/ui/primary-button";
import { SelectField } from "#/shared/ui/select-field";
import { TextField } from "#/shared/ui/text-field";
import { saveCard } from "../application/save-card";
import { type CardForm, formatCvc, formatExpiry, getCardErrors } from "../domain/card";
import type { TokenizeCardError } from "../domain/payment-gateway";
import { CardNumberField } from "./card-number-field";
import type { CheckoutStepProps } from "./checkout-modal";

const INSTALLMENTS = [1, 3, 6, 12, 24, 36];

const GATEWAY_ERRORS: Record<TokenizeCardError, string> = {
  REJECTED: "The payment gateway rejected this card. Check the details or use another one.",
  UNAVAILABLE: "We can't check the card right now. Try again in a moment.",
};

const EMPTY_CARD: CardForm = { number: "", holder: "", expiry: "", cvc: "" };

export function CardStep({ onNext }: CheckoutStepProps) {
  const [submitted, setSubmitted] = useState(false);
  const [card, setCard] = useState(EMPTY_CARD);
  const [installments, setInstallments] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [gatewayError, setGatewayError] = useState<TokenizeCardError>();
  const dispatch = useAppDispatch();
  const isClosed = useRef(false);

  useEffect(() => {
    isClosed.current = false;

    return () => {
      isClosed.current = true;
    };
  }, []);

  const errors = getCardErrors(card);
  const shownErrors = submitted ? errors : {};

  const change = (field: keyof CardForm, value: string) =>
    setCard((current) => ({ ...current, [field]: value }));

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);

    if (Object.keys(errors).length > 0) {
      focusFirstError(event.currentTarget, errors);
      return;
    }

    setGatewayError(undefined);
    setIsSaving(true);
    const result = await dispatch(saveCard(card, installments));
    // The user closed the checkout while waiting, so it must not open again.
    if (isClosed.current) return;

    setIsSaving(false);

    if (result.ok) onNext();
    else setGatewayError(result.error);
  };

  return (
    <form
      noValidate
      className="flex flex-1 flex-col justify-between gap-8"
      onSubmit={(event) => void submit(event)}
    >
      <div className="flex flex-col gap-4">
        <CardNumberField
          value={card.number}
          error={shownErrors.number}
          onChange={(number) => change("number", number)}
        />
        <TextField
          label="Name on card"
          name="holder"
          autoComplete="cc-name"
          value={card.holder}
          error={shownErrors.holder}
          onChange={(event) => change("holder", event.target.value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Expiry"
            name="expiry"
            inputMode="numeric"
            autoComplete="cc-exp"
            placeholder="MM/YY"
            value={card.expiry}
            error={shownErrors.expiry}
            onChange={(event) => change("expiry", formatExpiry(event.target.value))}
          />
          <TextField
            label="CVC"
            name="cvc"
            type="password"
            inputMode="numeric"
            autoComplete="cc-csc"
            value={card.cvc}
            error={shownErrors.cvc}
            onChange={(event) => change("cvc", formatCvc(event.target.value))}
          />
        </div>
        <SelectField
          label="Installments"
          name="installments"
          value={installments}
          onChange={(event) => setInstallments(Number(event.target.value))}
        >
          {INSTALLMENTS.map((count) => (
            <option key={count} value={count}>
              {count === 1 ? "1 payment" : `${count} payments`}
            </option>
          ))}
        </SelectField>
      </div>

      <div className="flex flex-col gap-3">
        {gatewayError && (
          <p role="alert" className="text-sm text-error">
            {GATEWAY_ERRORS[gatewayError]}
          </p>
        )}
        <button
          type="submit"
          disabled={isSaving}
          className={`${primaryButton} disabled:cursor-default disabled:opacity-60`}
        >
          {isSaving ? "Checking the card…" : "Continue to delivery"}
        </button>
      </div>
    </form>
  );
}
