import { err, ok, type Result } from "#/shared/lib/result";
import { type CardForm, detectCardBrand } from "../domain/card";
import type { TokenizeCardError } from "../domain/payment-gateway";
import { cardSaved } from "./checkout.slice";
import type { CheckoutThunk } from "./checkout-thunk";

/**
 * Exchanges the card for a token and saves only what is safe.
 *
 * @remarks
 * It isn't a `createAsyncThunk`, because that puts the card number in the actions.
 *
 * @param card - Already checked with `getCardErrors`.
 * @author Nicolas Rengifo
 */
export function saveCard(
  card: CardForm,
  installments: number,
): CheckoutThunk<Promise<Result<void, TokenizeCardError>>> {
  return async (dispatch, _getState, { paymentGateway }) => {
    const brand = detectCardBrand(card.number);
    if (!brand) return err("REJECTED");

    const token = await paymentGateway.tokenizeCard(card);
    if (!token.ok) return token;

    dispatch(
      cardSaved({ token: token.value, brand, lastFour: card.number.slice(-4), installments }),
    );

    return ok(undefined);
  };
}
