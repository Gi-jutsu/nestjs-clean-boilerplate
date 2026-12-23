import { bootstrap } from "#api/bootstrap.js";
import { Logger } from "@nestjs/common";

bootstrap().catch((error: unknown) => {
  new Logger("bootstrap").error(error);
  process.exitCode = 1;
});
