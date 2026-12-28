/** What the user is buying. */
export interface Purchase {
  productId: string;
  productName: string;
  imageUrl: string | undefined;
  unitPriceInCents: number;
  quantity: number;
}
