import { z } from "zod";

export const SharedKernelEnvironmentSchema = z.object({
  DATABASE_URL: z
    .url()
    .refine(
      (value) => ["postgres:", "postgresql:"].includes(new URL(value).protocol),
      "Use a PostgreSQL connection URL",
    ),
});
