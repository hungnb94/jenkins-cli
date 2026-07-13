import { Command, Option } from 'commander'
import chalk from 'chalk'
import ora from 'ora'
import { getBuildLog } from '../../api/build.js'
import { tailAndColorize } from '../../job/index.js'
import { requireAuth, parseJobPath, parseBuildNumber, parsePositiveInt } from '../helpers.js'

export function register(build: Command): void {
  build
    .command('log')
    .description('Print the console log of a build (raw text, colorized for ERROR/WARN/etc.)')
    .argument('<jobPath>', 'Job path, slash-separated (e.g. "team-a/backend/api-test")')
    .argument('<buildNumber>', 'Build number (e.g. 42)')
    .addOption(
      new Option('--tail <n>', 'Show only the last N lines (default: 200, use 0 for full log)')
        .argParser((v) => v)
        .default('200')
    )
    .action(async (jobPath: string, buildNumber: string, options) => {
      requireAuth()
      const path = parseJobPath(jobPath)
      const num = parseBuildNumber(buildNumber)
      // Allow 0 to mean "full log" without going through parsePositiveInt
      let tail: number | null
      if (options.tail === '0' || options.tail === 0) {
        tail = null
      } else {
        tail = parsePositiveInt(String(options.tail), 'tail')
      }
      const spinner = ora(`Fetching log of build #${num} of "${path}"...`).start()
      try {
        const log = await getBuildLog(path, num)
        spinner.stop()
        // If the log is empty, print a friendly hint
        if (!log || log.trim() === '') {
          console.log(chalk.dim('(empty log)'))
          return
        }
        process.stdout.write(tailAndColorize(log, tail) + '\n')
      } catch (error) {
        spinner.fail(error instanceof Error ? error.message : 'Unknown error')
        process.exit(1)
      }
    })
}
