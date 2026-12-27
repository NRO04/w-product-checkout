const formatter = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

/**
 * Formats an amount in Colombian pesos.
 *
 * @param cents - Amount in cents, as the API sends it.
 * @returns The amount without decimals, like `$189.900`.
 * @author Nicolas Rengifo
 */
export function formatCop(cents: number): string {
  return `$${formatter.format(cents / 100)}`;
}
