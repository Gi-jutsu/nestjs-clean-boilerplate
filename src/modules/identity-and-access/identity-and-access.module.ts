import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { getDrizzleToken } from "@nestjs/drizzle";
import { AuthModule } from "@thallesp/nestjs-better-auth";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { SharedKernelDatabaseModule } from "#modules/shared-kernel/infrastructure/database/shared-kernel-database.module.js";
import {
  accountSchema,
  sessionSchema,
  userSchema,
  verificationSchema,
} from "./infrastructure/database/drizzle.schema.js";

@Module({
  imports: [
    AuthModule.forRootAsync({
      imports: [SharedKernelDatabaseModule],
      inject: [ConfigService, getDrizzleToken()],
      useFactory: (config: ConfigService, database: NodePgDatabase) => ({
        auth: betterAuth({
          baseURL: config.getOrThrow<string>("API_BASE_URL"),
          secret: config.getOrThrow<string>("BETTER_AUTH_SECRET"),
          trustedOrigins: config.getOrThrow<string[]>("AUTH_TRUSTED_ORIGINS"),
          advanced: {
            useSecureCookies: config.getOrThrow<boolean>("AUTH_COOKIE_SECURE"),
          },
          emailAndPassword: { enabled: true },
          database: drizzleAdapter(database, {
            provider: "pg",
            schema: {
              user: userSchema,
              session: sessionSchema,
              account: accountSchema,
              verification: verificationSchema,
            },
          }),
        }),
      }),
    }),
  ],
})
export class IdentityAndAccessModule {}
