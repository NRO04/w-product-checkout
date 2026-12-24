export interface ProductProps {
  id: string;
  sku: string;
  name: string;
  description: string;
  /** The first one is the cover. */
  imageUrls: readonly string[];
  priceInCents: number;
  currency: string;
  stock: number;
  isActive: boolean;
}

export class Product {
  readonly id: string;
  readonly sku: string;
  readonly name: string;
  readonly description: string;
  readonly imageUrls: readonly string[];
  readonly priceInCents: number;
  readonly currency: string;
  readonly stock: number;
  readonly isActive: boolean;

  constructor(props: ProductProps) {
    this.id = props.id;
    this.sku = props.sku;
    this.name = props.name;
    this.description = props.description;
    this.imageUrls = props.imageUrls;
    this.priceInCents = props.priceInCents;
    this.currency = props.currency;
    this.stock = props.stock;
    this.isActive = props.isActive;
  }

  hasStock(quantity: number): boolean {
    return this.stock >= quantity;
  }
}
