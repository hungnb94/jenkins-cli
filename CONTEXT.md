# Jenkins CLI

Jenkins CLI is a terminal tool that lets a developer list Jenkins jobs, browse their build history,
read build console logs, and trigger new builds — without leaving the shell.

## Language

**Job**:
A unit of work configured in Jenkins. A Job has a name, a description, and a build history.
Jobs can be nested inside Folders.
_Avoid_: Task, Project, Pipeline (overloaded — pipeline is a job type, not a synonym)

**Folder**:
An organizational container for Jobs in Jenkins. Folders can nest inside other folders.
A user-facing job path is slash-separated (e.g. `team-a/backend/api-test`).
_Avoid_: Directory, Group

**Build**:
A single execution of a Job. Each build has a sequential build number (per-job), a status
(`SUCCESS` / `FAILURE` / `UNSTABLE` / `ABORTED` / `NOT_BUILT` / `IN_PROGRESS`), a duration, a
timestamp, and a console log. Builds are referenced as `<jobPath> <buildNumber>`.
_Avoid_: Run, Execution, Job (a build IS a job run, but a job is not a build)

**Queue**:
Jenkins' holding area for builds waiting for an available executor. `build trigger` returns
a queue URL; the build becomes a Build once an executor picks it up.
_Avoid_: Pending list, Backlog

**Trigger**:
The act of asking Jenkins to start a new build. In this CLI, the `build trigger` command POSTs
to `/job/<path>/build` and returns the queue URL (fire-and-forget).
_Avoid_: Start, Run, Execute (overloaded)

**Console log**:
The raw text output produced by a build as it runs. Retrieved via
`/job/<path>/<n>/logText/progressiveText`. The CLI tails, colorizes, and prints it.
_Avoid_: Log file, Output, Stdout (Jenkins interleaves stdout + stderr + plugin output)

**API token**:
A secret string issued by Jenkins for a user account (User → Configure → API Token). Used as
the password half of HTTP Basic Auth. Distinct from the user's login password.
_Avoid_: Password (this is a separate credential), Bearer token (Jenkins accepts Basic Auth,
not Bearer)

**Base URL**:
The root URL of a Jenkins instance (e.g. `https://ci.example.com` or
`https://ci.example.com/jenkins`). Configured once at `jenkins auth login` and stored in
`~/.config/jenkins-cli/config.json`. Every API request is prefixed with it.
_Avoid_: Endpoint, Server URL

**Job path**:
The user-friendly slash-separated form of a Jenkins job location. Maps to the Jenkins URL
segment `/job/<a>/job/<b>/job/<c>` (for a path `a/b/c`). Passed as `<jobPath>` to every
command that takes a job argument.
_Avoid_: Job name (a top-level job name is a job path with one segment)
