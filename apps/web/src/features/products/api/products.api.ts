import { api } from "#/shared/api/api";
import {
  type Product,
  type ProductPageResponse,
  productPageSchema,
  type ProductResponse,
  productResponseSchema,
} from "./product.schema";

export interface ProductPage {
  products: Product[];
  total: number;
}

const productsApi = api.injectEndpoints({
  endpoints: (build) => ({
    listProducts: build.query<ProductPage, void>({
      query: () => "products",
      providesTags: ["Product"],
      rawResponseSchema: productPageSchema,
      transformResponse: ({ data, meta }: ProductPageResponse) => ({
        products: data,
        total: meta.pagination.total,
      }),
    }),
    getProduct: build.query<Product, string>({
      query: (productId) => `products/${productId}`,
      providesTags: ["Product"],
      rawResponseSchema: productResponseSchema,
      transformResponse: ({ data }: ProductResponse) => data,
    }),
  }),
});

export const { useGetProductQuery, useListProductsQuery } = productsApi;
