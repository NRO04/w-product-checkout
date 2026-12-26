import { z } from "zod";

const text = (maxLength: number) => z.string().trim().min(1).max(maxLength);

const customerSchema = z
  .object({
    fullName: text(120),
    email: z.string().trim().toLowerCase().pipe(z.email()),
    phoneNumber: z.e164(),
    legalIdType: z.enum(["CC", "CE", "NIT", "PP", "TI"]).optional(),
    legalId: text(30).optional(),
  })
  .refine(({ legalIdType, legalId }) => Boolean(legalIdType) === Boolean(legalId), {
    path: ["legalId"],
    error: "legalIdType and legalId must be sent together",
  });

const deliverySchema = z.object({
  recipientName: text(120),
  phoneNumber: z.e164(),
  addressLine1: text(200),
  addressLine2: text(200).optional(),
  city: text(100),
  region: text(100),
  postalCode: text(20).optional(),
  notes: text(500).optional(),
});

// The card number and the CVC never get here: the browser exchanges them for a token.
const paymentSchema = z.object({
  cardToken: text(200),
  cardBrand: text(30),
  cardLastFour: z.string().regex(/^\d{4}$/, "must be 4 digits"),
  installments: z.int().min(1).max(36).default(1),
});

// There are no amounts here on purpose: the API calculates them.
export const createTransactionSchema = z
  .object({
    productId: z.uuid(),
    quantity: z.int().min(1),
    customer: customerSchema,
    delivery: deliverySchema,
    payment: paymentSchema,
    acceptance: z.object({
      termsToken: z.string().min(1),
      personalDataToken: z.string().min(1),
    }),
  })
  .meta({
    example: {
      productId: "0199c0de-0000-7000-8000-000000000001",
      quantity: 2,
      customer: { fullName: "Ana Ruiz", email: "ana@example.com", phoneNumber: "+573001234567" },
      delivery: {
        recipientName: "Ana Ruiz",
        phoneNumber: "+573001234567",
        addressLine1: "Calle 1 # 2-3",
        city: "Bogotá",
        region: "Cundinamarca",
      },
      payment: {
        cardToken: "token-from-the-gateway",
        cardBrand: "VISA",
        cardLastFour: "4242",
        installments: 1,
      },
      acceptance: {
        termsToken: "token-from-the-gateway",
        personalDataToken: "token-from-the-gateway",
      },
    },
  });

export type CreateTransactionDto = z.infer<typeof createTransactionSchema>;
