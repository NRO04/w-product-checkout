export type CardBrand = "visa" | "mastercard";

/** What the user writes. */
export interface CardForm {
  number: string;
  holder: string;
  expiry: string;
  cvc: string;
}

export type CardErrors = Partial<Record<keyof CardForm, string>>;

const CARD_NUMBER_LENGTH = 16;
/** Enough to know the brand of any card. */
const BRAND_LENGTH = 4;
const CVC_LENGTH = 3;
/** The payment gateway rejects shorter names. */
const HOLDER_MIN_LENGTH = 5;

/**
 * Finds what the user has to correct.
 *
 * @returns One message by field. It's empty if everything is right.
 * @author Nicolas Rengifo
 */
export function getCardErrors({ number, holder, expiry, cvc }: CardForm): CardErrors {
  const errors: CardErrors = {};
  const numberError = getNumberError(number);
  const expiryError = getExpiryError(expiry);

  if (numberError) errors.number = numberError;
  if (holder.trim().length < HOLDER_MIN_LENGTH) {
    errors.holder = "Enter the full name on the card.";
  }
  if (expiryError) errors.expiry = expiryError;
  if (cvc.length !== CVC_LENGTH) errors.cvc = "Enter all 3 digits.";

  return errors;
}

function getNumberError(number: string): string | undefined {
  const digits = number.replace(/\D/g, "");

  if (digits.length >= BRAND_LENGTH && !detectCardBrand(digits)) {
    return "We accept Visa and Mastercard.";
  }
  if (digits.length < CARD_NUMBER_LENGTH) return "Enter the 16 digits of your card.";
  if (!validateCardNumber(digits)) return "Check the number: one of the digits is wrong.";

  return undefined;
}

function getExpiryError(expiry: string): string | undefined {
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) return "Enter the date as MM/YY.";
  if (!validateExpiry(expiry)) return "This card has expired.";

  return undefined;
}

export function validateExpiry(expiry: string): boolean {
  const [month, year] = expiry.split("/").map(Number);
  if (!month || !year) return false;
  if (month < 1 || month > 12) return false;

  const currentYear = new Date().getFullYear() % 100;
  const currentMonth = new Date().getMonth() + 1;

  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return false;
  }

  return true;
}

export function formatExpiry(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

export function formatCardNumber(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, CARD_NUMBER_LENGTH);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

export function formatCvc(value: string): string {
  return value.replace(/\D/g, "").slice(0, CVC_LENGTH);
}

/**
 * Finds the brand of a card. The first digits are enough, so it works while the user types.
 *
 * @param cardNumber - With or without spaces.
 * @returns The brand, or `undefined` if it isn't one that the store accepts.
 * @author Nicolas Rengifo
 */
export function detectCardBrand(cardNumber: string): CardBrand | undefined {
  const digits = cardNumber.replace(/\D/g, "");
  const firstTwo = Number(digits.slice(0, 2));
  const firstFour = Number(digits.slice(0, 4));

  if (digits.startsWith("4")) return "visa";
  if (firstTwo >= 51 && firstTwo <= 55) return "mastercard";
  if (firstFour >= 2221 && firstFour <= 2720) return "mastercard";

  return undefined;
}

/**
 * Checks that a card number is complete, of an accepted brand and well typed.
 * It doesn't check that the card exists: only the payment gateway knows that.
 *
 * @param cardNumber - With or without spaces.
 * @author Nicolas Rengifo
 */
export function validateCardNumber(cardNumber: string): boolean {
  const digits = cardNumber.replace(/\D/g, "");

  return (
    digits.length === CARD_NUMBER_LENGTH &&
    detectCardBrand(digits) !== undefined &&
    passesLuhn(digits)
  );
}

/** The last digit of a card depends on the others, so this finds most typing mistakes. */
function passesLuhn(digits: string): boolean {
  const sum = Array.from(digits, Number)
    .reverse()
    .reduce((total, digit, index) => {
      if (index % 2 === 0) return total + digit;

      const double = digit * 2;
      return total + (double > 9 ? double - 9 : double);
    }, 0);

  return sum % 10 === 0;
}

/** The number and the CVC never get here: only what the gateway needs to charge, and what we show. */
export interface SavedCard {
  token: string;
  brand: CardBrand;
  lastFour: string;
  installments: number;
}
