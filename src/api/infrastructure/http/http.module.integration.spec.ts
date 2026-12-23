import type { INestApplication } from "@nestjs/common";
import { HttpModule } from "./http.module.js";
import { Controller, Get } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import supertest, { type Response } from "supertest";
import { beforeEach, describe, expect, it, onTestFinished } from "vitest";

const REQUEST_LIMIT = 100;
const CORRELATION_ID = "request-from-client";

describe("HttpModule", () => {
  let application: INestApplication;

  it("should return a correlation ID for a public request", async () => {
    const system = createSystemUnderTest(application);

    await system.when.probeIsRequested();

    system.then.aCorrelationIdShouldBeReturned();
  });

  it("should preserve a client's correlation ID", async () => {
    const system = createSystemUnderTest(application);
    system.given.aCorrelatedRequest();

    await system.when.probeIsRequested();

    system.then.theClientCorrelationIdShouldBeReturned();
  });

  it("should reject only requests exceeding the per-minute limit", async () => {
    const system = createSystemUnderTest(application);

    await system.when.theRequestLimitIsExceeded();

    system.then.onlyTheExcessRequestShouldBeRejected();
  });

  beforeEach(async () => {
    application = await createTestingApplication();
  });
});

function createSystemUnderTest(application: INestApplication) {
  const client = supertest(application.getHttpServer());
  let correlationId: string;
  let response: Response;
  let responses: Response[];

  return {
    given: {
      aCorrelatedRequest() {
        correlationId = CORRELATION_ID;
      },
    },
    when: {
      async probeIsRequested() {
        const request = client.get("/probe");
        if (correlationId) request.set("x-correlation-id", correlationId);
        response = await request;
      },
      async theRequestLimitIsExceeded() {
        responses = [];
        for (let request = 0; request <= REQUEST_LIMIT; request++) {
          responses.push(await client.get("/probe"));
        }
      },
    },
    then: {
      aCorrelationIdShouldBeReturned() {
        expect(response.status).toBe(200);
        expect(response.headers["x-correlation-id"]).toEqual(
          expect.any(String),
        );
      },
      theClientCorrelationIdShouldBeReturned() {
        expect(response.headers["x-correlation-id"]).toBe(CORRELATION_ID);
      },
      onlyTheExcessRequestShouldBeRejected() {
        expect(responses.filter(({ status }) => status === 200)).toHaveLength(
          REQUEST_LIMIT,
        );
        expect(responses.filter(({ status }) => status === 429)).toHaveLength(
          1,
        );
        const rejectedResponse = responses.find(
          ({ status }) => status === 429,
        )!;
        expect(rejectedResponse.headers["content-type"]).toMatch(
          /^application\/problem\+json/,
        );
        expect(rejectedResponse.body).toMatchObject({
          type: "about:blank",
          title: "Too Many Requests",
          status: 429,
          instance: "/probe",
        });
      },
    },
  };
}

async function createTestingApplication() {
  const module = await Test.createTestingModule({
    imports: [HttpModule],
    controllers: [ProbeController],
  }).compile();
  const application = module.createNestApplication({ logger: false });
  onTestFinished(() => application.close());
  await application.listen(0, "127.0.0.1");
  return application;
}

@Controller("probe")
class ProbeController {
  @Get()
  handle() {
    return { ok: true };
  }
}
