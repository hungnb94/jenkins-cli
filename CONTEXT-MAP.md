# Context Map

## Contexts

- [Jenkins CLI](./CONTEXT.md) — terminal tool for viewing Jenkins jobs, builds, and console logs
  and triggering new builds.

## Relationships

This repo has a **single context** today. The `jenkins-cli` is the only domain.

If/when the repo grows (e.g. a separate `mcp-server/` subpackage for Jenkins, or a Slack bot
built on top of the CLI), each new subpackage will get its own `CONTEXT.md` and an entry here
describing how it relates to `jenkins-cli` (likely: shares the `Jenkins API client` and the
`Credentials` type from `src/auth/config.ts`).

## Cross-context rules

- `src/api/`, `src/auth/`, and `src/job/` are the shared core. If a new context needs to talk
  to Jenkins, it imports from these — it does not re-implement HTTP/auth.
- The CLI entry point (`src/index.ts`) is the only place that wires `commander` commands.
  A future context (e.g. MCP server) must not import `commander` or `src/commands/**`.
