export interface ProductProps {
  id: string;
  sku: string;
  name: string;
  description: string;
  imageUrl: string;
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
  readonly imageUrl: string;
  readonly priceInCents: number;
  readonly currency: string;
  readonly stock: number;
  readonly isActive: boolean;

  constructor(props: ProductProps) {
    this.id = props.id;
    this.sku = props.sku;
    this.name = props.name;
    this.description = props.description;
    this.imageUrl = props.imageUrl;
    this.priceInCents = props.priceInCents;
    this.currency = props.currency;
    this.stock = props.stock;
    this.isActive = props.isActive;
  }
}
