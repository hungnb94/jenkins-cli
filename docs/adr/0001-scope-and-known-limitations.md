# Scope and known limitations (v0.1)

The CLI is intentionally small: read-only job/build views + a fire-and-forget build trigger.
This ADR records the four scope gaps we accepted for v0.1 and what unlocks v0.2.

## What v0.1 deliberately does NOT do

### 1. Build trigger does not fetch the CSRF crumb

If a Jenkins instance has CSRF protection enabled (default in Jenkins 2.x+), `POST /job/<path>/build`
returns **405 Method Not Allowed**. The CLI surfaces this with a friendly message asking the user
to use an API token (not password) or ask their admin to disable crumb. We do not auto-fetch a
crumb in v0.1 because the error is recoverable from the user's side in most setups.

**Unlocks v0.2:** call `/crumbIssuer/api/json` first, send `Jenkins-Crumb` header on the POST.

### 2. `build list` fetches all builds and slices in memory

Jenkins' `/job/<path>/api/json` returns the full build array. For jobs with 10k+ nightly builds
the response can be >5MB. We slice to `--limit` in JS instead of asking Jenkins to paginate.

**Unlocks v0.2:** use the `tree=builds[0:N+1]{...}` query parameter to ask Jenkins to slice.

### 3. `build trigger` does not accept parameters

Many production jobs (e.g. `deploy-prod`, `release-mobile`) require build parameters.
v0.1's trigger is fire-and-forget with no flags. Users must curl the REST API directly
when they need parameters.

**Unlocks v0.2:** add `--param KEY=VALUE` (repeatable) and switch to
`/job/<path>/buildWithParameters`.

### 4. `job list` is one-level, not recursive

`--folder team-a` returns direct children only. Walking a deep folder tree requires multiple
invocations. This was an explicit scope decision (grilling Q4 — option A) to keep the command
predictable and avoid 500-job dumps.

**Unlocks v0.3 (optional):** add `--recursive` and/or `--depth` flags.

## What we explicitly do NOT plan to add

- Pipeline / job configuration editing (use a Jenkins MCP server or REST API + JCasC).
- Plugin management, node management, agent management.
- Stop / delete / disable destructive ops — keep CLI safe.
- Multi-instance profile switching — use `auth logout` + `auth login` or env vars instead.
