import { type VersioningOptions, VersioningType } from "@nestjs/common";

/**
 * Puts the version in the URL, like `/v1/products`.
 *
 * Every endpoint is version 1 unless it has its own `@Version()`.
 */
export const apiVersioning: VersioningOptions = {
  type: VersioningType.URI,
  defaultVersion: "1",
};
