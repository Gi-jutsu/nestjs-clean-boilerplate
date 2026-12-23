import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ApplicationEnvironmentSchema } from "./environment.js";
import { HttpModule } from "./infrastructure/http/http.module.js";
import { HealthCheckModule } from "./use-cases/health-check/health-check.module.js";
import { createObserveImports } from "./infrastructure/observability/observe.configuration.js";
import { IdentityAndAccessModule } from "#modules/identity-and-access/identity-and-access.module.js";
import { SharedKernelModule } from "#modules/shared-kernel/shared-kernel.module.js";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: ApplicationEnvironmentSchema,
    }),
    ...createObserveImports(),
    HttpModule,
    SharedKernelModule,
    IdentityAndAccessModule,
    HealthCheckModule,
  ],
})
export class ApplicationModule {}
