import type { Customer } from "./customer";

export interface CustomerRepository {
  /**
   * Returns the id of the customer with that email, and saves them if they're new.
   * It never changes a saved customer, because anyone can type someone else's email.
   */
  findOrCreate(customer: Customer): Promise<string>;
}
