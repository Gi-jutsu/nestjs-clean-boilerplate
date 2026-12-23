import { getOrCreateCorrelationId } from "./correlation-id.middleware.js";
import type { IncomingHttpHeaders } from "node:http";
import { describe, expect, it } from "vitest";

const CLIENT_CORRELATION_ID = "client.request-1";

describe("getOrCreateCorrelationId", () => {
  it("should preserve a valid client correlation ID", () => {
    const system = createSystemUnderTest();
    system.given.aClientCorrelationId(CLIENT_CORRELATION_ID);

    system.when.theRequestIsCorrelated();

    system.then.theClientCorrelationIdShouldBePreserved();
  });

  it.each([
    { description: "missing", value: undefined },
    { description: "empty", value: "" },
    { description: "oversized", value: "x".repeat(129) },
    { description: "malformed", value: "invalid request id" },
  ])(
    "should replace a $description correlation ID consistently",
    ({ value }) => {
      const system = createSystemUnderTest();
      system.given.aClientCorrelationId(value);

      system.when.theRequestIsCorrelatedRepeatedly();

      system.then.aNewCorrelationIdShouldBeAssigned();
      system.then.theSameCorrelationIdShouldBeReused();
    },
  );
});

function createSystemUnderTest() {
  let headers: IncomingHttpHeaders;
  let correlationId: string;
  let reusedCorrelationId: string;

  return {
    given: {
      aClientCorrelationId(value: string | undefined) {
        headers = { "x-correlation-id": value };
      },
    },
    when: {
      theRequestIsCorrelated() {
        correlationId = getOrCreateCorrelationId(headers);
      },
      theRequestIsCorrelatedRepeatedly() {
        correlationId = getOrCreateCorrelationId(headers);
        reusedCorrelationId = getOrCreateCorrelationId(headers);
      },
    },
    then: {
      theClientCorrelationIdShouldBePreserved() {
        expect(correlationId).toBe(CLIENT_CORRELATION_ID);
      },
      aNewCorrelationIdShouldBeAssigned() {
        expect(correlationId).toMatch(/^[a-f0-9-]{36}$/);
        expect(headers["x-correlation-id"]).toBe(correlationId);
      },
      theSameCorrelationIdShouldBeReused() {
        expect(reusedCorrelationId).toBe(correlationId);
      },
    },
  };
}
