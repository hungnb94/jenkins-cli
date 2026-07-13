# AGENTS.md

This file tells AI coding agents (Hermes, Claude Code, Codex, etc.) how to use the
`@hungnb94/jenkins-cli` tool when the user is working with Jenkins from the terminal.

## When to load the skill

**Always load the `jenkins-cli` skill** when the user asks about Jenkins from the terminal.
Trigger phrases include (non-exhaustive):

- "list jenkins jobs", "show jobs", "view job", "jenkins folder"
- "show last build", "build status", "build history", "view build"
- "jenkins console log", "show log", "CI failed", "tail build log"
- "trigger build", "run jenkins job", "kick off build", "jenkins build now"
- "jenkins auth", "jenkins login", "jenkins credentials"
- Any mention of `jenkins` + (terminal / cli / command line / shell)

The skill lives at `skills/jenkins-cli/SKILL.md` and is published via
`npx skills add hungnb94/jenkins-cli --skill jenkins-cli`.

## Tool selection — when to use this CLI vs. an MCP server vs. raw API

| User wants... | Use |
|---|---|
| Quick read of a few jobs / builds / logs from terminal | **`jenkins` CLI** (this tool) |
| Bulk operations across many jobs (CI scripts, ops) | `jenkins` CLI + `jq` |
| Real-time watching, advanced Jenkins DSL | Jenkins MCP server or REST API |
| Pipeline editing, configuration as code | Jenkins MCP server, or `jenkins-jobs` + JCasC |

The `jenkins` CLI is **read-mostly** — it views jobs/builds/logs and triggers builds.
For configuration edits, plugin management, or node management, use the Jenkins MCP server
or REST API directly.

## Default workflows

### 1. "Show me what's failing in CI"

```bash
# Find last build status
jenkins job list --folder <team>                      # step 1
jenkins build view <jobPath>                          # step 2: see last result
jenkins build log <jobPath> <buildNumber> --tail 100  # step 3: read the tail
```

If `--tail 100` is not enough, use `--tail 500` or `--tail 0` for the full log.

### 2. "Run a Jenkins build"

```bash
jenkins build trigger <jobPath>
# Find the new build number:
jenkins build list <jobPath> --limit 3
# Then read the log if you need to watch it:
jenkins build log <jobPath> <buildNumber> --tail 200
```

Note: `build trigger` is **fire-and-forget** — it does not wait for the build to finish.
If you need to wait, poll `jenkins build view <jobPath> <buildNumber>` every 10s and check
the `Status` field until it is no longer `IN_PROGRESS`.

### 3. "Get the URL of a specific build"

```bash
jenkins build view <jobPath> <buildNumber>
# Look for the "URL:" line in the output.
```

### 4. "Switch between Jenkins instances"

Each user account has one saved Jenkins instance. To switch:

```bash
jenkins auth logout --yes
jenkins auth login --url https://other-jenkins.example.com --username <u> --token <t>
```

Or use env vars in CI:

```bash
export JENKINS_URL=https://other-jenkins.example.com
export JENKINS_USERNAME=<u>
export JENKINS_API_TOKEN=<t>
```

## Job path syntax — read this carefully

Jenkins URLs nest jobs with `/job/` segments: `/job/team-a/job/backend/job/api-test`.
**The CLI uses a slash-separated path** as the user-facing form: `team-a/backend/api-test`.

| Jenkins URL | CLI `<jobPath>` |
|---|---|
| `/job/api-test/` | `api-test` |
| `/job/team-a/job/backend/` | `team-a/backend` |
| `/job/team-a/job/backend/job/api-test/` | `team-a/backend/api-test` |

If the user pastes a full Jenkins URL, strip `/job/` and replace with `/`:

- `https://ci.example.com/job/team-a/job/backend/job/api-test/` → `team-a/backend/api-test`

Never pass the raw URL to a `jenkins` command — it will not work.

## Important constraints

- **`build trigger` is the only write command.** It does not support build parameters. If the
  user needs to pass parameters, use the Jenkins REST API directly with `curl` or a custom
  script. (Tracked in `docs/adr/0001-scope-and-known-limitations.md` — v0.2 will add
  `--param KEY=VALUE`.)
- **No `--wait` flag.** Polling with `build view` is the canonical way to wait.
- **No destructive ops.** Stopping, deleting, or disabling jobs is not supported in v0.1.
- **Job path cannot contain `?`, `#`, or `..`.** These are rejected by the CLI.

## Common error patterns the agent should handle

| Error | Cause | Fix |
|---|---|---|
| `Not logged in` | No saved credentials | Run `jenkins auth login` |
| `401 Unauthorized` | Token expired or wrong | Re-run `jenkins auth login` |
| `403 Forbidden` | User lacks permission | Ask admin for Job:Read / Job:Build |
| `404 Not Found` | Wrong job path or job doesn't exist | Check path with `jenkins job list --folder <parent>` |
| `405 Method Not Allowed` | CSRF protection on `build trigger` | Use an API token (not password), or ask admin to disable crumb for this user. Tracked for v0.2 in `docs/adr/0001-scope-and-known-limitations.md`. |
| `Connection failed` | Wrong `--url` or no network | Verify URL in browser, check `JENKINS_URL` env var |

## Source of truth

- **Skill (for command reference):** `skills/jenkins-cli/SKILL.md`
- **Domain glossary:** `CONTEXT.md`
- **Context map:** `CONTEXT-MAP.md`
- **CLI source:** `src/`
- **Tests:** `tests/`

When in doubt, prefer running the CLI over guessing. The CLI is the source of truth for what
Jenkins is exposing.
