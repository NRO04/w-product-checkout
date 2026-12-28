import { formatCop } from "#/shared/lib/money";
import type { Transaction } from "../../api/transaction.schema";

export function TransactionDetails({ transaction }: { transaction: Transaction }) {
  const { totalInCents, card, reference } = transaction;

  return (
    <dl className="flex flex-col gap-2.5 border-y border-line py-4">
      <Detail label="Total" value={formatCop(totalInCents)} />
      <Detail label="Card" value={`${formatBrand(card.brand)} ending ${card.lastFour}`} />
      <Detail label="Reference" value={shorten(reference)} />
    </dl>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

/** The API has it in capital letters, like `VISA`. */
function formatBrand(brand: string): string {
  return brand.charAt(0).toUpperCase() + brand.slice(1).toLowerCase();
}

/** Its start and its end are enough to recognize it. */
function shorten(reference: string): string {
  return `${reference.slice(0, 8)}…${reference.slice(-4)}`;
}
