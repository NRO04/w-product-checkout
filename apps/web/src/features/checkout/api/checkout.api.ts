import type { StoreDependencies } from "#/app/store";
import { api } from "#/shared/api/api";
import type { Acceptance } from "../domain/payment-gateway";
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
    getAcceptance: build.query<Acceptance, void>({
      queryFn: async (_arg, { extra }) => {
        const { paymentGateway } = extra as StoreDependencies;
        const acceptance = await paymentGateway.getAcceptance();

        return acceptance.ok
          ? { data: acceptance.value }
          : { error: { status: "CUSTOM_ERROR", error: acceptance.error } };
      },
      // The tokens expire, so each visit to the summary asks for new ones.
      keepUnusedDataFor: 0,
    }),
  }),
});

export const { useGetAcceptanceQuery, useGetCheckoutSummaryQuery } = checkoutApi;
