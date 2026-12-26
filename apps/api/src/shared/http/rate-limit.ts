import { Throttle, type ThrottlerModuleOptions } from "@nestjs/throttler";

const ONE_MINUTE_IN_MS = 60_000;

/** Requests of one IP to the same endpoint. */
export const rateLimit: ThrottlerModuleOptions = {
  throttlers: [{ limit: 100, ttl: ONE_MINUTE_IN_MS }],
  errorMessage: "Too many requests, try again later",
};

/** Lowers the limit to 10 purchases per minute. */
export const LimitPurchases = () => Throttle({ default: { limit: 10, ttl: ONE_MINUTE_IN_MS } });
