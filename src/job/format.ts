import chalk from 'chalk'
import type { Job, Build } from './types.js'

const STATUS_GLYPH: Record<string, string> = {
  SUCCESS: chalk.green('✓'),
  FAILURE: chalk.red('✗'),
  UNSTABLE: chalk.yellow('⚠'),
  ABORTED: chalk.gray('⊘'),
  IN_PROGRESS: chalk.cyan('⋯'),
  NOT_BUILT: chalk.gray('·'),
  UNKNOWN: chalk.gray('?'),
}

const STATUS_LABEL: Record<string, (s: string) => string> = {
  SUCCESS: chalk.green,
  FAILURE: chalk.red,
  UNSTABLE: chalk.yellow,
  ABORTED: chalk.gray,
  IN_PROGRESS: chalk.cyan,
  NOT_BUILT: chalk.gray,
  UNKNOWN: chalk.gray,
}

export function statusGlyph(status: Job['lastBuildStatus']): string {
  if (!status) return chalk.gray('-')
  return STATUS_GLYPH[status] ?? chalk.gray('?')
}

export function statusLabel(status: Job['lastBuildStatus'] | Build['result'] | null): string {
  if (!status) return chalk.gray('-')
  const fn = STATUS_LABEL[status]
  return fn ? fn(status) : chalk.gray(status)
}

function pad(s: string, width: number): string {
  // strip ANSI for measuring
  // eslint-disable-next-line no-control-regex
  const plain = s.replace(/\x1b\[[0-9;]*m/g, '')
  if (plain.length >= width) return s
  return s + ' '.repeat(width - plain.length)
}

export function formatTimestamp(epochMs: number | null): string {
  if (!epochMs) return '-'
  const d = new Date(epochMs)
  // YYYY-MM-DD HH:MM (local)
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mi = String(d.getMinutes()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}`
}

export function formatDuration(ms: number | null): string {
  if (ms === null || ms === undefined) return '-'
  if (ms < 1000) return `${ms}ms`
  const sec = Math.floor(ms / 1000)
  if (sec < 60) return `${sec}s`
  const min = Math.floor(sec / 60)
  const remSec = sec % 60
  return `${min}m ${remSec}s`
}

export function formatJobList(jobs: Job[]): string {
  if (jobs.length === 0) return chalk.dim('(no jobs found)')
  // Compute column widths
  const nameCol = Math.max(3, ...jobs.map((j) => j.fullName.length))
  const numCol = Math.max(5, ...jobs.map((j) => String(j.lastBuildNumber ?? '-').length))
  const statusCol = Math.max(8, ...jobs.map((j) => (j.lastBuildStatus ?? '-').length))
  const header = `${pad(chalk.bold('JOB'), nameCol)}  ${pad(chalk.bold('#BUILD'), numCol)}  ${pad(chalk.bold('STATUS'), statusCol)}  ${chalk.bold('UPDATED')}`
  const rows = jobs.map((j) => {
    return `${pad(j.fullName, nameCol)}  ${pad(String(j.lastBuildNumber ?? '-'), numCol)}  ${pad(statusLabel(j.lastBuildStatus), statusCol)}  ${formatTimestamp(j.lastBuildTimestamp)}`
  })
  return [header, ...rows].join('\n')
}

export function formatJobView(job: Job): string {
  const lines: string[] = []
  lines.push(chalk.bold('Name:        ') + job.fullName)
  lines.push(chalk.bold('Display:     ') + job.displayName)
  lines.push(chalk.bold('URL:         ') + job.url)
  lines.push(chalk.bold('Buildable:   ') + (job.buildable ? chalk.green('yes') : chalk.gray('no')))
  lines.push(chalk.bold('In queue:    ') + (job.inQueue ? chalk.yellow('yes') : chalk.gray('no')))
  lines.push(chalk.bold('Last build:  ') + (job.lastBuildNumber !== null ? `#${job.lastBuildNumber}` : '-') + '  ' + statusLabel(job.lastBuildStatus))
  lines.push(chalk.bold('When:        ') + formatTimestamp(job.lastBuildTimestamp))
  if (job.description && job.description.trim().length > 0) {
    lines.push('')
    lines.push(chalk.dim(job.description))
  }
  return lines.join('\n')
}

export function formatBuildList(builds: Build[]): string {
  if (builds.length === 0) return chalk.dim('(no builds found)')
  const numCol = Math.max(3, ...builds.map((b) => String(b.number).length))
  const statusCol = Math.max(8, ...builds.map((b) => (b.result ?? (b.building ? 'IN_PROGRESS' : '-')).length))
  const whenCol = 16
  const header = `${pad(chalk.bold('#'), numCol)}  ${pad(chalk.bold('STATUS'), statusCol)}  ${pad(chalk.bold('WHEN'), whenCol)}  ${chalk.bold('DURATION')}  ${chalk.bold('WHO')}`
  const rows = builds.map((b) => {
    const status = b.building ? 'IN_PROGRESS' : (b.result ?? '-')
    return `${pad('#' + String(b.number), numCol)}  ${pad(statusLabel(status as Build['result']), statusCol)}  ${pad(formatTimestamp(b.timestamp), whenCol)}  ${pad(formatDuration(b.duration), 9)}  ${b.whoStarted ?? chalk.dim('-')}`
  })
  return [header, ...rows].join('\n')
}

export function formatBuildView(build: Build): string {
  const lines: string[] = []
  lines.push(chalk.bold('Build:       ') + build.fullDisplayName)
  lines.push(chalk.bold('Number:      ') + '#' + build.number)
  lines.push(chalk.bold('Status:      ') + statusLabel(build.building ? 'IN_PROGRESS' : build.result))
  lines.push(chalk.bold('Duration:    ') + formatDuration(build.duration))
  lines.push(chalk.bold('When:        ') + formatTimestamp(build.timestamp))
  lines.push(chalk.bold('Who:         ') + (build.whoStarted ?? chalk.dim('-')))
  lines.push(chalk.bold('URL:         ') + build.url)
  return lines.join('\n')
}

/**
 * Colorize a console log line. Recognizes common markers: ERROR, FAILURE/FAILED, FATAL, WARNING,
 * BUILD FAILURE, BUILD SUCCESS, BUILD UNSTABLE, ABORTED, Caused by, Exception, etc.
 * Returns the original line if no marker is matched.
 */
export function colorizeLogLine(line: string): string {
  // Order matters: check the most specific markers first.
  if (/(^|\s)BUILD FAILURE(\s|$)/.test(line)) return chalk.red.bold(line)
  if (/(^|\s)BUILD SUCCESS(\s|$)/.test(line)) return chalk.green.bold(line)
  if (/(^|\s)BUILD UNSTABLE(\s|$)/.test(line)) return chalk.yellow.bold(line)
  if (/(^|\s)BUILD ABORTED(\s|$)/.test(line)) return chalk.gray(line)

  if (/(^|\s)FATAL(\s|:|$)/.test(line)) return chalk.red.bold(line)
  if (/(^|\s)ERROR(\s|:|$)/.test(line)) return chalk.red(line)
  if (/(^|\s)(WARN|WARNING)(\s|:|$)/.test(line)) return chalk.yellow(line)
  if (/(^|\s)FAIL(ED|URE)?(\s|:|$)/.test(line)) return chalk.red(line)
  if (/(^|\s)Caused by:/.test(line)) return chalk.red(line)
  if (/Exception:/.test(line)) return chalk.red(line)

  return line
}

/**
 * Apply tail to a log (last N lines) and colorize each line.
 */
export function tailAndColorize(log: string, tail: number | null): string {
  const lines = log.split(/\r?\n/)
  const sliced = tail !== null && lines.length > tail ? lines.slice(-tail) : lines
  return sliced.map(colorizeLogLine).join('\n')
}
