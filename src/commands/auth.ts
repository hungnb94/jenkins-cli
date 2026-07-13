import { Command } from 'commander'
import { input, password, confirm } from '@inquirer/prompts'
import chalk from 'chalk'
import ora from 'ora'
import {
  getCredentials,
  saveCredentials,
  clearCredentials,
  validateCredentials,
  getConfigPath,
  getAuthState,
  normalizeBaseUrl,
} from '../auth/index.js'

function printLoginGuide(): void {
  console.log(chalk.blue('ℹ') + '  You need an API token from Jenkins before continuing.\n')
  console.log('   Steps to create a token:')
  console.log(chalk.dim('     1. Open your Jenkins instance (e.g. https://ci.example.com)'))
  console.log(chalk.dim('     2. Click your name (top-right) → Configure'))
  console.log(chalk.dim('     3. Section "API Token" → "Add new Token" → name it → Generate'))
  console.log(chalk.dim('     4. Copy the token immediately — it is only shown once'))
  console.log()
  console.log('   Minimum required permissions on your user account:')
  console.log('     ' + chalk.green('✓') + ' Overall: Read')
  console.log('     ' + chalk.green('✓') + ' Job: Read    (to list/view jobs and builds)')
  console.log('     ' + chalk.green('✓') + ' Job: Build   (to trigger builds)')
  console.log()
}

function validateUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) {
    throw new Error('--url cannot be empty')
  }
  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    throw new Error(`--url is not a valid URL: ${trimmed}`)
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`--url must use http or https: got ${parsed.protocol}`)
  }
  return normalizeBaseUrl(trimmed)
}

export function createAuthCommand(): Command {
  const auth = new Command('auth').description('Manage Jenkins authentication')

  auth
    .command('login')
    .description('Log in with Jenkins URL, username, and API token')
    .option('--url <url>', 'Jenkins base URL, e.g. https://ci.example.com (non-interactive)')
    .option('--username <username>', 'Jenkins username (non-interactive)')
    .option('--token <token>', 'Jenkins API token (non-interactive)')
    .option('-y, --yes', 'Skip confirmation when already logged in')
    .action(async (options) => {
      const state = getAuthState()

      if (state.source === 'env') {
        console.error(
          chalk.red('✗') +
            ' Credentials are set via environment variables (JENKINS_URL, JENKINS_USERNAME, JENKINS_API_TOKEN). Unset them to use auth login.'
        )
        process.exit(1)
      }

      if (state.source === 'file') {
        if (!options.yes) {
          const reauth = await confirm({
            message: `Already logged in to ${state.credentials.baseUrl} as ${state.credentials.username}. Re-authenticate?`,
            default: false,
          })
          if (!reauth) return
        }
      }

      const hasUrl = !!options.url
      const hasUsername = !!options.username
      const hasToken = !!options.token
      const allFlags = hasUrl && hasUsername && hasToken
      const someFlags = hasUrl || hasUsername || hasToken
      if (someFlags && !allFlags) {
        console.error(chalk.red('✗') + ' --url, --username and --token must be used together')
        process.exit(1)
      }

      let baseUrl: string
      let username: string
      let apiToken: string

      if (allFlags) {
        try {
          baseUrl = validateUrl(options.url as string)
        } catch (err) {
          console.error(chalk.red('✗') + ' ' + (err instanceof Error ? err.message : String(err)))
          process.exit(1)
        }
        username = (options.username as string).trim()
        apiToken = options.token as string
        if (!username) {
          console.error(chalk.red('✗') + ' --username cannot be empty')
          process.exit(1)
        }
      } else {
        printLoginGuide()
        const rawUrl = (await input({ message: 'Jenkins URL (e.g. https://ci.example.com):' })).trim()
        try {
          baseUrl = validateUrl(rawUrl)
        } catch (err) {
          console.error(chalk.red('✗') + ' ' + (err instanceof Error ? err.message : String(err)))
          process.exit(1)
        }
        username = (await input({ message: 'Username:' })).trim()
        apiToken = await password({ message: 'API token:', mask: '*' })
        if (!username) {
          console.error(chalk.red('✗') + ' Username cannot be empty')
          process.exit(1)
        }
      }

      const spinner = ora('Verifying credentials...').start()
      try {
        const userInfo = await validateCredentials({ baseUrl, username, apiToken })
        saveCredentials({ baseUrl, username, apiToken })
        spinner.succeed(`Verified — welcome ${userInfo.fullName || userInfo.username}`)
        console.log(chalk.green('✓') + ` Credentials saved to ${getConfigPath()}`)
      } catch (error) {
        spinner.fail(
          'Verification failed — ' + (error instanceof Error ? error.message : 'Unknown error')
        )
        console.log(
          '  Check your URL, username, and API token, then run ' + chalk.cyan('jenkins auth login')
        )
        process.exit(1)
      }
    })

  auth
    .command('logout')
    .description('Remove saved credentials')
    .option('-y, --yes', 'Skip confirmation prompt')
    .action(async (options) => {
      const state = getAuthState()

      if (state.source === 'none') {
        console.error(chalk.red('✗') + ' Not logged in.')
        process.exit(1)
      }

      if (state.source === 'env') {
        console.error(
          chalk.red('✗') +
            ' Credentials are set via environment variables. Unset JENKINS_URL, JENKINS_USERNAME, and JENKINS_API_TOKEN from your shell to log out.'
        )
        process.exit(1)
      }

      if (!options.yes) {
        const confirmed = await confirm({ message: 'Remove saved credentials?', default: false })
        if (!confirmed) return
      }
      clearCredentials()
      console.log(chalk.green('✓') + ` Removed ${getConfigPath()}`)
    })

  auth
    .command('whoami')
    .description('Show current authenticated user')
    .action(async () => {
      const creds = getCredentials()
      if (!creds) {
        console.error(
          chalk.red('✗') + ' Not logged in. Run: ' + chalk.cyan('jenkins auth login')
        )
        process.exit(1)
      }
      const spinner = ora('Fetching user info...').start()
      try {
        const userInfo = await validateCredentials(creds)
        spinner.stop()
        console.log()
        console.log('  Username:   ' + userInfo.username)
        console.log('  Full name:  ' + (userInfo.fullName || chalk.dim('-')))
        console.log('  URL:        ' + (userInfo.absoluteUrl || chalk.dim('-')))
      } catch (error) {
        spinner.fail(
          'Failed to fetch user info: ' + (error instanceof Error ? error.message : 'Unknown error')
        )
        process.exit(1)
      }
    })

  return auth
}
