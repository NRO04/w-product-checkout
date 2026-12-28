import type { PaymentGateway } from "#/features/checkout/domain/payment-gateway";
import { ok } from "#/shared/lib/result";

/** A gateway that accepts everything, unless the test says something else. */
export function buildPaymentGateway(overrides: Partial<PaymentGateway> = {}): PaymentGateway {
  return {
    tokenizeCard: async () => ok("card-token"),
    getAcceptance: async () =>
      ok({
        termsToken: "terms-token",
        termsUrl: "https://gateway.test/terms.pdf",
        personalDataToken: "personal-data-token",
        personalDataUrl: "https://gateway.test/personal-data.pdf",
      }),
    ...overrides,
  };
}
