import { ProductRow } from "../../../database/schema";
import { Product } from "../../domain/product";

export function toProduct(row: ProductRow): Product {
  return new Product(row);
}
