import { Module } from "@nestjs/common";
import { TerminusModule } from "@nestjs/terminus";
import { SharedKernelDatabaseModule } from "#modules/shared-kernel/infrastructure/database/shared-kernel-database.module.js";
import { HealthCheckHttpController } from "./health-check.controller.js";

@Module({
  imports: [TerminusModule, SharedKernelDatabaseModule],
  controllers: [HealthCheckHttpController],
})
export class HealthCheckModule {}
