import { MAX_UNITS_PER_PURCHASE } from "./max-units-per-purchase";

export class QuantityNotAllowedError extends Error {
  readonly code = "QUANTITY_NOT_ALLOWED";
  constructor(readonly quantity: number) {
    super(`A purchase can have from 1 to ${MAX_UNITS_PER_PURCHASE} units, not ${quantity}`);
    this.name = "QuantityNotAllowedError";
  }
}
