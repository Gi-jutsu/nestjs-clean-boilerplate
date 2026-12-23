import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { fromDrizzle, PostgresOutboxStore } from "@nestjs/outbox/postgres";
import { pushSchema } from "drizzle-kit/api";
import { drizzle } from "drizzle-orm/node-postgres";
import * as identitySchema from "#modules/identity-and-access/infrastructure/database/drizzle.schema.js";
import pg from "pg";

export async function bootstrapPostgresSqlContainer() {
  const container = await new PostgreSqlContainer("postgres:17-alpine").start();
  process.env.DATABASE_URL = container.getConnectionUri();
  try {
    await preparePostgresSqlDatabase(container.getConnectionUri());
  } catch (error) {
    await container.stop();
    throw error;
  }
  return container;
}

export async function preparePostgresSqlDatabase(connectionString: string) {
  const client = new pg.Client({ connectionString });
  try {
    await client.connect();
    const database = drizzle(client);
    const preparation = await pushSchema(identitySchema, database, [
      identitySchema.identityAndAccessSchema.schemaName,
    ]);
    if (preparation.hasDataLoss || preparation.warnings.length > 0) {
      throw new Error("Refusing destructive changes to the test database.");
    }
    await preparation.apply();
    await new PostgresOutboxStore({
      executor: fromDrizzle(database),
      migrate: false,
    }).migrate();
  } finally {
    await client.end();
  }
}
