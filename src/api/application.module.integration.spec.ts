import { ApplicationModule } from "./application.module.js";
import type { ApplicationEnvironment } from "./environment.js";
import {
  configureHttpApplication,
  createHttpApplicationOptions,
} from "./infrastructure/http/http-application.js";
import type { INestApplication } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Test } from "@nestjs/testing";
import supertest, { type Response } from "supertest";
import { describe, expect, it, onTestFinished } from "vitest";

describe("ApplicationModule", () => {
  it("should expose public API endpoints", async () => {
    const system = createSystemUnderTest();
    await system.given.theApplicationIsRunning();

    await system.when.publicEndpointsAreRequested();

    system.then.publicEndpointsShouldBeAvailable();
    system.then.securityHeadersShouldBeApplied();
  });
});

function createSystemUnderTest() {
  let application: INestApplication;
  let readiness: Response;
  let authentication: Response;

  return {
    given: {
      async theApplicationIsRunning() {
        const module = await Test.createTestingModule({
          imports: [ApplicationModule],
        }).compile();
        application = module.createNestApplication(
          createHttpApplicationOptions(),
        );
        onTestFinished(() => application.close());
        application.useLogger(false);
        const config = application.get(
          ConfigService<ApplicationEnvironment, true>,
        );
        configureHttpApplication(
          application,
          config.get("AUTH_TRUSTED_ORIGINS"),
        );
        await application.listen(0, "127.0.0.1");
      },
    },
    when: {
      async publicEndpointsAreRequested() {
        const client = supertest(application.getHttpServer());
        readiness = await client.get("/health-check");
        authentication = await client.get("/api/auth/ok");
      },
    },
    then: {
      publicEndpointsShouldBeAvailable() {
        expect(readiness.status).toBe(200);
        expect(authentication.status).toBe(200);
      },
      securityHeadersShouldBeApplied() {
        expect(readiness.headers["x-content-type-options"]).toBe("nosniff");
      },
    },
  };
}
