# 0002: Share the connection, keep context schemas separate

Status: Proposed — implemented in this PR, awaiting human review.

## Context

A shared PostgreSQL pool is sufficient for this starter. A shared table registry
would make adding a context require edits to unrelated infrastructure, while
unqualified table names can collide as contexts grow.

## Decision

Each context owns a `pgSchema` and its tables in
`infrastructure/database/drizzle.schema.ts`. Identity owns `identity_and_access`;
the official outbox owns `nest_outbox`. The shared connection has no context table
registry. Use table objects and context-local foreign keys; do not switch a
pooled connection's `search_path` to select a context.

Namespaces express ownership and avoid naming collisions. They do not establish
access authorization; stronger isolation needs database roles/grants. Use an
application contract for cross-context access.

## Alternatives and consequences

One public schema is simpler initially but loses the ownership boundary. A
registry centralizes discovery but introduces a coordination point. Separate
databases/roles can provide stronger isolation but add operational overhead.

Drizzle migration generation discovers context schema files. Outbox migrations
use the maintained package’s SQL in a reviewed custom migration. Disposable
integration fixtures explicitly prepare the schemas they use. Application startup does not
apply migrations. Existing deployments need reviewed SQL and preserved history;
namespace moves must preserve data rather than drop/recreate tables. Reconcile
legacy outbox data before any drop.

Revisit when an actual isolation, scaling or transaction requirement justifies a
separate connection or database; namespace separation alone does not solve those
requirements.

## Code

- [Identity tables](../../src/modules/identity-and-access/infrastructure/database/drizzle.schema.ts)
- [Shared pool](../../src/modules/shared-kernel/infrastructure/database/shared-kernel-database.module.ts)
- [Migration discovery](../../drizzle.config.ts)
- [Disposable test preparation](../../specs/bootstrap-postgres-sql-database.util.ts)
- [Migration workflow](../../README.md#2-bootstrap-the-postgresql-database)
