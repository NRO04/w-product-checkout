import type { Customer } from "./customer";

export interface CustomerRepository {
  /**
   * Finds the customer with that email, or saves them if they're new.
   *
   * @remarks
   * It never changes a saved customer, because anyone can type someone else's email.
   *
   * @returns The id of the customer.
   * @author Nicolas Rengifo
   */
  findOrCreate(customer: Customer): Promise<string>;
}
