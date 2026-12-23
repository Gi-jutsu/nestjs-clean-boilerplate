import { ApplicationEnvironmentSchema } from "./environment.js";
import { describe, expect, it } from "vitest";

describe("ApplicationEnvironmentSchema", () => {
  it("should accept a valid HTTP port", () => {
    const system = createSystemUnderTest();
    system.given.anHttpPort("8080");

    system.when.configurationIsValidated();

    system.then.theHttpPortShouldBe(8080);
  });

  it.each(["invalid", "0", "65536"])(
    "should reject an invalid HTTP port (%s)",
    (port) => {
      const system = createSystemUnderTest();
      system.given.anHttpPort(port);

      system.when.configurationIsValidated();

      system.then.configurationShouldBeRejected();
    },
  );

  it("should trust the API's own origin", () => {
    const system = createSystemUnderTest();

    system.when.configurationIsValidated();

    system.then.theApiOriginShouldBeTrusted();
  });

  it("should trust each configured frontend origin once", () => {
    const system = createSystemUnderTest();
    system.given.repeatedFrontendOrigins();

    system.when.configurationIsValidated();

    system.then.eachFrontendOriginShouldBeTrustedOnce();
  });
});

function createSystemUnderTest() {
  const environment: Record<string, unknown> = {
    BETTER_AUTH_SECRET: "a-test-only-secret-with-at-least-32-characters",
    DATABASE_URL: "postgresql://localhost/app",
    API_BASE_URL: "http://localhost:8080",
  };
  let result: ReturnType<typeof ApplicationEnvironmentSchema.safeParse>;

  return {
    given: {
      anHttpPort(port: string) {
        environment.API_HTTP_PORT = port;
      },
      repeatedFrontendOrigins() {
        environment.AUTH_TRUSTED_ORIGINS =
          "https://frontend.example/, http://localhost:8080, https://frontend.example";
      },
    },
    when: {
      configurationIsValidated() {
        result = ApplicationEnvironmentSchema.safeParse(environment);
      },
    },
    then: {
      theHttpPortShouldBe(port: number) {
        expect(result).toMatchObject({
          success: true,
          data: { API_HTTP_PORT: port },
        });
      },
      configurationShouldBeRejected() {
        expect(result.success).toBe(false);
      },
      theApiOriginShouldBeTrusted() {
        expect(result).toMatchObject({
          success: true,
          data: { AUTH_TRUSTED_ORIGINS: ["http://localhost:8080"] },
        });
      },
      eachFrontendOriginShouldBeTrustedOnce() {
        expect(result).toMatchObject({
          success: true,
          data: {
            AUTH_TRUSTED_ORIGINS: [
              "http://localhost:8080",
              "https://frontend.example",
            ],
          },
        });
      },
    },
  };
}
