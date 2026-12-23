# Agent guide

This is a NestJS boilerplate with context-owned persistence and maintained integrations. Prefer Node, TypeScript, pnpm and framework capabilities over wrappers, extra tooling or empty architecture layers. Keep configuration at the root.

## Find the owner first

- `src/api/`: application composition and startup. Endpoints belong in `use-cases/<feature>`; HTTP policies, filters, middleware and telemetry belong in `infrastructure/`. API infrastructure must not depend on endpoints or startup composition.
- `src/modules/<context>/`: the context's application policies and integration configuration. Add domain/use-case layers when real business behavior needs them. Contexts never import `#api`. Other contexts use its root `<context>.module.ts` or explicit `contracts/`; all other files are private. Create contracts only when needed. The API environment schema alone may compose root context `environment.ts` exports.
- `src/modules/shared-kernel/`: the shared connection and official outbox wiring. No context table registry, authentication implementation or health endpoint.
- `src/packages/domain-driven-design/`: framework-independent starter primitives. Keep NestJS, persistence, authentication and application imports out.
- `specs/`: integration lifecycle and explicit database preparation. Each actual spec stays beside its source file.

Internal `#api`, `#modules` and `#packages` imports use native `package.json#imports`: the `types` condition resolves source for TypeScript, `development` resolves source for Vitest, `module` resolves source for Oxlint, and Node normally resolves compiled output. Use `./` within a directory and native imports across parent directories. Do not introduce another alias registry or rewrite plugin.

Read the relevant [architecture decision](docs/adr/README.md) when changing integration ownership, database boundaries or module resolution. ADRs explain the reasoning; live source and package versions establish current behavior.

## Working on a change

1. Read the owning source, its colocated spec, callers and Nest provider/module configuration before editing. Check `git status` and preserve unrelated work.
2. For dependency APIs, inspect the pinned package's installed types and matching primary documentation. Prefer its maintained integration over reproducing its behavior locally.
3. Keep changes within the owner. Trace consumers when changing an exported contract, schema, shared HTTP policy or environment setting. Nest factories, tokens and conditional module imports need source inspection; an import graph alone does not establish runtime wiring.
4. Use focused tests during iteration, then validate the completed change with the commands below. Report what actually ran, failures and remaining limitations; do not infer success from a graph, cache hit or an earlier run.
5. Parallel agents use separate checkouts and writable dependencies/build/test outputs. Integrate source changes before coordinating a single dependency update or migration generation. Do not share writable `node_modules`, `build`, coverage or Vitest caches.

Optional code graphs and MCP tools assist navigation. Keep their setup in the developer environment and indexes checkout-local; verify freshness against uncommitted changes. They are not required for application build, tests or CI. This template keeps one source of agent instructions here.

## Validation

```sh
pnpm install --frozen-lockfile
pnpm check                     # Strict types, typed lint, dependency boundaries, formatting
pnpm lint:agent src/           # Compact diagnostics for agent iteration
pnpm architecture             # Resolved imports and production dependency checks
pnpm test:changed origin/main  # Focused feedback, not the final CI gate
pnpm test                      # Full suite; PostgreSQL Testcontainers by default
pnpm build                     # Clean, type-check and emit production JavaScript
```

`pnpm test:unit` needs no database. Integration tests keep `@testcontainers/postgresql`; its Testcontainers dependency starts/stops a disposable database. `TEST_DATABASE_URL` is an explicit alternative for a disposable test database, never an application database.

Dependency/compiler/test settings, schema deletions/renames, fixtures and startup/composition changes require broader validation. Keep affected selection conservative; CI runs the full suite and fresh audits. Cache dependencies and build layers, not a previous passing test result.

Production code must not import specs, integration fixtures or runtime values from devDependencies; explicit erased type imports remain allowed. Test code may use devDependencies. Declare imported packages directly in the manifest.

Complexity/nesting/parameter limits apply to functions; production line limits exclude test DSLs and declarative database schemas. Prefer cohesive code over splitting functions solely to satisfy a metric. Use quoted string literals for `import()`; computed imports and runtime module loaders bypass static dependency checks and are rejected. Dependency-cruiser checks resolved files, context privacy and production dependencies through `pnpm check`; Oxlint provides focused typed feedback. Dynamic Nest wiring still requires source review.

## Test and persistence contracts

- One source file per colocated, same-basename spec (`foo.ts` → `foo.spec.ts` or `foo.integration.spec.ts`). Avoid cross-feature scenario files.
- Name the unit in `describe` and the observable behavior in `it("should ...")`. Scenario bodies only create their local system and call `system.given`, `system.when` and `system.then`. Put framework startup, HTTP/SQL calls, fixtures, mocks and assertions in local `createSystemUnderTest` helpers below the scenarios; no shared DSL framework.
- Test application policies and mappings through real use cases. Do not retest dependency persistence/retries/transactions or invent business fixtures and getter/event-buffer/UUID tests to cover unused starter primitives.
- Each context defines its own PostgreSQL `pgSchema` and tables in `infrastructure/database/drizzle.schema.ts`. Use table objects and context-local foreign keys; do not switch a pooled connection's `search_path` or add a shared table registry. Cross-context access belongs behind application contracts; database authorization additionally needs roles/grants.
- Review generated migrations before applying them. Keep existing migration history and reconcile legacy data before any drop. Application startup does not apply migrations.
