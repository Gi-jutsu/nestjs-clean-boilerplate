import { z } from "zod";

export const IdentityAndAccessEnvironmentSchema = z.object({
  BETTER_AUTH_SECRET: z.string().min(32),
  AUTH_COOKIE_SECURE: z.stringbool().default(true),
  AUTH_TRUSTED_ORIGINS: z
    .string()
    .default("")
    .transform((origins) =>
      origins
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    )
    .pipe(
      z.array(
        z
          .url()
          .refine((value) => {
            const url = new URL(value);
            return (
              ["http:", "https:"].includes(url.protocol) &&
              url.pathname === "/" &&
              !url.search &&
              !url.hash &&
              !url.username &&
              !url.password
            );
          }, "Use an HTTP(S) origin without a path or credentials")
          .transform((value) => new URL(value).origin),
      ),
    ),
});
