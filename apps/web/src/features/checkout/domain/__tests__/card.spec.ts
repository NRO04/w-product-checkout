import {
  type CardForm,
  detectCardBrand,
  formatCardNumber,
  formatCvc,
  formatExpiry,
  getCardErrors,
  validateCardNumber,
  validateExpiry,
} from "../card";

describe("formatCardNumber", () => {
  it.each([
    ["4242", "4242"],
    ["42424", "4242 4"],
    ["4242424242424242", "4242 4242 4242 4242"],
    ["4242-4242-4242-4242", "4242 4242 4242 4242"],
    ["42424242424242429", "4242 4242 4242 4242"],
    ["abc", ""],
  ])("turns %s into %s", (value, expected) => {
    expect(formatCardNumber(value)).toBe(expected);
  });
});

describe("detectCardBrand", () => {
  it.each(["4", "4242 4242 4242 4242"])("says that %s is Visa", (number) => {
    expect(detectCardBrand(number)).toBe("visa");
  });

  it.each(["51", "55", "2221", "2720", "5555 5555 5555 4444"])(
    "says that %s is Mastercard",
    (number) => {
      expect(detectCardBrand(number)).toBe("mastercard");
    },
  );

  it.each(["", "5", "50", "56", "222", "2220", "2721", "3782"])(
    "doesn't know the brand of '%s'",
    (number) => {
      expect(detectCardBrand(number)).toBeUndefined();
    },
  );
});

describe("validateCardNumber", () => {
  it.each([
    "4242 4242 4242 4242",
    "4242424242424242",
    "5555 5555 5555 4444",
    "2223 0031 2200 3222",
  ])("accepts %s", (number) => {
    expect(validateCardNumber(number)).toBe(true);
  });

  it.each([
    ["is empty", ""],
    ["is incomplete", "4242 4242 4242 424"],
    ["has too many digits", "4242 4242 4242 4242 0"],
    ["has a wrong digit", "4242 4242 4242 4241"],
    ["has two digits in the wrong order", "4242 4242 4242 2442"],
    ["is of another brand", "6011 1111 1111 1117"],
  ])("rejects a number that %s", (_reason, number) => {
    expect(validateCardNumber(number)).toBe(false);
  });
});

describe("formatExpiry", () => {
  it.each([
    ["1", "1"],
    // Without the slash yet, so the user can delete it.
    ["12", "12"],
    ["123", "12/3"],
    ["12/30", "12/30"],
    ["12/301", "12/30"],
    ["a1b2", "12"],
  ])("turns %s into %s", (value, expected) => {
    expect(formatExpiry(value)).toBe(expected);
  });
});

describe("validateExpiry", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 28) });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each(["12/26", "01/27", "08/29"])("accepts %s", (expiry) => {
    expect(validateExpiry(expiry)).toBe(true);
  });

  it.each(["", "12", "12/", "00/29", "13/29", "11/26", "12/25"])("rejects '%s'", (expiry) => {
    expect(validateExpiry(expiry)).toBe(false);
  });
});

describe("formatCvc", () => {
  it.each([
    ["12a", "12"],
    ["1234", "123"],
  ])("turns %s into %s", (value, expected) => {
    expect(formatCvc(value)).toBe(expected);
  });
});

describe("getCardErrors", () => {
  function buildCard(overrides: Partial<CardForm> = {}): CardForm {
    return {
      number: "4242 4242 4242 4242",
      holder: "Ana Ruiz",
      expiry: "08/99",
      cvc: "123",
      ...overrides,
    };
  }

  it("doesn't find any when everything is right", () => {
    expect(getCardErrors(buildCard())).toEqual({});
  });

  it("finds one by field when the form is empty", () => {
    expect(getCardErrors({ number: "", holder: "", expiry: "", cvc: "" })).toEqual({
      number: "Enter the 16 digits of your card.",
      holder: "Enter the full name on the card.",
      expiry: "Enter the date as MM/YY.",
      cvc: "Enter all 3 digits.",
    });
  });

  it.each([
    ["number", "4242 4242", "Enter the 16 digits of your card."],
    ["number", "4242 4242 4242 4241", "Check the number: one of the digits is wrong."],
    ["number", "3782 8224 6310 005", "We accept Visa and Mastercard."],
    ["holder", "Al R", "Enter the full name on the card."],
    ["holder", "       ", "Enter the full name on the card."],
    ["expiry", "13/99", "Enter the date as MM/YY."],
    ["expiry", "12/3", "Enter the date as MM/YY."],
    ["expiry", "08/24", "This card has expired."],
    ["cvc", "12", "Enter all 3 digits."],
  ] as const)("explains what is wrong with the %s '%s'", (field, value, message) => {
    expect(getCardErrors(buildCard({ [field]: value }))).toEqual({ [field]: message });
  });
});
