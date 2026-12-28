import { z } from "zod";

/** The same limits as the API. */
function requiredText(maxLength: number, message: string) {
  return z.string().trim().min(1, message).max(maxLength, `Use up to ${maxLength} characters.`);
}

export const deliverySchema = z.object({
  fullName: requiredText(120, "Enter your full name."),
  email: z.string().trim().pipe(z.email("Enter an email like ana@example.com.")),
  phoneNumber: z
    .string()
    .transform(getPhoneDigits)
    // Mobile phones start with 3, and landlines with 60.
    .pipe(z.string().regex(/^(3\d|60)\d{8}$/, "Enter the 10 digits of your phone."))
    .transform((digits) => `+57${digits}`),
  addressLine1: requiredText(200, "Enter your address."),
  addressLine2: z
    .string()
    .trim()
    .max(200, "Use up to 200 characters.")
    .transform((value) => value || undefined),
  city: requiredText(100, "Enter your city."),
  region: requiredText(100, "Enter your department."),
  /** Without it, the buyer receives the order. */
  recipientName: requiredText(120, "Enter the name of who will receive it.").optional(),
});

/** What the user writes. */
export type DeliveryForm = z.input<typeof deliverySchema>;

/** What the API needs, with the phone in international format. */
export type DeliveryDetails = z.output<typeof deliverySchema>;

export type DeliveryErrors = Partial<Record<keyof DeliveryForm, string>>;

/**
 * Finds what the user has to correct.
 *
 * @returns One message by field. It's empty if everything is right.
 * @author Nicolas Rengifo
 */
export function getDeliveryErrors(form: DeliveryForm): DeliveryErrors {
  const { error } = deliverySchema.safeParse(form);
  if (!error) return {};

  const { fieldErrors } = z.flattenError(error);

  return Object.fromEntries(
    Object.entries(fieldErrors).map(([field, messages]) => [field, messages[0]]),
  );
}

/**
 * Prepares the delivery for the API.
 *
 * @returns `undefined` if the user still has something to correct.
 * @author Nicolas Rengifo
 */
export function getDeliveryDetails(form: DeliveryForm): DeliveryDetails | undefined {
  return deliverySchema.safeParse(form).data;
}

export function isDeliveryComplete(form: DeliveryForm): boolean {
  return getDeliveryDetails(form) !== undefined;
}

export function formatPhone(value: string): string {
  const digits = getPhoneDigits(value).slice(0, 10);

  return [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6)].filter(Boolean).join(" ");
}

/** The browser can fill the phone with the country code, which the form already shows. */
function getPhoneDigits(value: string): string {
  const digits = value.replace(/\D/g, "");

  return digits.length > 10 && digits.startsWith("57") ? digits.slice(2) : digits;
}
