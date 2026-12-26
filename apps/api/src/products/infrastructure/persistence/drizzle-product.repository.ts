import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, asc, eq, gte, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { productsTable } from "../../../database/schema";
import { Product } from "../../domain/product";
import {
  FindProductsParams,
  ProductRepository,
  ProductsPage,
} from "../../domain/product.repository";
import { toProduct } from "./product.mapper";

@Injectable()
export class DrizzleProductRepository implements ProductRepository {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async findAll({ limit, offset }: FindProductsParams): Promise<ProductsPage> {
    const isActive = eq(productsTable.isActive, true);
    const [rows, total] = await Promise.all([
      this.db
        .select()
        .from(productsTable)
        .where(isActive)
        .orderBy(asc(productsTable.id))
        .limit(limit)
        .offset(offset),
      this.db.$count(productsTable, isActive),
    ]);

    return { items: rows.map(toProduct), total };
  }
  async findById(id: string): Promise<Product | null> {
    const [row] = await this.db.select().from(productsTable).where(eq(productsTable.id, id));
    return row ? toProduct(row) : null;
  }

  async takeStock(id: string, quantity: number): Promise<boolean> {
    // The check and the change are one query, so two buyers can't take the same unit.
    const updatedRows = await this.db
      .update(productsTable)
      .set({ stock: sql`${productsTable.stock} - ${quantity}` })
      .where(and(eq(productsTable.id, id), gte(productsTable.stock, quantity)))
      .returning({ id: productsTable.id });

    return updatedRows.length > 0;
  }

  async returnStock(id: string, quantity: number): Promise<void> {
    await this.db
      .update(productsTable)
      .set({ stock: sql`${productsTable.stock} + ${quantity}` })
      .where(eq(productsTable.id, id));
  }
}
