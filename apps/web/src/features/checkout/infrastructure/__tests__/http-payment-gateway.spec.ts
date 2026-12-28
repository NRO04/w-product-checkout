import { createHttpPaymentGateway } from "../http-payment-gateway";

const gateway = createHttpPaymentGateway({
  url: "https://gateway.test/v1",
  publicKey: "pub_test_123",
});

const CARD = { number: "4242 4242 4242 4242", holder: " Ana Ruiz ", expiry: "08/29", cvc: "123" };

function respond(body: unknown, status = 200) {
  return jest.spyOn(globalThis, "fetch").mockResolvedValue(Response.json(body, { status }));
}

describe("createHttpPaymentGateway", () => {
  describe("tokenizeCard", () => {
    it("exchanges the card for a token", async () => {
      const fetch = respond({ status: "CREATED", data: { id: "tok_test_1" } }, 201);

      expect(await gateway.tokenizeCard(CARD)).toEqual({ ok: true, value: "tok_test_1" });

      const [url, init] = fetch.mock.calls[0];
      expect(url).toBe("https://gateway.test/v1/tokens/cards");
      expect(init?.headers).toMatchObject({ Authorization: "Bearer pub_test_123" });
      expect(JSON.parse(init?.body as string)).toEqual({
        number: "4242424242424242",
        cvc: "123",
        exp_month: "08",
        exp_year: "29",
        card_holder: "Ana Ruiz",
      });
    });

    it("says that the card was rejected", async () => {
      respond({ error: { type: "INPUT_VALIDATION_ERROR" } }, 422);

      expect(await gateway.tokenizeCard(CARD)).toEqual({ ok: false, error: "REJECTED" });
    });

    it.each([
      [401, { error: { type: "UNAUTHORIZED" } }],
      [503, {}],
      [200, { data: {} }],
    ])("isn't about the card when the gateway responds %d with %j", async (status, body) => {
      respond(body, status);

      expect(await gateway.tokenizeCard(CARD)).toEqual({ ok: false, error: "UNAVAILABLE" });
    });

    it("doesn't break without connection", async () => {
      jest.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));

      expect(await gateway.tokenizeCard(CARD)).toEqual({ ok: false, error: "UNAVAILABLE" });
    });
  });

  describe("getAcceptance", () => {
    const TERMS = { acceptance_token: "terms", permalink: "https://gateway.test/terms.pdf" };
    const DATA = { acceptance_token: "data", permalink: "https://gateway.test/data.pdf" };

    it("gets both documents with their tokens", async () => {
      const fetch = respond({
        data: { presigned_acceptance: TERMS, presigned_personal_data_auth: DATA },
      });

      expect(await gateway.getAcceptance()).toEqual({
        ok: true,
        value: {
          termsToken: "terms",
          termsUrl: "https://gateway.test/terms.pdf",
          personalDataToken: "data",
          personalDataUrl: "https://gateway.test/data.pdf",
        },
      });
      expect(fetch.mock.calls[0][0]).toBe("https://gateway.test/v1/merchants/pub_test_123");
    });

    it.each([
      ["one is missing", { data: { presigned_acceptance: TERMS } }],
      [
        "a link isn't safe",
        {
          data: {
            presigned_acceptance: { ...TERMS, permalink: "javascript:alert(1)" },
            presigned_personal_data_auth: DATA,
          },
        },
      ],
    ])("fails when %s", async (_reason, body) => {
      respond(body);

      expect(await gateway.getAcceptance()).toEqual({ ok: false, error: "UNAVAILABLE" });
    });
  });
});
