import { AllowAnonymous } from "@thallesp/nestjs-better-auth";
import { Controller, Get } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import {
  HealthCheck,
  HealthCheckService,
  HealthIndicatorService,
} from "@nestjs/terminus";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";

@Controller()
export class HealthCheckHttpController {
  constructor(
    private readonly healthCheck: HealthCheckService,
    private readonly indicator: HealthIndicatorService,
    @InjectDrizzle() private readonly database: NodePgDatabase,
  ) {}

  @AllowAnonymous()
  @Get("/health-check")
  @HealthCheck()
  handle() {
    return this.healthCheck.check([
      () =>
        this.indicator
          .check("postgresql")
          .attempt(async () => {
            await this.database.execute(sql`SELECT 1`);
          })
          .withTimeout(1_000),
    ]);
  }
}
