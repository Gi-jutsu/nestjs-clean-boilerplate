# 0001: Configure integrations in their owning boundary

Status: Proposed — implemented in this PR, awaiting human review.

## Context

Generic provider factories and local authentication/outbox implementations gave
this starter extra contracts to maintain before it had business behavior.
Moving all integrations into a shared kernel would hide their ownership instead.

## Decision

Keep authentication configuration in the identity context and let Better Auth
own its routes, credentials and sessions. Use the official Nest outbox directly.
The shared kernel owns common connections and outbox wiring; the API composes
contexts and owns delivery policies and readiness.

Prefer ordinary Nest modules, providers and injection tokens. A local adapter is
appropriate when an application contract needs translation or domain isolation;
wrapping an SDK solely to rename its methods is not a requirement.

Across contexts, expose application contracts through `contracts/` and compose
Nest modules through the root `<context>.module.ts`. Other context files stay
private, including type-only imports. The API environment schema may compose
root context `environment.ts` exports; shared connection infrastructure remains
shared. Add public contracts only for real consumers, without placeholder layers.

Dependency-cruiser enforces resolved-file boundaries and rejects production
imports of test code or devDependency runtime values. Explicit erased type imports
remain valid. Oxlint rejects computed `import()` targets and runtime module
loaders so these checks have statically resolvable dependencies. Both run in
`pnpm check`; rules capture context names rather than maintaining a context list.

## Alternatives and consequences

A shared integration registry centralizes setup but couples unrelated contexts.
Custom infrastructure offers control but makes this template responsible for
upstream lifecycle and correctness. Direct integration reduces that surface, at
the cost of coupling configuration to the maintained package APIs.

Provider factories, global tokens and conditional imports remain runtime wiring;
an import graph does not prove which providers are registered. Review the owning
module and exercise observable application behavior when changing that wiring.
Revisit when real business contracts require an adapter or an integration cannot
meet a demonstrated requirement.

## Code

- [Identity configuration](../../src/modules/identity-and-access/identity-and-access.module.ts)
- [Shared connections/outbox](../../src/modules/shared-kernel/shared-kernel.module.ts)
- [API composition](../../src/api/application.module.ts)
