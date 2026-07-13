# @hungnb94/jenkins-cli

Jenkins CLI tool for viewing jobs, builds, and triggering builds from the terminal. Requires Node.js ≥ 22.

[![npm version](https://img.shields.io/npm/v/@hungnb94/jenkins-cli.svg)](https://www.npmjs.com/package/@hungnb94/jenkins-cli)

## Prerequisites

- Node.js ≥ 22
- A Jenkins instance (any 2.x version that exposes the REST API)
- A Jenkins user account with an API token

## Installation

### From npm (recommended)

```bash
npm install -g @hungnb94/jenkins-cli
```

### From source

```bash
git clone https://github.com/hungnb94/jenkins-cli.git
cd jenkins-cli
yarn install
yarn build
yarn link
```

## Authentication

### Login

```console
$ jenkins auth login

ℹ  You need an API token from Jenkins before continuing.

   Steps to create a token:
     1. Open your Jenkins instance (e.g. https://ci.example.com)
     2. Click your name (top-right) → Configure
     3. Section "API Token" → "Add new Token" → name it → Generate
     4. Copy the token immediately — it is only shown once

   Minimum required permissions on your user account:
     ✓ Overall: Read
     ✓ Job: Read    (to list/view jobs and builds)
     ✓ Job: Build   (to trigger builds)

? Jenkins URL (e.g. https://ci.example.com): https://ci.example.com
? Username: alice
? API token: **********************

  Verifying credentials...
✓ Verified — welcome Alice
✓ Credentials saved to ~/.config/jenkins-cli/config.json
```

Non-interactive:

```console
$ jenkins auth login --url https://ci.example.com --username alice --token <api-token>

  Verifying credentials...
✓ Verified — welcome Alice
✓ Credentials saved to ~/.config/jenkins-cli/config.json
```

Options:
- `--url <url>` — Jenkins base URL (non-interactive; must be used with `--username` and `--token`)
- `--username <username>` — Jenkins username (non-interactive)
- `--token <token>` — Jenkins API token (non-interactive)
- `-y, --yes` — Overwrite existing credentials without prompting

### Logout

```console
$ jenkins auth logout

? Remove saved credentials? (y/N) y
✓ Removed ~/.config/jenkins-cli/config.json
```

Options:
- `-y, --yes` — Skip confirmation prompt

### Whoami

```console
$ jenkins auth whoami

  Username:   alice
  Full name:  Alice Anderson
  URL:        https://ci.example.com/user/alice
```

## Jobs

`jenkins job` commands are read-only. A job path is slash-separated (e.g. `team-a/backend/api-test`)
which is the user-friendly form of the Jenkins URL `/job/team-a/job/backend/job/api-test`.

### List

```console
$ jenkins job list
$ jenkins job list --folder team-a
$ jenkins job list --folder team-a/backend
$ jenkins job list --limit 50
```

Options:
- `--folder <path>` — Folder path, slash-separated (default: root)
- `--limit <n>` — Number of jobs to show (default: `20`)

### View

```console
$ jenkins job view api-test
$ jenkins job view team-a/backend/api-test
```

Shows job details: name, display name, URL, buildable, last build number + status + when, description.

## Builds

### List

```console
$ jenkins build list api-test
$ jenkins build list team-a/backend/api-test
$ jenkins build list api-test --limit 50
```

Options:
- `--limit <n>` — Number of builds to show (default: `20`)

### View

```console
$ jenkins build view api-test 42
```

Shows: number, status, duration, when, who started, URL.

### Log

```console
$ jenkins build log api-test 42
$ jenkins build log api-test 42 --tail 500
$ jenkins build log api-test 42 --tail 0    # full log
```

Options:
- `--tail <n>` — Number of lines from end of log (default: `200`; use `0` for full log)

Lines containing `ERROR`, `WARN`, `BUILD FAILURE`, `BUILD SUCCESS`, `BUILD UNSTABLE`, `FATAL`,
`Exception:`, or `Caused by:` are highlighted with terminal colors.

### Trigger

```console
$ jenkins build trigger api-test
$ jenkins build trigger team-a/backend/api-test
```

Fire-and-forget: enqueues the build and prints the queue URL. Use `jenkins build list <jobPath>`
to find the new build number.

## Agent Skill

### Install the skill

```bash
npx skills add hungnb94/jenkins-cli --skill jenkins-cli
```
or
```bash
npx skills add https://github.com/hungnb94/jenkins-cli --skill jenkins-cli
```

## Configuration

Credentials are saved to `~/.config/jenkins-cli/config.json` with permissions `600`:

```json
{
  "baseUrl": "https://ci.example.com",
  "username": "alice",
  "apiToken": "xxxxxxxxxxxx"
}
```

For CI environments, set environment variables to skip the config file:

```console
JENKINS_URL=https://ci.example.com
JENKINS_USERNAME=alice
JENKINS_API_TOKEN=your-token
```

All three environment variables must be set together. Environment variables take precedence over
the config file.
