import { orderPaid } from "#/features/checkout/application/checkout.slice";
import { api } from "#/shared/api/api";
import {
  type Transaction,
  type TransactionResponse,
  transactionResponseSchema,
} from "./transaction.schema";

export const transactionsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getTransaction: build.query<Transaction, string>({
      query: (transactionId) => `transactions/${transactionId}`,
      rawResponseSchema: transactionResponseSchema,
      transformResponse: ({ data }: TransactionResponse) => data,
      // The units were taken with the order, and they come back if the payment fails.
      async onQueryStarted(_transactionId, cache) {
        const previous = cache.getCacheEntry().data;
        const result = await cache.queryFulfilled.catch(() => undefined);

        if (result && result.data.status !== previous?.status) {
          cache.dispatch(api.util.invalidateTags(["Product"]));
          if (result.data.status === "APPROVED") cache.dispatch(orderPaid(result.data.id));
        }
      },
    }),
  }),
});
