import {
  isObserveEnabled,
  ObserveInstrument,
} from "#api/infrastructure/observability/observe.configuration.js";
import {
  ConsoleLogger,
  StandardSchemaValidationPipe,
  type INestApplication,
  type NestApplicationOptions,
} from "@nestjs/common";

export function createHttpApplicationOptions(): NestApplicationOptions {
  return {
    bodyParser: false,
    logger: new ConsoleLogger({ json: true }),
    ...(isObserveEnabled() && ObserveInstrument
      ? { instrument: ObserveInstrument }
      : {}),
  };
}

export function configureHttpApplication(
  application: INestApplication,
  trustedOrigins: string[] = [],
) {
  application.useSecurityHeaders();
  application.enableCors({ origin: trustedOrigins, credentials: true });
  application.enableCsrfProtection({ trustedOrigins });
  application.useGlobalPipes(new StandardSchemaValidationPipe());
}
