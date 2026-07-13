import { Command } from 'commander'
import ora from 'ora'
import { getJob } from '../../api/job.js'
import { formatJobView } from '../../job/index.js'
import { requireAuth, parseJobPath } from '../helpers.js'

export function register(job: Command): void {
  job
    .command('view')
    .description('View a single job')
    .argument('<jobPath>', 'Job path, slash-separated (e.g. "team-a/backend/api-test")')
    .action(async (jobPath: string) => {
      requireAuth()
      const path = parseJobPath(jobPath)
      const spinner = ora(`Fetching job "${path}"...`).start()
      try {
        const j = await getJob(path)
        spinner.stop()
        console.log(formatJobView(j))
      } catch (error) {
        spinner.fail(error instanceof Error ? error.message : 'Unknown error')
        process.exit(1)
      }
    })
}
