import { hashPurchase, type Purchase } from "../hash-purchase";

const purchase: Purchase = {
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
  payment: { cardBrand: "VISA", cardLastFour: "4242", installments: 1 },
};
const { customer, delivery, payment } = purchase;

describe("hashPurchase", () => {
  it("is a sha-256 that doesn't show the data", () => {
    expect(hashPurchase(purchase)).toMatch(/^[0-9a-f]{64}$/);
  });

  it("is the same when only the order of the fields changes", () => {
    const reordered = {
      payment,
      delivery: Object.fromEntries(Object.entries(delivery).toReversed()) as typeof delivery,
      customer,
      quantity: 2,
      productId: purchase.productId,
    };

    expect(hashPurchase(reordered)).toBe(hashPurchase(purchase));
  });

  it("is the same when an optional field is missing or undefined", () => {
    const withUndefined = { ...purchase, delivery: { ...delivery, notes: undefined } };

    expect(hashPurchase(withUndefined)).toBe(hashPurchase(purchase));
  });

  it("ignores the tokens, because they're different in every attempt", () => {
    const withTokens = {
      ...purchase,
      payment: { ...payment, cardToken: "card-token" },
      acceptance: { termsToken: "terms-token", personalDataToken: "personal-data-token" },
    };

    expect(hashPurchase(withTokens)).toBe(hashPurchase(purchase));
  });

  it.each<[string, Purchase]>([
    ["productId", { ...purchase, productId: "0199c0de-0000-7000-8000-000000000002" }],
    ["quantity", { ...purchase, quantity: 3 }],
    ["fullName", { ...purchase, customer: { ...customer, fullName: "Ana" } }],
    ["email", { ...purchase, customer: { ...customer, email: "eva@example.com" } }],
    ["phoneNumber", { ...purchase, customer: { ...customer, phoneNumber: "+573000000000" } }],
    ["legalId", { ...purchase, customer: { ...customer, legalIdType: "CC", legalId: "1" } }],
    ["recipientName", { ...purchase, delivery: { ...delivery, recipientName: "Eva" } }],
    ["delivery phone", { ...purchase, delivery: { ...delivery, phoneNumber: "+573000000000" } }],
    ["addressLine1", { ...purchase, delivery: { ...delivery, addressLine1: "Calle 2" } }],
    ["addressLine2", { ...purchase, delivery: { ...delivery, addressLine2: "Apto 1" } }],
    ["city", { ...purchase, delivery: { ...delivery, city: "Cali" } }],
    ["region", { ...purchase, delivery: { ...delivery, region: "Valle" } }],
    ["postalCode", { ...purchase, delivery: { ...delivery, postalCode: "1" } }],
    ["notes", { ...purchase, delivery: { ...delivery, notes: "1" } }],
    ["cardBrand", { ...purchase, payment: { ...payment, cardBrand: "MASTERCARD" } }],
    ["cardLastFour", { ...purchase, payment: { ...payment, cardLastFour: "1111" } }],
    ["installments", { ...purchase, payment: { ...payment, installments: 3 } }],
  ])("changes with the %s", (_field, changed) => {
    expect(hashPurchase(changed)).not.toBe(hashPurchase(purchase));
  });

  it("doesn't confuse two optional fields with the same value", () => {
    const withPostalCode = { ...purchase, delivery: { ...delivery, postalCode: "1" } };
    const withNotes = { ...purchase, delivery: { ...delivery, notes: "1" } };

    expect(hashPurchase(withPostalCode)).not.toBe(hashPurchase(withNotes));
  });
});
