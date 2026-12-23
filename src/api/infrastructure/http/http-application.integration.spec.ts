import { configureHttpApplication } from "./http-application.js";
import { Controller, Get, Post, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import supertest, { type Response } from "supertest";
import { beforeEach, describe, expect, it, onTestFinished } from "vitest";

const FRONTEND_ORIGIN = "https://frontend.example";

describe("configureHttpApplication", () => {
  let application: INestApplication;

  it("should protect API responses with security headers", async () => {
    const system = createSystemUnderTest(application);

    await system.when.aResourceIsRequested();

    system.then.securityHeadersShouldBeApplied();
  });

  it("should allow credentialed requests from a trusted frontend", async () => {
    const system = createSystemUnderTest(application);
    system.given.aTrustedFrontend();

    await system.when.aResourceIsCreated();

    system.then.theRequestShouldBeAcceptedWithCredentials();
  });

  it("should reject state changes from an untrusted frontend", async () => {
    const system = createSystemUnderTest(application);
    system.given.anUntrustedFrontend();

    await system.when.aResourceIsCreated();

    system.then.theRequestShouldBeRejected();
  });

  beforeEach(async () => {
    application = await createTestingApplication();
    onTestFinished(() => application.close());
  });
});

function createSystemUnderTest(application: INestApplication) {
  const client = supertest(application.getHttpServer());
  let origin: string;
  let response: Response;

  return {
    given: {
      aTrustedFrontend() {
        origin = FRONTEND_ORIGIN;
      },
      anUntrustedFrontend() {
        origin = "https://untrusted.example";
      },
    },
    when: {
      async aResourceIsRequested() {
        response = await client.get("/probe");
      },
      async aResourceIsCreated() {
        response = await client.post("/probe").set("Origin", origin);
      },
    },
    then: {
      securityHeadersShouldBeApplied() {
        expect(response.status).toBe(200);
        expect(response.headers["x-content-type-options"]).toBe("nosniff");
        expect(response.headers["content-security-policy"]).toMatch(
          /default-src/,
        );
      },
      theRequestShouldBeAcceptedWithCredentials() {
        expect(response.status).toBe(201);
        expect(response.headers["access-control-allow-origin"]).toBe(
          FRONTEND_ORIGIN,
        );
        expect(response.headers["access-control-allow-credentials"]).toBe(
          "true",
        );
      },
      theRequestShouldBeRejected() {
        expect(response.status).toBe(403);
      },
    },
  };
}

async function createTestingApplication() {
  const module = await Test.createTestingModule({
    controllers: [ProbeController],
  }).compile();
  const application = module.createNestApplication({ logger: false });
  try {
    configureHttpApplication(application, [FRONTEND_ORIGIN]);
    await application.listen(0, "127.0.0.1");
    return application;
  } catch (error) {
    await application.close();
    throw error;
  }
}

@Controller("probe")
class ProbeController {
  @Get()
  handle() {
    return { ok: true };
  }
  @Post()
  create() {
    return { ok: true };
  }
}
