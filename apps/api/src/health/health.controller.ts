import { Controller, Get, VERSION_NEUTRAL } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";
import { z } from "zod";
import { dataOf } from "../shared/http/response-schemas";

const healthResponseSchema = z.object({ status: z.string() });

@ApiTags("Health")
@SkipThrottle()
// The infrastructure calls it, so its URL has no version.
@Controller({ path: "health", version: VERSION_NEUTRAL })
export class HealthController {
  /**
   * `GET /health`: responds 200 while the API is running. It doesn't check the database.
   * @author Nicolas Rengifo
   */
  @ApiOperation({ summary: "Check that the API is running" })
  @ApiOkResponse({ description: "It's running", standardSchema: dataOf(healthResponseSchema) })
  @Get()
  check(): z.infer<typeof healthResponseSchema> {
    return { status: "ok" };
  }
}
