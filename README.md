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

## 🚀 Quick Start

> [!IMPORTANT]
> Use Node.js LTS (see `.nvmrc`), pnpm 11.22.0, and Docker with Compose.
> To run the backend locally, you need a PostgreSQL database with migrations applied.

### 1. Clone the project

```shell
git clone git@github.com:Gi-jutsu/nestjs-clean-boilerplate.git
cd nestjs-clean-boilerplate

# Install dependencies and create the local environment file
pnpm install --frozen-lockfile
cp .env.example .env
```

Set `JWT_SECRET` in `.env`. The example configuration uses PostgreSQL on
`localhost:5432` and serves the API at `http://127.0.0.1:8080`.

### 2. Bootstrap the PostgreSQL database

2.1. Start PostgreSQL using [docker-compose.yaml](docker-compose.yaml)

```shell
docker compose up database -d --wait
```

2.2. Generate the initial SQL migration for a new application

```shell
pnpm db:generate --name=initial
```

Review and commit the generated `drizzle/` files, then apply the migration:

```shell
pnpm db:migrate
```

For an existing application, keep its migration history and run `pnpm db:migrate`
to apply pending migrations.

### 3. Start the API

You can run the backend either **locally** or **with Docker**.

#### Option A: Run locally (watch mode)

```shell
pnpm dev
```

#### Option B: Run with Docker

Prepare the database above first. The API container uses `.env.docker`, where
`DATABASE_URL` connects to the Compose hostname `database`. Set `JWT_SECRET` in
that file before starting the API.

```shell
docker compose up --build nestjs-clean-boilerplate -d
```

## 📂 Project Structure

```text
📁 src/
├── 📁 api/
│   ├── 📁 interceptors/                   # HTTP logging and error mapping
│   ├── 📁 middlewares/                    # Correlation IDs
│   ├── 📄 application.module.ts
│   └── 📄 bootstrap.ts
├── 📁 modules/
│   ├── 📁 identity-and-access/
│   │   ├── 📁 infrastructure/             # Better Auth configuration and database schema
│   │   └── 📄 identity-and-access.module.ts
│   └── 📁 shared-kernel/
│       ├── 📁 infrastructure/             # Shared database registration and decorators
│       ├── 📁 ports/                      # Application runtime contract
│       ├── 📁 use-cases/                  # Health check
│       └── 📄 shared-kernel.module.ts
├── 📁 packages/
│   ├── 📁 branded-types/                  # Branded TypeScript types
│   ├── 📁 domain-driven-design/           # Entities, aggregates, and domain events
│   ├── 📁 nest-provider-factory/          # Typed NestJS providers for plain classes
│   └── 📁 outbox/                         # Transactional event persistence and processing
└── 📄 main.ts
```
