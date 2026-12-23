# 0003: Compile ESM and use native package imports

Status: Proposed — implemented in this PR, awaiting human review.

## Context

Nest's legacy decorators need compilation and runtime metadata; Node's type
stripping alone cannot run this application. Keeping separate compiler, test and
type-checker alias registries creates resolution drift.

## Decision

TypeScript checks and emits production ESM. Internal `#api`, `#modules` and
`#packages` imports are defined once in `package.json#imports`, with explicit
`.js` specifiers. The `types` condition resolves source for type checking, `development` for
Vitest, and `module` for Oxlint’s import graph before a production build. Node’s
normal runtime conditions resolve compiled files under `build/`.

Do not add `tsconfig.paths` or an alias-rewriting plugin for these imports.
Production runs the compiled output with plain Node.

## Alternatives and consequences

Relative imports need no map but become cumbersome across directories. A
transpiler plus alias rewriting works but adds another configuration and watcher.
Native imports let TypeScript handle compilation/watch and Vite handle test
transforms with fewer tools.

The runtime image must include `package.json` and the compiled directory layout.
Type checking and tests alone do not prove production resolution; build and run
the compiled application after changing mappings. Vite's decorator transform is
syntax-based; test framework assembly when changing provider constructors.

Revisit for a demonstrated unsupported language feature, packaging boundary or
measured build constraint. Exact compiler/tool versions belong in the manifest,
not this record.

## Code

- [Import map and commands](../../package.json)
- [Production compilation](../../tsconfig.build.json)
- [Test projects](../../vitest.config.ts)
- [Runtime image](../../Dockerfile)
