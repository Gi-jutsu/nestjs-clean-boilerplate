# Architecture decisions

These short records explain choices that are hard to recover from code alone.
They describe the implementation proposed in this PR and await human review.

| Record                                                               | Status   | Question                                                                            |
| -------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------- |
| [0001: Integration ownership](0001-integration-ownership.md)         | Proposed | Where does integration configuration belong, and when is a local adapter justified? |
| [0002: Context-owned persistence](0002-context-owned-persistence.md) | Proposed | How do contexts share PostgreSQL without sharing table ownership?                   |
| [0003: Native module resolution](0003-native-module-resolution.md)   | Proposed | How do source, tests and production resolve the same internal imports?              |

Read only the record relevant to a change. Operational commands and contribution
conventions live in [AGENTS.md](../../AGENTS.md); exact versions live in
[package.json](../../package.json).

Change a record while its proposal is under review. After acceptance, preserve
its reasoning and supersede it with a linked record when the decision changes.
Add a record for a consequential choice with real alternatives, not each file or
dependency update. Keep source links current when moving the relevant code.
