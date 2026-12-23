import { IdentityAndAccessEnvironmentSchema } from "./environment.js";
import { describe, expect, it } from "vitest";

describe("IdentityAndAccessEnvironmentSchema", () => {
  it.each([
    { description: "missing", secret: undefined },
    { description: "short", secret: "short" },
  ])("should reject a $description authentication secret", ({ secret }) => {
    const system = createSystemUnderTest();
    system.given.anAuthenticationSecret(secret);

    system.when.configurationIsValidated();

    system.then.configurationShouldBeRejected();
  });

  it("should reject a trusted origin containing a path", () => {
    const system = createSystemUnderTest();
    system.given.aTrustedOriginWithAPath();

    system.when.configurationIsValidated();

    system.then.configurationShouldBeRejected();
  });
});

function createSystemUnderTest() {
  const environment: Record<string, unknown> = {
    BETTER_AUTH_SECRET: "a-test-only-secret-with-at-least-32-characters",
  };
  let result: ReturnType<typeof IdentityAndAccessEnvironmentSchema.safeParse>;

  return {
    given: {
      anAuthenticationSecret(secret: string | undefined) {
        environment.BETTER_AUTH_SECRET = secret;
      },
      aTrustedOriginWithAPath() {
        environment.AUTH_TRUSTED_ORIGINS = "https://example.com/private";
      },
    },
    when: {
      configurationIsValidated() {
        result = IdentityAndAccessEnvironmentSchema.safeParse(environment);
      },
    },
    then: {
      configurationShouldBeRejected() {
        expect(result.success).toBe(false);
      },
    },
  };
}
