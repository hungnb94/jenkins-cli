import { Command } from 'commander'
import { register as registerList } from './list.js'
import { register as registerView } from './view.js'

export function createJobCommand(): Command {
  const job = new Command('job').description('View Jenkins jobs (read-only)')

  registerList(job)
  registerView(job)

  return job
}
