import { createHash } from "node:crypto";
import { Logger } from "@nestjs/common";
import { err, ok } from "../../../../shared/result";
import {
  type ChargeRequest,
  PaymentGatewayUnavailableError,
  PaymentRejectedError,
} from "../../../domain/payment-gateway";
import { HttpPaymentGateway } from "../http-payment-gateway";

const charge: ChargeRequest = {
  reference: "reference-1",
  amountInCents: 3_290_000,
  currency: "COP",
  customerEmail: "ana@example.com",
  cardToken: "card-token",
  installments: 3,
  acceptance: { termsToken: "terms-token", personalDataToken: "personal-data-token" },
};

const unavailable = err(new PaymentGatewayUnavailableError());

describe("HttpPaymentGateway", () => {
  const gateway = new HttpPaymentGateway({
    url: "https://gateway.example.com/v1",
    privateKey: "private-key",
    integritySecret: "integrity-secret",
  });
  let fetchMock: jest.SpiedFunction<typeof fetch>;

  beforeEach(() => {
    jest.spyOn(Logger.prototype, "warn").mockImplementation();
    jest.spyOn(Logger.prototype, "error").mockImplementation();
    fetchMock = jest.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const respond = (status: number, body: unknown) =>
    fetchMock.mockResolvedValue(Response.json(body, { status }));

  describe("charge", () => {
    it("sends the signed charge with the private key", async () => {
      respond(201, { data: { id: "gateway-1", status: "PENDING", status_message: null } });

      await expect(gateway.charge(charge)).resolves.toEqual(
        ok({ id: "gateway-1", status: "PENDING", reason: null }),
      );

      const [url, init] = fetchMock.mock.calls[0]!;
      expect(url).toBe("https://gateway.example.com/v1/transactions");
      expect(init).toMatchObject({
        method: "POST",
        headers: { Authorization: "Bearer private-key", "Content-Type": "application/json" },
      });
      expect(JSON.parse(init!.body as string)).toEqual({
        reference: "reference-1",
        amount_in_cents: 3_290_000,
        currency: "COP",
        signature: createHash("sha256")
          .update("reference-13290000COPintegrity-secret")
          .digest("hex"),
        customer_email: "ana@example.com",
        acceptance_token: "terms-token",
        accept_personal_auth: "personal-data-token",
        payment_method: { type: "CARD", token: "card-token", installments: 3 },
      });
    });

    it("returns a declined card as a payment, with its reason", async () => {
      respond(201, { data: { id: "gateway-1", status: "DECLINED", status_message: "No funds" } });

      await expect(gateway.charge(charge)).resolves.toEqual(
        ok({ id: "gateway-1", status: "DECLINED", reason: "No funds" }),
      );
    });

    it.each([
      { name: "a field", messages: { reference: ["Already used"] }, reason: "Already used" },
      {
        name: "a nested field",
        messages: { payment_method: { messages: { token: ["Invalid format"] } } },
        reason: "Invalid format",
      },
    ])("is rejected with the message of the gateway about $name", async ({ messages, reason }) => {
      respond(422, { error: { type: "INPUT_VALIDATION_ERROR", messages } });

      await expect(gateway.charge(charge)).resolves.toEqual(err(new PaymentRejectedError(reason)));
    });

    it("is rejected without details when the gateway refuses our key", async () => {
      respond(401, { error: { type: "INVALID_ACCESS_TOKEN", reason: "Wrong key" } });

      await expect(gateway.charge(charge)).resolves.toEqual(
        err(new PaymentRejectedError("The payment couldn't be processed")),
      );
    });

    it.each([
      { status: 401, level: "error" },
      { status: 403, level: "error" },
      { status: 422, level: "warn" },
    ] as const)("logs a $status with the level $level", async ({ status, level }) => {
      const log = jest.spyOn(Logger.prototype, level);
      respond(status, { error: { type: "UNKNOWN" } });

      await gateway.charge(charge);

      expect(log).toHaveBeenCalledTimes(1);
      expect(log.mock.calls[0]?.[0]).toContain(`POST /transactions responded ${status}`);
    });

    it.each([408, 500, 503])("is unavailable when the gateway responds %d", async (status) => {
      respond(status, { error: { type: "UNKNOWN" } });

      await expect(gateway.charge(charge)).resolves.toEqual(unavailable);
    });

    it("is unavailable when there's no answer", async () => {
      fetchMock.mockRejectedValue(new DOMException("Timed out", "TimeoutError"));

      await expect(gateway.charge(charge)).resolves.toEqual(unavailable);
    });

    it("is unavailable when the answer can't be understood", async () => {
      fetchMock.mockResolvedValue(new Response("<html>", { status: 200 }));
      await expect(gateway.charge(charge)).resolves.toEqual(unavailable);

      respond(201, { data: { id: "gateway-1", status: "SOMETHING_NEW" } });
      await expect(gateway.charge(charge)).resolves.toEqual(unavailable);
    });
  });

  describe("findPayment", () => {
    it("gets the payment by its id", async () => {
      respond(200, { data: { id: "gateway-1", status: "APPROVED" } });

      await expect(gateway.findPayment("gateway-1")).resolves.toEqual(
        ok({ id: "gateway-1", status: "APPROVED", reason: null }),
      );
      expect(fetchMock).toHaveBeenCalledWith(
        "https://gateway.example.com/v1/transactions/gateway-1",
        expect.objectContaining({
          headers: expect.objectContaining({ Authorization: "Bearer private-key" }),
        }),
      );
    });

    it("is unavailable when it can't be found", async () => {
      respond(404, { error: { type: "NOT_FOUND_ERROR", reason: "Not found" } });

      await expect(gateway.findPayment("gateway-1")).resolves.toEqual(unavailable);
    });
  });

  describe("findPaymentByReference", () => {
    it("gets the payment by the reference of the purchase", async () => {
      respond(200, { data: [{ id: "gateway-1", status: "DECLINED", status_message: "No funds" }] });

      await expect(gateway.findPaymentByReference("reference 1")).resolves.toEqual(
        ok({ id: "gateway-1", status: "DECLINED", reason: "No funds" }),
      );
      expect(fetchMock).toHaveBeenCalledWith(
        "https://gateway.example.com/v1/transactions?reference=reference%201",
        expect.objectContaining({
          headers: expect.objectContaining({ Authorization: "Bearer private-key" }),
        }),
      );
    });

    it("returns null when the gateway doesn't have it", async () => {
      respond(200, { data: [] });

      await expect(gateway.findPaymentByReference("reference-1")).resolves.toEqual(ok(null));
    });

    it.each([401, 404, 500])("is unavailable when the gateway responds %d", async (status) => {
      respond(status, { error: { type: "UNKNOWN" } });

      await expect(gateway.findPaymentByReference("reference-1")).resolves.toEqual(unavailable);
    });

    it("is unavailable when there's no answer", async () => {
      fetchMock.mockRejectedValue(new DOMException("Timed out", "TimeoutError"));

      await expect(gateway.findPaymentByReference("reference-1")).resolves.toEqual(unavailable);
    });
  });
});
