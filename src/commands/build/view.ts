import { Command } from 'commander'
import ora from 'ora'
import { getBuild } from '../../api/build.js'
import { formatBuildView } from '../../job/index.js'
import { requireAuth, parseJobPath, parseBuildNumber } from '../helpers.js'

export function register(build: Command): void {
  build
    .command('view')
    .description('View a single build')
    .argument('<jobPath>', 'Job path, slash-separated (e.g. "team-a/backend/api-test")')
    .argument('<buildNumber>', 'Build number (e.g. 42)')
    .action(async (jobPath: string, buildNumber: string) => {
      requireAuth()
      const path = parseJobPath(jobPath)
      const num = parseBuildNumber(buildNumber)
      const spinner = ora(`Fetching build #${num} of "${path}"...`).start()
      try {
        const b = await getBuild(path, num)
        spinner.stop()
        console.log(formatBuildView(b))
      } catch (error) {
        spinner.fail(error instanceof Error ? error.message : 'Unknown error')
        process.exit(1)
      }
    })
}
