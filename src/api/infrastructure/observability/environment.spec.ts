import { ObserveEnvironmentSchema } from "#api/infrastructure/observability/environment.js";
import { describe, expect, it } from "vitest";

describe("ObserveEnvironmentSchema", () => {
  it("should disable telemetry by default", () => {
    const system = createSystemUnderTest();

    system.when.configurationIsValidated();

    system.then.observeShouldBeDisabled();
  });

  it("should ignore collector settings while disabled", () => {
    const system = createSystemUnderTest();
    system.given.observeIsDisabledWithUnusedSettings();

    system.when.configurationIsValidated();

    system.then.observeShouldBeDisabled();
  });

  it("should require collector settings when telemetry is enabled", () => {
    const system = createSystemUnderTest();
    system.given.observeIsEnabledWithoutSettings();

    system.when.configurationIsValidated();

    system.then.theMissingSettingsShouldBeRejected();
  });

  it("should enable telemetry with valid collector settings", () => {
    const system = createSystemUnderTest();
    system.given.observeIsEnabledWithSettings();

    system.when.configurationIsValidated();

    system.then.observeShouldBeConfigured();
  });

  it("should reject unsupported collector protocols", () => {
    const system = createSystemUnderTest();
    system.given.observeIsEnabledWithSettings("ftp://collector.example");

    system.when.configurationIsValidated();

    system.then.configurationShouldBeRejected();
  });

  it("should reject an unknown telemetry mode", () => {
    const system = createSystemUnderTest();
    system.given.anUnrecognizedEnableFlag();

    system.when.configurationIsValidated();

    system.then.configurationShouldBeRejected();
  });
});

function createSystemUnderTest() {
  let environment: Record<string, unknown> = {};
  let result: ReturnType<typeof ObserveEnvironmentSchema.safeParse>;

  return {
    given: {
      observeIsDisabledWithUnusedSettings() {
        environment = {
          OBSERVE_ENABLED: "false",
          OBSERVE_APP_KEY: "",
          OBSERVE_ENDPOINT: "unused",
        };
      },
      observeIsEnabledWithoutSettings() {
        environment = { OBSERVE_ENABLED: "true" };
      },
      observeIsEnabledWithSettings(endpoint = "https://collector.example") {
        environment = {
          OBSERVE_ENABLED: "true",
          OBSERVE_APP_KEY: "test-key",
          OBSERVE_APP_SECRET: "test-secret",
          OBSERVE_SERVICE_ID: "test-api",
          OBSERVE_ENDPOINT: endpoint,
        };
      },
      anUnrecognizedEnableFlag() {
        environment = { OBSERVE_ENABLED: "yes" };
      },
    },
    when: {
      configurationIsValidated() {
        result = ObserveEnvironmentSchema.safeParse(environment);
      },
    },
    then: {
      observeShouldBeDisabled() {
        expect(result).toEqual({
          success: true,
          data: { OBSERVE_ENABLED: "false" },
        });
      },
      observeShouldBeConfigured() {
        expect(result).toEqual({ success: true, data: environment });
      },
      theMissingSettingsShouldBeRejected() {
        expect(result.success).toBe(false);
        if (result.success) throw new Error("Expected invalid configuration");
        expect(result.error.issues.map((issue) => issue.path[0])).toEqual(
          expect.arrayContaining([
            "OBSERVE_APP_KEY",
            "OBSERVE_APP_SECRET",
            "OBSERVE_SERVICE_ID",
            "OBSERVE_ENDPOINT",
          ]),
        );
      },
      configurationShouldBeRejected() {
        expect(result.success).toBe(false);
      },
    },
  };
}
