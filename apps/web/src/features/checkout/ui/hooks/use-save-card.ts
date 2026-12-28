import { useEffect, useRef, useState } from "react";
import { useAppDispatch } from "#/app/hooks";
import { saveCard } from "../../application/save-card";
import type { CardForm } from "../../domain/card";
import type { TokenizeCardError } from "../../domain/payment-gateway";

/**
 * Sends the card to the payment gateway.
 *
 * @param onSaved - It isn't called if the user closed the checkout while waiting.
 * @author Nicolas Rengifo
 */
export function useSaveCard(onSaved: () => void) {
  const dispatch = useAppDispatch();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<TokenizeCardError>();
  const isClosed = useRef(false);

  useEffect(() => {
    isClosed.current = false;

    return () => {
      isClosed.current = true;
    };
  }, []);

  const save = async (card: CardForm, installments: number) => {
    setError(undefined);
    setIsSaving(true);
    const result = await dispatch(saveCard(card, installments));
    if (isClosed.current) return;

    setIsSaving(false);

    if (result.ok) onSaved();
    else setError(result.error);
  };

  return { save, isSaving, error };
}
