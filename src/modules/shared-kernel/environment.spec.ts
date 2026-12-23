import { SharedKernelEnvironmentSchema } from "./environment.js";
import { describe, expect, it } from "vitest";

describe("SharedKernelEnvironmentSchema", () => {
  it("should reject a database URL that does not use PostgreSQL", () => {
    const system = createSystemUnderTest();
    system.given.aNonPostgreSqlDatabase();

    system.when.configurationIsValidated();

    system.then.configurationShouldBeRejected();
  });
});

function createSystemUnderTest() {
  let databaseUrl: string;
  let result: ReturnType<typeof SharedKernelEnvironmentSchema.safeParse>;

  return {
    given: {
      aNonPostgreSqlDatabase() {
        databaseUrl = "https://example.com/db";
      },
    },
    when: {
      configurationIsValidated() {
        result = SharedKernelEnvironmentSchema.safeParse({
          DATABASE_URL: databaseUrl,
        });
      },
    },
    then: {
      configurationShouldBeRejected() {
        expect(result.success).toBe(false);
      },
    },
  };
}
