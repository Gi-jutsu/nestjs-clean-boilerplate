import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { DrizzleModule } from "@nestjs/drizzle";
import { drizzle } from "drizzle-orm/node-postgres";

@Module({
  imports: [
    DrizzleModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        drizzle,
        connection: {
          connectionString: config.getOrThrow<string>("DATABASE_URL"),
          connectionTimeoutMillis: 1_000,
        },
      }),
    }),
  ],
  exports: [DrizzleModule],
})
export class SharedKernelDatabaseModule {}
