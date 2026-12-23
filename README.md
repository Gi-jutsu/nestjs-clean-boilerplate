<div align="center">
  <h1>NestJS - Clean Architecture Boilerplate</h1>

  <p>
    <a href="./README.md" target="_blank">
      <img alt="Version" src="https://img.shields.io/badge/version-0.0.1-blue.svg">
    </a>
    <a href="./LICENSE" target="_blank">
      <img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-green.svg" />
    </a>
  </p>
</div>

## 📝 Table of content

- 👋 [Introduction](#👋-introduction)
- 🚀 [Quick Start](#🚀-quick-start)
- 📖 [API Documentation](https://www.postman.com/lively-escape-319155/workspace/nestjs-clean-boilerplate)
- 📂 [Project Structure](#📂-project-structure)

## 👋 Introduction

Welcome to the NestJS Boilerplate. This project provides a solid foundation for building scalable and maintainable backend applications with NestJS, following the [Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html). It also integrates concepts from [Domain-Driven Design (DDD)](https://martinfowler.com/bliki/DomainDrivenDesign.html) to help organize your code around the core business logic.

Architecture rationale is recorded in the [ADRs](docs/adr/README.md); contribution
and agent conventions live in [AGENTS.md](AGENTS.md).

## 🚀 Quick Start

> [!IMPORTANT]
> Use Node.js 26 LTS (see `.nvmrc`), pnpm 12.30.1, and Docker with Compose.
> To run the backend locally, you need a PostgreSQL database with migrations applied.

### 1. Clone the project

```shell
git clone git@github.com:Gi-jutsu/nestjs-clean-boilerplate.git
cd nestjs-clean-boilerplate

# Install dependencies and create the local environment file
pnpm install --frozen-lockfile
cp .env.example .env
```

Set `POSTGRES_PASSWORD` in `.env` and use the same value in `DATABASE_URL`.
Generate a URL-safe value with:

```shell
node -p 'require("node:crypto").randomBytes(24).toString("hex")'
```

Set `BETTER_AUTH_SECRET` in `.env` to a separate random secret of at least 32
characters (use the same generation command above). Compose passes it to the API.

Existing database volumes retain their password; use that credential or rotate it
explicitly before changing these settings.

The example configuration uses PostgreSQL on `localhost:5432` and serves the API
at `http://127.0.0.1:8080`. `AUTH_COOKIE_SECURE=false` is for local HTTP; enable
secure cookies for HTTPS deployments and list frontend origins in
`AUTH_TRUSTED_ORIGINS`. Observe telemetry is disabled by default.

### 2. Bootstrap the PostgreSQL database

2.1. Start PostgreSQL using [docker-compose.yaml](docker-compose.yaml)

```shell
docker compose up database -d --wait
```

2.2. Generate the initial SQL migration for a new application

```shell
pnpm db:generate --name=initial

# Allocate a migration for the official outbox schema
pnpm db:generate --custom --name=outbox
pnpm exec nest-outbox sql --from 0 --statement-breakpoints
```

Copy the last command's SQL output into the custom migration file printed by
Drizzle. Review and commit the generated `drizzle/` files, then apply the migrations:

```shell
pnpm db:migrate
```

For an existing application, keep its migration history and run `pnpm db:migrate`
to apply pending migrations. When upgrading an existing application, generate the
outbox SQL from its deployed schema version (`--from <version>`). Application
startup does not apply migrations. The official package owns the `nest_outbox`
schema. For existing applications, reconcile legacy `outbox_messages` data before
accepting a generated migration that drops that table. Inject `Outbox` directly
from `@nestjs/outbox` in application services; no local publisher wrapper is needed.

Each bounded context owns one PostgreSQL namespace through `pgSchema(...)` in
its own `infrastructure/database/drizzle.schema.ts`. Identity tables live in
`identity_and_access`; the official outbox owns `nest_outbox`. The shared pool has
no table registry. New context schema files are discovered automatically by
`pnpm db:generate`. Integration fixtures explicitly prepare the schemas they use.
Keep table queries and foreign keys inside their context. Reserve `public`, `drizzle`, `pg_*` and
`nest_*` for PostgreSQL, migrations and official integrations.
Schemas prevent naming conflicts; enforce access restrictions with database roles
and grants when needed. The application never switches the pool's `search_path`.

For an existing database, choose the matching existing tables when Drizzle asks
whether the namespaced tables are new or moved. Review the migration: moving from
`public` should use `ALTER TABLE ... SET SCHEMA`, rather than dropping and
recreating tables. Apply the reviewed migration before starting the updated API.

Better Auth owns authentication routes, credentials and sessions through its
NestJS integration. Its Drizzle adapter uses only this context's four tables.

### 3. Start the API

You can run the backend either **locally** or **with Docker**.

#### Option A: Run locally (watch mode)

```shell
pnpm dev                 # TypeScript compilation, type checking and automatic reload
pnpm start:debug         # Watch mode with the Node inspector on localhost:9229
pnpm check               # Types, typed lint, dependency boundaries, formatting
pnpm test:changed origin/main  # Tests affected by changes since main
```

`pnpm build` uses TypeScript 7 for type checking and compilation, preserving
NestJS decorator metadata. Production builds omit source maps; development and
debug commands enable them explicitly. `pnpm start:prod` runs the compiled application.

#### Option B: Run with Docker

Prepare the database above first. Local development and Compose use the same
`.env`. Compose binds the API inside the container to `0.0.0.0` and derives its
`DATABASE_URL` from `POSTGRES_PASSWORD` with hostname `database`. Published ports
bind to localhost. Set `API_BASE_URL` to the public API origin and enable
`AUTH_COOKIE_SECURE` for HTTPS deployments.

```shell
docker compose up --build nestjs-clean-boilerplate -d
```

Compose declares readiness using Alpine’s built-in `wget`; deployments outside
Compose should configure their own HTTP probe against `/health-check`.

Application and compiler changes reuse the dependency layers; tests and documentation
are excluded from the build context. To refresh OS security patches between base
image updates while keeping the dependency cache:

```shell
docker buildx build --no-cache-filter release --load -t nestjs-clean-boilerplate:latest .
docker compose up --no-build nestjs-clean-boilerplate -d
```

## 📂 Project Structure

```text
📁 src/
├── 📁 api/
│   ├── 📁 use-cases/
│   │   └── 📁 health-check/               # Readiness endpoint, module and spec
│   ├── 📁 infrastructure/
│   │   ├── 📁 http/                       # Server setup and global HTTP policies
│   │   │   ├── 📁 filters/                # Problem-details responses
│   │   │   └── 📁 middlewares/            # Correlation IDs
│   │   └── 📁 observability/              # Optional NestJS Observe configuration
│   ├── 📄 application.module.ts           # Composition only
│   ├── 📄 environment.ts                  # Validated application configuration
│   └── 📄 bootstrap.ts
├── 📁 modules/
│   ├── 📁 identity-and-access/
│   │   ├── 📁 infrastructure/database/    # Context-owned Better Auth tables
│   │   ├── 📄 environment.ts              # Authentication settings and validation
│   │   └── 📄 identity-and-access.module.ts
│   └── 📁 shared-kernel/
│       ├── 📁 infrastructure/             # Shared database connection
│       └── 📄 shared-kernel.module.ts
├── 📁 packages/
│   └── 📁 domain-driven-design/           # Entities, aggregates, and domain events
└── 📄 main.ts
```

`api/` is the delivery and composition boundary: `use-cases/` contains API endpoints,
while `infrastructure/` contains server setup, filters, middleware and telemetry.
Business rules and business use cases belong to their bounded context in `modules/`.
