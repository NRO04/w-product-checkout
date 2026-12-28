import { z } from "zod";
import type { CheckoutStorage } from "../application/checkout-storage";
import type { CheckoutState } from "../application/checkout.slice";

const KEY = "ritmo.checkout";

/** The saved text can be old or changed by hand, so it's checked before using it. */
const savedCheckoutSchema: z.ZodType<CheckoutState> = z.object({
  card: z
    .object({
      token: z.string(),
      brand: z.enum(["visa", "mastercard"]),
      lastFour: z.string(),
      installments: z.int(),
    })
    .optional(),
  delivery: z.object({
    fullName: z.string(),
    email: z.string(),
    phoneNumber: z.string(),
    addressLine1: z.string(),
    addressLine2: z.string(),
    city: z.string(),
    region: z.string(),
    recipientName: z.string().optional(),
  }),
  payment: z
    .object({
      idempotencyKey: z.uuid(),
      productId: z.uuid(),
      quantity: z.int(),
      totalInCents: z.int(),
    })
    .optional(),
  transactionId: z.uuid().optional(),
});

/** Keeps the checkout in this tab, and forgets it when the tab closes. */
export const sessionCheckoutStorage: CheckoutStorage = {
  load() {
    try {
      return savedCheckoutSchema.safeParse(JSON.parse(sessionStorage.getItem(KEY) ?? "null")).data;
    } catch {
      return undefined;
    }
  },

  save(state) {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // The browser doesn't allow it. The checkout still works.
    }
  },
};
