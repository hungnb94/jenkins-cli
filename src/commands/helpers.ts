import chalk from 'chalk'
import ora from 'ora'
import { getCredentials } from '../auth/index.js'

export function requireAuth(): void {
  if (!getCredentials()) {
    console.error(chalk.red('✗') + ' Not logged in. Run: ' + chalk.cyan('jenkins auth login'))
    process.exit(1)
  }
}

/**
 * Validate a user-provided job path.
 * Returns the trimmed path. Throws on empty / invalid input.
 */
export function parseJobPath(raw: string): string {
  const trimmed = raw.trim().replace(/^\/+|\/+$/g, '')
  if (!trimmed) {
    console.error(chalk.red('✗') + ' Job path cannot be empty')
    process.exit(1)
  }
  if (trimmed.includes('..')) {
    console.error(chalk.red('✗') + ' Job path cannot contain ".."')
    process.exit(1)
  }
  if (trimmed.includes('?') || trimmed.includes('#')) {
    console.error(chalk.red('✗') + ' Job path cannot contain "?" or "#"')
    process.exit(1)
  }
  return trimmed
}

export function parseBuildNumber(raw: string): number {
  const n = parseInt(raw, 10)
  if (isNaN(n) || n < 0) {
    console.error(chalk.red('✗') + ` Invalid build number: ${raw}`)
    process.exit(1)
  }
  return n
}

export function parsePositiveInt(raw: string, name: string): number {
  const n = parseInt(raw, 10)
  if (isNaN(n) || n < 1) {
    console.error(chalk.red('✗') + ` --${name} must be a positive integer`)
    process.exit(1)
  }
  return n
}
