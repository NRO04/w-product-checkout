import { type DeliveryForm, deliverySchema, formatPhone, getDeliveryErrors } from "../delivery";

function buildForm(overrides: Partial<DeliveryForm> = {}): DeliveryForm {
  return {
    fullName: "Ana Ruiz",
    email: "ana@example.com",
    phoneNumber: "300 123 4567",
    addressLine1: "Calle 1 # 2-3",
    addressLine2: "",
    city: "Bogotá",
    region: "Cundinamarca",
    ...overrides,
  };
}

describe("getDeliveryErrors", () => {
  it("doesn't find any when everything is right", () => {
    expect(getDeliveryErrors(buildForm())).toEqual({});
  });

  it("finds one by field when the form is empty", () => {
    const empty = buildForm({
      fullName: "",
      email: "",
      phoneNumber: "",
      addressLine1: "",
      city: "",
      region: "",
    });

    expect(getDeliveryErrors(empty)).toEqual({
      fullName: "Enter your full name.",
      email: "Enter an email like ana@example.com.",
      phoneNumber: "Enter the 10 digits of your phone.",
      addressLine1: "Enter your address.",
      city: "Enter your city.",
      region: "Enter your department.",
    });
  });

  it("doesn't accept only spaces", () => {
    expect(getDeliveryErrors(buildForm({ city: "   " }))).toEqual({ city: "Enter your city." });
  });

  it.each(["ana", "ana@example", "ana ruiz@example.com"])("rejects the email %s", (email) => {
    expect(getDeliveryErrors(buildForm({ email }))).toHaveProperty("email");
  });

  it.each(["300 123 4567", "3001234567", "+57 300 123 4567", "601 123 4567"])(
    "accepts the phone %s",
    (phoneNumber) => {
      expect(getDeliveryErrors(buildForm({ phoneNumber }))).toEqual({});
    },
  );

  it.each(["300 123", "123 456 7890", "300 123 45678"])("rejects the phone %s", (phoneNumber) => {
    expect(getDeliveryErrors(buildForm({ phoneNumber }))).toHaveProperty("phoneNumber");
  });

  it.each([
    ["fullName", 120],
    ["addressLine1", 200],
    ["addressLine2", 200],
    ["city", 100],
    ["region", 100],
    ["recipientName", 120],
  ] as const)("accepts up to the limit of the API in %s", (field, limit) => {
    expect(getDeliveryErrors(buildForm({ [field]: "a".repeat(limit) }))).toEqual({});
    expect(getDeliveryErrors(buildForm({ [field]: "a".repeat(limit + 1) }))).toEqual({
      [field]: `Use up to ${limit} characters.`,
    });
  });

  it("asks for the name only when someone else receives it", () => {
    expect(getDeliveryErrors(buildForm({ recipientName: undefined }))).toEqual({});
    expect(getDeliveryErrors(buildForm({ recipientName: "" }))).toEqual({
      recipientName: "Enter the name of who will receive it.",
    });
  });
});

describe("deliverySchema", () => {
  it("prepares the data for the API", () => {
    expect(deliverySchema.parse(buildForm({ fullName: "  Ana Ruiz " }))).toEqual({
      fullName: "Ana Ruiz",
      email: "ana@example.com",
      phoneNumber: "+573001234567",
      addressLine1: "Calle 1 # 2-3",
      addressLine2: undefined,
      city: "Bogotá",
      region: "Cundinamarca",
    });
  });
});

describe("formatPhone", () => {
  it.each([
    ["", ""],
    ["300", "300"],
    ["3001", "300 1"],
    ["3001234567", "300 123 4567"],
    ["+57 3001234567", "300 123 4567"],
    ["30012345678", "300 123 4567"],
    ["abc", ""],
  ])("turns '%s' into '%s'", (value, expected) => {
    expect(formatPhone(value)).toBe(expected);
  });

  it("removes the country code when the user types it", () => {
    const typed = "573001234567".split("").reduce((value, digit) => formatPhone(value + digit), "");

    expect(formatPhone("573")).toBe("573");
    expect(typed).toBe("300 123 4567");
  });
});
