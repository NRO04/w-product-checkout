import {
  type BaseQueryFn,
  createApi,
  type FetchArgs,
  fetchBaseQuery,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";

/** What the store must receive so the requests know where to go. */
export interface ApiDependencies {
  /** Without the version or a final slash. */
  apiUrl: string;
}

const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = (
  args,
  api,
  extraOptions,
) => {
  const { apiUrl } = api.extra as ApiDependencies;

  return fetchBaseQuery({ baseUrl: `${apiUrl}/api/v1` })(args, api, extraOptions);
};

/** Each feature adds its own endpoints with `injectEndpoints`. */
export const api = createApi({
  baseQuery,
  tagTypes: ["Product"],
  endpoints: () => ({}),
  catchSchemaFailure: ({ schemaName }) => ({
    status: "CUSTOM_ERROR" as const,
    error: `The API sent an unexpected response (${schemaName})`,
  }),
});
