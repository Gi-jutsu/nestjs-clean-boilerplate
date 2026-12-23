import { createObserveOptions } from "./observe.configuration.js";
import { ConfigService } from "@nestjs/config";
import { describe, expect, it } from "vitest";

describe("createObserveOptions", () => {
  it("should collect telemetry without forwarding request data or logs", () => {
    const system = createSystemUnderTest();
    system.given.aConfiguredCollector();

    system.when.telemetryIsConfigured();

    system.then.theCollectorShouldBeUsed();
    system.then.requestDataAndLogsShouldRemainPrivate();
  });
});

function createSystemUnderTest() {
  let config: ConfigService;
  let options: ReturnType<typeof createObserveOptions>;

  return {
    given: {
      aConfiguredCollector() {
        config = new ConfigService({
          OBSERVE_APP_KEY: "test-key",
          OBSERVE_APP_SECRET: "test-secret",
          OBSERVE_SERVICE_ID: "test-service",
          OBSERVE_ENDPOINT: "http://127.0.0.1:4318",
        });
      },
    },
    when: {
      telemetryIsConfigured() {
        options = createObserveOptions(config);
      },
    },
    then: {
      theCollectorShouldBeUsed() {
        expect(options).toMatchObject({
          serviceId: "test-service",
          endpoint: "http://127.0.0.1:4318",
        });
      },
      requestDataAndLogsShouldRemainPrivate() {
        expect(options).toMatchObject({
          forwardLogs: false,
          http: { capture: false },
        });
      },
    },
  };
}
