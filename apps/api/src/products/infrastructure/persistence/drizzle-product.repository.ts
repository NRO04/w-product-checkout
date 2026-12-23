import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { asc, eq } from "drizzle-orm";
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
}
