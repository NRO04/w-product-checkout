import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { customersTable } from "../../../database/schema";
import type { Customer } from "../../domain/customer";
import type { CustomerRepository } from "../../domain/customer.repository";

@Injectable()
export class DrizzleCustomerRepository implements CustomerRepository {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async findOrCreate(customer: Customer): Promise<string> {
    const [created] = await this.db
      .insert(customersTable)
      .values(customer)
      .onConflictDoNothing({ target: customersTable.email })
      .returning({ id: customersTable.id });

    if (created) {
      return created.id;
    }

    const [existing] = await this.db
      .select({ id: customersTable.id })
      .from(customersTable)
      .where(eq(customersTable.email, customer.email));

    if (!existing) {
      throw new Error("The customer's email is taken, but no customer has it");
    }

    return existing.id;
  }
}
