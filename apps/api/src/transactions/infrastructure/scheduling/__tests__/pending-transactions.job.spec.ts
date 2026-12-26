import { Logger } from "@nestjs/common";
import type { ReconcilePendingTransactionsUseCase } from "../../../application/reconcile-pending-transactions.use-case";
import { PendingTransactionsJob } from "../pending-transactions.job";

describe("PendingTransactionsJob", () => {
  const execute = jest.fn();
  const job = new PendingTransactionsJob({
    execute,
  } as unknown as ReconcilePendingTransactionsUseCase);
  let log: jest.SpiedFunction<Logger["log"]>;
  let logError: jest.SpiedFunction<Logger["error"]>;

  beforeEach(() => {
    execute.mockReset();
    log = jest.spyOn(Logger.prototype, "log").mockImplementation();
    logError = jest.spyOn(Logger.prototype, "error").mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("logs nothing when there was nothing to check", async () => {
    execute.mockResolvedValue({ checked: 0, finished: 0, failures: [] });

    await job.run();

    expect(execute).toHaveBeenCalledWith(expect.any(Date));
    expect(log).not.toHaveBeenCalled();
    expect(logError).not.toHaveBeenCalled();
  });

  it("logs how many finished, and each failure with its transaction", async () => {
    const error = new Error("Unexpected");
    execute.mockResolvedValue({
      checked: 3,
      finished: 2,
      failures: [{ transactionId: "transaction-1", error }],
    });

    await job.run();

    expect(log).toHaveBeenCalledWith("Checked 3 pending transactions, 2 finished");
    expect(logError).toHaveBeenCalledWith("Transaction transaction-1 couldn't be checked", error);
  });
});
