import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { ReconcilePendingTransactionsUseCase } from "../../application/reconcile-pending-transactions.use-case";

@Injectable()
export class PendingTransactionsJob {
  private readonly logger = new Logger(PendingTransactionsJob.name);

  constructor(private readonly reconcile: ReconcilePendingTransactionsUseCase) {}

  /**
   * Checks the old pending transactions every minute, and skips a turn if the last one hasn't ended.
   * @author Nicolas Rengifo
   */
  @Cron(CronExpression.EVERY_MINUTE, { waitForCompletion: true })
  async run(): Promise<void> {
    const { checked, finished, failures } = await this.reconcile.execute(new Date());

    if (checked > 0) {
      this.logger.log(`Checked ${checked} pending transactions, ${finished} finished`);
    }

    for (const { transactionId, error } of failures) {
      this.logger.error(`Transaction ${transactionId} couldn't be checked`, error);
    }
  }
}
