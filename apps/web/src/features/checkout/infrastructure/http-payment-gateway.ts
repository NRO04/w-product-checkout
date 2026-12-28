import { z } from "zod";
import { err, ok } from "#/shared/lib/result";
import type { PaymentGateway } from "../domain/payment-gateway";

const TIMEOUT_IN_MS = 15_000;

const cardTokenSchema = z.object({ data: z.object({ id: z.string().min(1) }) });

const documentSchema = z.object({
  acceptance_token: z.string().min(1),
  permalink: z.url({ protocol: /^https$/ }),
});

const merchantSchema = z.object({
  data: z.object({
    presigned_acceptance: documentSchema,
    presigned_personal_data_auth: documentSchema,
  }),
});

interface HttpPaymentGatewayOptions {
  /** With the version and without a final slash. */
  url: string;
  publicKey: string;
}

/**
 * Creates the payment gateway that the browser uses. It only needs the public key.
 *
 * @author Nicolas Rengifo
 */
export function createHttpPaymentGateway({
  url,
  publicKey,
}: HttpPaymentGatewayOptions): PaymentGateway {
  return {
    async tokenizeCard({ number, holder, expiry, cvc }) {
      const [month, year] = expiry.split("/");
      const response = await send(`${url}/tokens/cards`, {
        method: "POST",
        headers: { Authorization: `Bearer ${publicKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          number: number.replace(/\D/g, ""),
          cvc,
          exp_month: month,
          exp_year: year,
          card_holder: holder.trim(),
        }),
      });

      if (response?.status === 422) return err("REJECTED");

      const { data } = cardTokenSchema.safeParse(response?.body);
      return data ? ok(data.data.id) : err("UNAVAILABLE");
    },

    async getAcceptance() {
      // `/merchants/info` replaces this path, but the sandbox doesn't accept it from a browser.
      const response = await send(`${url}/merchants/${encodeURIComponent(publicKey)}`);
      const { data } = merchantSchema.safeParse(response?.body);
      if (!data) return err("UNAVAILABLE");

      const { presigned_acceptance: terms, presigned_personal_data_auth: personalData } = data.data;

      return ok({
        termsToken: terms.acceptance_token,
        termsUrl: terms.permalink,
        personalDataToken: personalData.acceptance_token,
        personalDataUrl: personalData.permalink,
      });
    },
  };
}

interface GatewayResponse {
  status: number;
  body: unknown;
}

/** Returns `null` when there's no answer, or when it can't be read. */
async function send(url: string, init: RequestInit = {}): Promise<GatewayResponse | null> {
  try {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_IN_MS) });

    return { status: response.status, body: await response.json() };
  } catch {
    return null;
  }
}
