import { HealthCheckModule } from "./health-check.module.js";
import { HttpModule } from "#api/infrastructure/http/http.module.js";
import { ConfigModule } from "@nestjs/config";
import { configureHttpApplication } from "#api/infrastructure/http/http-application.js";
import { getDrizzleToken } from "@nestjs/drizzle";
import { Test } from "@nestjs/testing";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import supertest, { type Response } from "supertest";
import { beforeEach, describe, expect, it, onTestFinished } from "vitest";

describe("HealthCheckHttpController", () => {
  let healthCheckApplication: Awaited<
    ReturnType<typeof createTestingHealthCheckApplication>
  >;

  it("should report readiness without signing in", async () => {
    const system = createSystemUnderTest(healthCheckApplication);

    await system.when.theHealthCheckIsRequested();

    system.then.theRequestShouldHaveStatus(200);
    system.then.postgreSQLShouldBeHealthy();
  });

  it("should report unavailability within the health deadline", async () => {
    const system = createSystemUnderTest(healthCheckApplication);
    await system.given.allDatabaseConnectionsAreBusy();

    await system.when.theHealthCheckIsRequested();

    system.then.theRequestShouldHaveStatus(503);
    system.then.postgreSQLShouldBeUnavailable();
    system.then.theHealthDeadlineShouldBeRespected();
  });

  beforeEach(async () => {
    healthCheckApplication = await createTestingHealthCheckApplication();
    onTestFinished(() => healthCheckApplication.close());
  });
});

function createSystemUnderTest(
  healthCheckApplication: Awaited<
    ReturnType<typeof createTestingHealthCheckApplication>
  >,
) {
  let response: Response;
  let responseTime: number;

  return {
    given: {
      allDatabaseConnectionsAreBusy() {
        return healthCheckApplication.reserveDatabaseConnection();
      },
    },
    when: {
      async theHealthCheckIsRequested() {
        const startedAt = performance.now();
        response = await supertest(
          healthCheckApplication.application.getHttpServer(),
        ).get("/health-check");
        responseTime = performance.now() - startedAt;
      },
    },
    then: {
      theRequestShouldHaveStatus(status: number) {
        expect(response.status).toBe(status);
      },
      theHealthDeadlineShouldBeRespected() {
        expect(responseTime).toBeLessThan(2_000);
      },
      postgreSQLShouldBeHealthy() {
        expect(response.body.details.postgresql.status).toBe("up");
      },
      postgreSQLShouldBeUnavailable() {
        expect(response.headers["content-type"]).toMatch(
          /application\/problem\+json/,
        );
        expect(response.body.status).toBe(503);
        expect(response.body.details.postgresql.status).toBe("down");
      },
    },
  };
}

async function createTestingHealthCheckApplication() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 1,
  });
  const database = drizzle(pool);
  const testingModule = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
      HttpModule,
      HealthCheckModule,
    ],
  })
    .overrideProvider(getDrizzleToken())
    .useValue(database)
    .compile()
    .catch(async (error: unknown) => {
      await pool.end();
      throw error;
    });

  const application = testingModule.createNestApplication({
    logger: false,
    bodyParser: false,
  });
  try {
    configureHttpApplication(application);
    await application.listen(0, "127.0.0.1");
  } catch (error) {
    try {
      await application.close();
    } finally {
      if (!pool.ended) await pool.end();
    }
    throw error;
  }

  let releaseDatabaseConnection = () => {};

  return {
    application,
    async reserveDatabaseConnection() {
      const connection = await pool.connect();
      releaseDatabaseConnection = () => connection.release();
    },
    async close() {
      releaseDatabaseConnection();
      try {
        await application.close();
      } finally {
        if (!pool.ended) await pool.end();
      }
    },
  };
}
