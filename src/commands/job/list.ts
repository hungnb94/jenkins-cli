import { Command } from 'commander'
import chalk from 'chalk'
import ora from 'ora'
import { listJobs } from '../../api/job.js'
import { formatJobList } from '../../job/index.js'
import { requireAuth, parsePositiveInt } from '../helpers.js'

export function register(job: Command): void {
  job
    .command('list')
    .description('List jobs in a folder (default: root)')
    .option('--folder <path>', 'Folder path, slash-separated (e.g. "team-a/backend")', '')
    .option('--limit <n>', 'Maximum number of jobs to show', '20')
    .action(async (options) => {
      requireAuth()
      const folder = (options.folder ?? '').toString().trim().replace(/^\/+|\/+$/g, '')
      const limit = parsePositiveInt(options.limit, 'limit')
      const spinner = ora(folder ? `Fetching jobs in "${folder}"...` : 'Fetching jobs...').start()
      try {
        const jobs = await listJobs(folder)
        const sliced = jobs.slice(0, limit)
        spinner.stop()
        console.log(formatJobList(sliced))
      } catch (error) {
        spinner.fail(error instanceof Error ? error.message : 'Unknown error')
        process.exit(1)
      }
    })
}
