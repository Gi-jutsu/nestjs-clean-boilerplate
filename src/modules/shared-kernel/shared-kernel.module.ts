import { SharedKernelDatabaseModule } from "#modules/shared-kernel/infrastructure/database/shared-kernel-database.module.js";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { Module } from "@nestjs/common";
import { getDrizzleToken } from "@nestjs/drizzle";
import { OutboxModule, OutboxStorage } from "@nestjs/outbox";
import { fromDrizzle, PostgresOutboxStore } from "@nestjs/outbox/postgres";

@Module({
  imports: [SharedKernelDatabaseModule, OutboxModule.forRoot()],
  providers: [
    {
      provide: PostgresOutboxStore,
      inject: [getDrizzleToken(), OutboxStorage],
      useFactory: (database: NodePgDatabase, storage: OutboxStorage) =>
        new PostgresOutboxStore(
          { executor: fromDrizzle(database), migrate: false },
          storage,
        ),
    },
  ],
  exports: [OutboxModule, SharedKernelDatabaseModule],
})
export class SharedKernelModule {}
