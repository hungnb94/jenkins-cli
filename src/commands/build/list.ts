import { Command } from 'commander'
import chalk from 'chalk'
import ora from 'ora'
import { listBuilds } from '../../api/build.js'
import { formatBuildList } from '../../job/index.js'
import { requireAuth, parseJobPath, parsePositiveInt } from '../helpers.js'

export function register(build: Command): void {
  build
    .command('list')
    .description('List recent builds of a job')
    .argument('<jobPath>', 'Job path, slash-separated (e.g. "team-a/backend/api-test")')
    .option('--limit <n>', 'Maximum number of builds to show', '20')
    .action(async (jobPath: string, options) => {
      requireAuth()
      const path = parseJobPath(jobPath)
      const limit = parsePositiveInt(options.limit, 'limit')
      const spinner = ora(`Fetching builds of "${path}"...`).start()
      try {
        const builds = await listBuilds(path, limit)
        spinner.stop()
        console.log(formatBuildList(builds))
      } catch (error) {
        spinner.fail(error instanceof Error ? error.message : 'Unknown error')
        process.exit(1)
      }
    })
}
