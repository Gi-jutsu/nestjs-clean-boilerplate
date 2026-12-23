import { ProblemDetailsFilter } from "#api/infrastructure/http/filters/problem-details.filter.js";
import { configureHttpApplication } from "#api/infrastructure/http/http-application.js";
import { CorrelationIdMiddleware } from "#api/infrastructure/http/middlewares/correlation-id.middleware.js";
import {
  BadRequestException,
  Controller,
  Get,
  HttpException,
  Injectable,
  MiddlewareConsumer,
  Module,
  NestModule,
  Res,
  type INestApplication,
} from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { ResourceAlreadyExistsError } from "#packages/domain-driven-design/resource-already-exists.error.js";
import { ResourceNotFoundError } from "#packages/domain-driven-design/resource-not-found.error.js";
import type { Response as ExpressResponse } from "express";
import supertest, { type Response } from "supertest";
import { beforeEach, describe, expect, it, onTestFinished } from "vitest";

const CORRELATION_ID = "problem-details-request";
const PRIVATE_ERROR_DETAIL = "Database credentials: do-not-expose-this-secret";

describe("ProblemDetailsFilter", () => {
  let application: INestApplication;

  it("should map a missing domain resource to 404", async () => {
    const system = createSystemUnderTest(application);
    system.given.theAccountDoesNotExist();
    await system.when.theAccountIsRequested();
    system.then.theProblemShouldBe({
      status: 404,
      title: "Not Found",
      detail: "The account you are trying to access does not exist.",
      code: "resource-not-found",
    });
  });

  it("should map a conflicting domain resource to 409", async () => {
    const system = createSystemUnderTest(application);
    system.given.theAccountAlreadyExists();
    await system.when.theAccountIsRequested();
    system.then.theProblemShouldBe({
      status: 409,
      title: "Conflict",
      detail: "The account you are trying to create already exists.",
      code: "resource-already-exists",
    });
  });

  it("should use the declared HTTP status and excludes private query parameters", async () => {
    const system = createSystemUnderTest(application);
    system.given.theRequestIsInvalid();
    await system.when.theAccountIsRequestedWithPrivateQueryParameters();
    system.then.theProblemShouldBe({
      status: 400,
      title: "Bad Request",
      detail: "Invalid account request",
    });
    system.then.theInstanceShouldContainOnlyThePath();
  });

  it("should normalize a string HTTP exception response", async () => {
    const system = createSystemUnderTest(application);
    system.given.paymentIsRequired();
    await system.when.theAccountIsRequested();
    system.then.theProblemShouldBe({
      status: 402,
      title: "Payment Required",
      detail: "Payment is required to open this account",
    });
  });

  it("should redact an unexpected error and ignores its claimed status", async () => {
    const system = createSystemUnderTest(application);
    system.given.anUnexpectedFailureClaimsToBeAClientError();
    await system.when.theAccountIsRequested();
    system.then.anUnexpectedFailureShouldBeRedacted();
  });

  it("should redact thrown objects that are not exceptions", async () => {
    const system = createSystemUnderTest(application);
    system.given.aThrownObjectContainsPrivateDetails();
    await system.when.theAccountIsRequested();
    system.then.anUnexpectedFailureShouldBeRedacted();
  });

  it("should keep validation issues in the HTTP problem", async () => {
    const system = createSystemUnderTest(application);
    system.given.validationMessages();
    await system.when.theAccountIsRequested();
    system.then.theValidationProblemShouldBeReturned();
  });

  it("should handle a parser failure before a correlation ID exists", async () => {
    const system = createSystemUnderTest(application);

    await system.when.malformedJsonHasNoCorrelationId();

    system.then.theProblemShouldHaveNoCorrelationId();
  });

  it("should preserve structured validation issues", async () => {
    const system = createSystemUnderTest(application);
    system.given.structuredValidationIssues();

    await system.when.theAccountIsRequested();

    system.then.structuredValidationIssuesShouldBeReturned();
  });

  it("should preserve deliberate HTTP problem extensions and removes diagnostic fields", async () => {
    const system = createSystemUnderTest(application);
    system.given.aStructuredHttpProblem();
    await system.when.theAccountIsRequested();
    system.then.theStructuredProblemShouldBeReturned();
  });

  it("should end an already started response when a controller fails", async () => {
    const system = createSystemUnderTest(application);

    await system.when.theControllerFailsAfterStartingItsResponse();

    system.then.theStartedResponseShouldBeCompleted();
  });

  beforeEach(async () => {
    application = await createTestingApplication();
  });
});

function createSystemUnderTest(application: INestApplication) {
  const scenario = application.get(ErrorScenario);
  const client = supertest(application.getHttpServer());
  let response: Response;

  function assertProblem(expected: Record<string, unknown>) {
    expect(response.status).toBe(expected.status);
    expect(response.headers["content-type"]).toMatch(
      /^application\/problem\+json/,
    );
    expect(response.body).toMatchObject({
      type: "about:blank",
      status: response.status,
      title: expect.any(String),
      detail: expect.any(String),
      instance: expect.any(String),
      timestamp: expect.any(String),
      correlationId: CORRELATION_ID,
      ...expected,
    });
    expect(Number.isNaN(Date.parse(response.body.timestamp))).toBe(false);
  }

  return {
    given: {
      theAccountDoesNotExist() {
        scenario.failure = new ResourceNotFoundError({
          resource: "account",
          searchedByFieldName: "id",
          searchedByValue: "missing-account",
        });
      },
      theAccountAlreadyExists() {
        scenario.failure = new ResourceAlreadyExistsError({
          resource: "account",
          conflictingFieldName: "email",
          conflictingFieldValue: "registered@example.com",
        });
      },
      theRequestIsInvalid() {
        scenario.failure = new BadRequestException({
          message: "Invalid account request",
          status: 409,
        });
      },
      paymentIsRequired() {
        scenario.failure = new HttpException(
          "Payment is required to open this account",
          402,
        );
      },
      anUnexpectedFailureClaimsToBeAClientError() {
        scenario.failure = Object.assign(new Error(PRIVATE_ERROR_DETAIL), {
          status: 401,
          detail: PRIVATE_ERROR_DETAIL,
          title: PRIVATE_ERROR_DETAIL,
          code: "pretend-client-error",
        });
      },
      aThrownObjectContainsPrivateDetails() {
        scenario.failure = { status: 422, detail: PRIVATE_ERROR_DETAIL };
      },
      validationMessages() {
        scenario.failure = new BadRequestException({
          message: ["Invalid email", "Name is required"],
        });
      },
      aStructuredHttpProblem() {
        scenario.failure = new HttpException(
          {
            type: "/problems/account-invalid",
            title: "Account invalid",
            detail: "The account cannot be opened",
            code: "account-invalid",
            invalidFields: ["email"],
            cause: PRIVATE_ERROR_DETAIL,
            stack: PRIVATE_ERROR_DETAIL,
          },
          422,
        );
      },
      structuredValidationIssues() {
        scenario.failure = new BadRequestException({
          message: [{ path: ["email"], message: "Invalid email" }],
        });
      },
    },
    when: {
      async theAccountIsRequested() {
        response = await client
          .get("/errors/account")
          .set("x-correlation-id", CORRELATION_ID);
      },
      async malformedJsonHasNoCorrelationId() {
        response = await client
          .post("/errors/account")
          .set("Content-Type", "application/json")
          .send('{"email":');
      },
      async theAccountIsRequestedWithPrivateQueryParameters() {
        response = await client
          .get("/errors/account?token=private-query-token")
          .set("x-correlation-id", CORRELATION_ID);
      },
      async theControllerFailsAfterStartingItsResponse() {
        response = await client
          .get("/errors/started")
          .set("x-correlation-id", CORRELATION_ID)
          .timeout({ deadline: 1_000 });
      },
    },
    then: {
      theProblemShouldBe(expected: Record<string, unknown>) {
        assertProblem(expected);
      },
      anUnexpectedFailureShouldBeRedacted() {
        assertProblem({
          status: 500,
          title: "Internal Server Error",
          detail: "An unexpected error occurred.",
          code: "internal-server-error",
        });
        expect(response.text).not.toContain(PRIVATE_ERROR_DETAIL);
        expect(response.text).not.toContain("pretend-client-error");
        expect(response.body.stack).toBeUndefined();
      },
      theValidationProblemShouldBeReturned() {
        assertProblem({
          status: 400,
          title: "Bad Request",
          detail: "Invalid email; Name is required",
          errors: ["Invalid email", "Name is required"],
        });
      },
      theStructuredProblemShouldBeReturned() {
        assertProblem({
          type: "/problems/account-invalid",
          status: 422,
          title: "Account invalid",
          detail: "The account cannot be opened",
          code: "account-invalid",
          invalidFields: ["email"],
        });
        expect(response.text).not.toContain(PRIVATE_ERROR_DETAIL);
      },
      theInstanceShouldContainOnlyThePath() {
        assertProblem({ status: 400, instance: "/errors/account" });
        expect(response.text).not.toContain("private-query-token");
      },
      theProblemShouldHaveNoCorrelationId() {
        expect(response.status).toBe(400);
        expect(response.headers["content-type"]).toMatch(
          /^application\/problem\+json/,
        );
        expect(response.body).toMatchObject({
          type: "about:blank",
          status: 400,
          title: "Bad Request",
          instance: "/errors/account",
        });
        expect(response.body).not.toHaveProperty("correlationId");
      },
      structuredValidationIssuesShouldBeReturned() {
        assertProblem({
          status: 400,
          title: "Bad Request",
          detail: "Bad Request",
          errors: [{ path: ["email"], message: "Invalid email" }],
        });
      },
      theStartedResponseShouldBeCompleted() {
        expect(response.status).toBe(200);
        expect(response.text).toBe("partial response");
        expect(response.text).not.toContain(PRIVATE_ERROR_DETAIL);
      },
    },
  };
}

async function createTestingApplication() {
  const module = await Test.createTestingModule({
    imports: [ErrorScenariosModule],
  }).compile();
  const application = module.createNestApplication({ logger: false });
  onTestFinished(() => application.close());
  configureHttpApplication(application);
  await application.listen(0, "127.0.0.1");
  return application;
}

@Injectable()
class ErrorScenario {
  failure: unknown;
}

@Controller("errors")
class ErrorScenariosController {
  constructor(private readonly scenario: ErrorScenario) {}
  @Get("account")
  fail() {
    throw this.scenario.failure;
  }
  @Get("started")
  startedResponse(@Res() response: ExpressResponse) {
    response.type("text/plain");
    response.write("partial response");
    throw new Error(PRIVATE_ERROR_DETAIL);
  }
}

@Module({
  controllers: [ErrorScenariosController],
  providers: [
    ErrorScenario,
    { provide: APP_FILTER, useClass: ProblemDetailsFilter },
  ],
})
class ErrorScenariosModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(CorrelationIdMiddleware).forRoutes("*");
  }
}
