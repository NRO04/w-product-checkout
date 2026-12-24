import { err, ok } from "../../../shared/result";
import type { FinalTransactionStatus } from "../transaction";
import { TransactionAlreadyFinalizedError } from "../transaction-already-finalized.error";
import { buildTransaction } from "./build-transaction";

const finalStatuses: FinalTransactionStatus[] = ["APPROVED", "DECLINED", "VOIDED", "ERROR"];
const finalizedAt = new Date("2026-12-24T10:00:00Z");

describe("Transaction", () => {
  it.each(finalStatuses)("goes from PENDING to %s", (status) => {
    const transaction = buildTransaction();

    expect(transaction.finalize({ status, reason: "A reason", finalizedAt })).toEqual(
      ok(buildTransaction({ status, statusReason: "A reason", finalizedAt })),
    );
    expect(transaction.isPending()).toBe(true);
  });

  it.each(finalStatuses)("can't change once it's %s", (status) => {
    const transaction = buildTransaction({ status, finalizedAt });

    expect(transaction.finalize({ status: "APPROVED", reason: null, finalizedAt })).toEqual(
      err(new TransactionAlreadyFinalizedError(transaction.id)),
    );
  });

  it.each([
    { status: "PENDING", expected: false },
    { status: "APPROVED", expected: false },
    { status: "DECLINED", expected: true },
    { status: "VOIDED", expected: true },
    { status: "ERROR", expected: true },
  ] as const)("when it's $status, shouldReturnStock is $expected", ({ status, expected }) => {
    expect(buildTransaction({ status }).shouldReturnStock()).toBe(expected);
  });
});
