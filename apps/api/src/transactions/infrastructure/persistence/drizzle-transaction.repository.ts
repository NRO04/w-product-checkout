import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, asc, eq, gt, lt } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { deliveriesTable, transactionsTable } from "../../../database/schema";
import { err, ok, type Result } from "../../../shared/result";
import type { DeliverySummary } from "../../domain/delivery";
import { type Transaction, TransactionStatus } from "../../domain/transaction";
import { TransactionAlreadyFinalizedError } from "../../domain/transaction-already-finalized.error";
import type {
  CreatedPaymentAttempt,
  FindPendingParams,
  NewTransaction,
  PaymentAttempt,
  TransactionRepository,
} from "../../domain/transaction.repository";
import { toTransaction } from "./transaction.mapper";

@Injectable()
export class DrizzleTransactionRepository implements TransactionRepository {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async findById(id: string): Promise<Transaction | null> {
    const [row] = await this.db
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.id, id));

    return row ? toTransaction(row) : null;
  }

  async findByIdempotencyKey(idempotencyKey: string): Promise<PaymentAttempt | null> {
    const [row] = await this.db
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.idempotencyKey, idempotencyKey));

    return row ? { transaction: toTransaction(row), requestHash: row.requestHash } : null;
  }

  async findPendingIds({ createdBefore, after, limit }: FindPendingParams): Promise<string[]> {
    const rows = await this.db
      .select({ id: transactionsTable.id })
      .from(transactionsTable)
      .where(
        and(
          eq(transactionsTable.status, TransactionStatus.PENDING),
          lt(transactionsTable.createdAt, createdBefore),
          after ? gt(transactionsTable.id, after) : undefined,
        ),
      )
      .orderBy(asc(transactionsTable.id))
      .limit(limit);

    return rows.map(({ id }) => id);
  }

  async findDelivery(transactionId: string): Promise<DeliverySummary | null> {
    const [delivery] = await this.db
      .select({
        id: deliveriesTable.id,
        transactionId: deliveriesTable.transactionId,
        status: deliveriesTable.status,
      })
      .from(deliveriesTable)
      .where(eq(deliveriesTable.transactionId, transactionId));

    return delivery ?? null;
  }

  async create({
    amounts,
    card,
    delivery,
    ...newTransaction
  }: NewTransaction): Promise<CreatedPaymentAttempt> {
    // Inside a unit of work, this is a savepoint.
    const transaction = await this.db.transaction(async (tx) => {
      // Waits if another request is saving the same key.
      const [row] = await tx
        .insert(transactionsTable)
        .values({
          ...newTransaction,
          currency: amounts.currency,
          unitPriceInCents: amounts.unitPriceInCents,
          baseFeeInCents: amounts.baseFeeInCents,
          deliveryFeeInCents: amounts.deliveryFeeInCents,
          totalAmountInCents: amounts.totalInCents,
          installments: card.installments,
          cardBrand: card.brand,
          cardLastFour: card.lastFour,
        })
        .onConflictDoNothing({ target: transactionsTable.idempotencyKey })
        .returning();

      if (!row) {
        return null;
      }

      await tx.insert(deliveriesTable).values({ ...delivery, transactionId: row.id });

      return toTransaction(row);
    });

    if (transaction) {
      return { transaction, requestHash: newTransaction.requestHash, isNew: true };
    }

    const existing = await this.findByIdempotencyKey(newTransaction.idempotencyKey);

    if (!existing) {
      throw new Error(`No transaction has the idempotency key ${newTransaction.idempotencyKey}`);
    }

    return { ...existing, isNew: false };
  }

  async saveGatewayTransactionId(id: string, gatewayTransactionId: string): Promise<Transaction> {
    const [row] = await this.db
      .update(transactionsTable)
      .set({ gatewayTransactionId })
      .where(eq(transactionsTable.id, id))
      .returning();

    if (!row) {
      throw new Error(`Transaction ${id} isn't saved`);
    }

    return toTransaction(row);
  }

  async saveFinalized(
    transaction: Transaction,
  ): Promise<Result<Transaction, TransactionAlreadyFinalizedError>> {
    const { id, status, statusReason, finalizedAt } = transaction;

    return this.db.transaction(async (tx) => {
      // If two requests finalize it at once, the second one no longer finds it pending.
      const [row] = await tx
        .update(transactionsTable)
        .set({ status, statusReason, finalizedAt })
        .where(
          and(
            eq(transactionsTable.id, id),
            eq(transactionsTable.status, TransactionStatus.PENDING),
          ),
        )
        .returning();

      if (!row) {
        return err(new TransactionAlreadyFinalizedError(id));
      }

      await tx
        .update(deliveriesTable)
        .set({ status: transaction.getDeliveryStatus() })
        .where(eq(deliveriesTable.transactionId, id));

      return ok(toTransaction(row));
    });
  }
}
