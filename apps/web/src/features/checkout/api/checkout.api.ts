import { api } from "#/shared/api/api";
import {
  type CheckoutSummary,
  type CheckoutSummaryResponse,
  checkoutSummaryResponseSchema,
} from "./checkout.schema";

export interface CheckoutItem {
  productId: string;
  quantity: number;
}

const checkoutApi = api.injectEndpoints({
  endpoints: (build) => ({
    getCheckoutSummary: build.query<CheckoutSummary, CheckoutItem>({
      query: ({ productId, quantity }) => ({
        url: "checkout/summary",
        params: { productId, quantity },
      }),
      rawResponseSchema: checkoutSummaryResponseSchema,
      transformResponse: ({ data }: CheckoutSummaryResponse) => data,
    }),
  }),
});

export const { useGetCheckoutSummaryQuery } = checkoutApi;
