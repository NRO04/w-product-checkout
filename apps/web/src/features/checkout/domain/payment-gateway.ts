import type { Result } from "#/shared/lib/result";
import type { CardForm } from "./card";

/** What the user has to accept before paying. */
export interface Acceptance {
  termsToken: string;
  termsUrl: string;
  personalDataToken: string;
  personalDataUrl: string;
}

/** `REJECTED` is about the card, so the user can correct it. */
export type TokenizeCardError = "REJECTED" | "UNAVAILABLE";

export interface PaymentGateway {
  /**
   * Exchanges the card for a token, so its number never gets to the store or to the API.
   *
   * @returns The token of the card.
   * @author Nicolas Rengifo
   */
  tokenizeCard(card: CardForm): Promise<Result<string, TokenizeCardError>>;

  /**
   * Gets the documents that the user has to accept, with the tokens that prove it.
   *
   * @author Nicolas Rengifo
   */
  getAcceptance(): Promise<Result<Acceptance, "UNAVAILABLE">>;
}
