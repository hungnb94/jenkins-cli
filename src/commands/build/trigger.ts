import { Command } from 'commander'
import chalk from 'chalk'
import ora from 'ora'
import { triggerBuild } from '../../api/build.js'
import { requireAuth, parseJobPath } from '../helpers.js'

export function register(build: Command): void {
  build
    .command('trigger')
    .description('Trigger a new build of a job (fire-and-forget — does not wait for completion)')
    .argument('<jobPath>', 'Job path, slash-separated (e.g. "team-a/backend/api-test")')
    .action(async (jobPath: string) => {
      requireAuth()
      const path = parseJobPath(jobPath)
      const spinner = ora(`Triggering build of "${path}"...`).start()
      try {
        const { queueUrl } = await triggerBuild(path)
        spinner.succeed(`Triggered build of "${path}"`)
        if (queueUrl) {
          console.log('  Queue:   ' + queueUrl)
          console.log(chalk.dim('  Use `jenkins build list <job>` to find the new build number.'))
        } else {
          console.log(
            chalk.dim('  Jenkins did not return a queue URL. Use `jenkins build list <job>` to find the new build.')
          )
        }
      } catch (error) {
        spinner.fail(error instanceof Error ? error.message : 'Unknown error')
        process.exit(1)
      }
    })
}
