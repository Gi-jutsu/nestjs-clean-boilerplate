import { ApplicationModule } from "#api/application.module.js";
import {
  configureHttpApplication,
  createHttpApplicationOptions,
} from "#api/infrastructure/http/http-application.js";
import type { ApplicationEnvironment } from "#api/environment.js";
import { Logger } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";

export async function bootstrap() {
  await ConfigModule.envVariablesLoaded;
  const logger = new Logger("bootstrap");

  const application = await NestFactory.create(
    ApplicationModule,
    createHttpApplicationOptions(),
  );

  try {
    application.enableShutdownHooks();
    const config =
      application.get<ConfigService<ApplicationEnvironment, true>>(
        ConfigService,
      );
    configureHttpApplication(
      application,
      config.get("AUTH_TRUSTED_ORIGINS", { infer: true }),
    );
    const host = config.get("API_HTTP_HOST", { infer: true });
    const port = config.get("API_HTTP_PORT", { infer: true });
    await application.listen(port, host);
    logger.log(
      `API is running on ${config.get("API_BASE_URL", { infer: true })}`,
    );
    return application;
  } catch (error) {
    await application.close();
    throw error;
  }
}
