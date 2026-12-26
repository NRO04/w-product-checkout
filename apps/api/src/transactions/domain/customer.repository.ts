import type { Customer } from "./customer";

export interface CustomerRepository {
  /**
   * Finds the customer with that email, or saves them if they're new.
   *
   * @remarks
   * A saved customer isn't updated, because the email isn't verified.
   *
   * @returns The id of the customer.
   * @author Nicolas Rengifo
   */
  findOrCreate(customer: Customer): Promise<string>;
}
