import { IdentityAndAccessEnvironmentSchema } from "#modules/identity-and-access/environment.js";
import { SharedKernelEnvironmentSchema } from "#modules/shared-kernel/environment.js";
import { ObserveEnvironmentSchema } from "./infrastructure/observability/environment.js";
import { z } from "zod";

export const ApplicationEnvironmentSchema = z
  .intersection(
    z.object({
      API_BASE_URL: z
        .url({ protocol: /^https?$/ })
        .default("http://localhost:8080"),
      API_HTTP_HOST: z.string().trim().min(1).default("0.0.0.0"),
      NODE_ENV: z
        .enum(["development", "test", "production"])
        .default("development"),
      API_HTTP_PORT: z.coerce.number().int().min(1).max(65535).default(8080),
      ...IdentityAndAccessEnvironmentSchema.shape,
      ...SharedKernelEnvironmentSchema.shape,
    }),
    ObserveEnvironmentSchema,
  )
  .transform((environment) => ({
    ...environment,
    AUTH_TRUSTED_ORIGINS: [
      ...new Set([
        new URL(environment.API_BASE_URL).origin,
        ...environment.AUTH_TRUSTED_ORIGINS,
      ]),
    ],
  }));

export type ApplicationEnvironment = z.infer<
  typeof ApplicationEnvironmentSchema
>;
