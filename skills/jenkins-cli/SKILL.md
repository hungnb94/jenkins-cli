---
name: jenkins-cli
description: >
  Complete guide for using the @hungnb94/jenkins-cli tool to view Jenkins jobs, builds, and
  trigger builds from the terminal. Use this skill whenever the user asks about: listing/viewing
  Jenkins jobs, browsing a folder/job tree, viewing build history, viewing build details, reading
  build console logs, triggering new builds, authenticating with a Jenkins instance, or any
  `jenkins` CLI command. Trigger on phrases like: "list jenkins jobs", "show last build",
  "trigger jenkins build", "jenkins console log", "CI failed", "view build status", "jenkins login",
  "jenkins auth", "jenkins build", "jenkins job", "jenkins cli". Make sure to use this skill
  whenever the user mentions Jenkins and terminal/CLI/command line, even if they don't explicitly
  ask for the jenkins-cli tool.
---

# @hungnb94/jenkins-cli

A CLI tool to view Jenkins jobs, builds, and trigger builds from the terminal. Requires Node.js ≥ 22.

[![npm version](https://img.shields.io/npm/v/@hungnb94/jenkins-cli.svg)](https://www.npmjs.com/package/@hungnb94/jenkins-cli)

## Install

```bash
npm install -g @hungnb94/jenkins-cli
```

## Authentication

### Login (interactive)
```bash
jenkins auth login
# prompts for Jenkins URL, username, and API token
```

### Login (non-interactive)
```bash
jenkins auth login \
  --url https://ci.example.com \
  --username alice \
  --token <api-token>
```

Get an API token at:
1. Open your Jenkins instance (e.g. https://ci.example.com)
2. Click your name (top-right) → Configure
3. Section "API Token" → "Add new Token" → name it → Generate
4. Copy the token immediately — it is only shown once

Required permissions on your user account:
- **Overall: Read**
- **Job: Read** (to list/view jobs and builds)
- **Job: Build** (to trigger builds)

### Other auth commands
```bash
jenkins auth whoami   # show current logged-in user
jenkins auth logout   # remove saved credentials
jenkins auth logout --yes  # skip confirmation
```

### CI / environment variables
```bash
JENKINS_URL=https://ci.example.com
JENKINS_USERNAME=alice
JENKINS_API_TOKEN=xxxxxxxx
```

All three env vars must be set together. Env vars take precedence over `~/.config/jenkins-cli/config.json`.

---

## Jobs

`jenkins job` commands are read-only.

### List jobs

```bash
jenkins job list                          # jobs at root
jenkins job list --folder team-a          # jobs under folder "team-a"
jenkins job list --folder team-a/backend  # jobs under nested folder
jenkins job list --limit 50               # default: 20
```

A job path is **slash-separated** (e.g. `team-a/backend/api-test`). It is the user-friendly form
of the Jenkins URL segment `/job/team-a/job/backend/job/api-test`.

### View a job

```bash
jenkins job view api-test
jenkins job view team-a/backend/api-test
```

Shows: name, display name, URL, buildable flag, queue status, last build number + status + when.

---

## Builds

### List builds

```bash
jenkins build list api-test
jenkins build list team-a/backend/api-test
jenkins build list api-test --limit 50   # default: 20
```

Shows: build number, status, when, duration, who started.

### View a build

```bash
jenkins build view api-test 42
```

Shows: number, status, duration, when, who started, URL.

### Print console log

```bash
jenkins build log api-test 42             # default: last 200 lines, colorized
jenkins build log api-test 42 --tail 500  # last 500 lines
jenkins build log api-test 42 --tail 0    # full log (no tail)
```

Lines containing `ERROR`, `WARN`, `BUILD FAILURE`, `BUILD SUCCESS`, `BUILD UNSTABLE`, `FATAL`,
`FAILED`, `Exception:`, or `Caused by:` are highlighted with terminal colors.

### Trigger a build

```bash
jenkins build trigger api-test
jenkins build trigger team-a/backend/api-test
```

Fire-and-forget: enqueues the build and prints the queue URL. To find the new build number,
run `jenkins build list <jobPath>` shortly after.

---

## Tips

- Use slash-separated paths everywhere a command asks for `<jobPath>`. The path is the same as
  the Jenkins URL with `/job/` removed and slashes between segments.
- Credentials are stored at `~/.config/jenkins-cli/config.json` with `600` permissions.
- For CI, set `JENKINS_URL` + `JENKINS_USERNAME` + `JENKINS_API_TOKEN` — all three are required.
- The CLI is read-mostly. The only write command is `build trigger`. Everything else (`job view`,
  `build view`, `build log`) is safe to run anywhere.
