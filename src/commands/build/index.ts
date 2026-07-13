import { Command } from 'commander'
import { register as registerList } from './list.js'
import { register as registerView } from './view.js'
import { register as registerLog } from './log.js'
import { register as registerTrigger } from './trigger.js'

export function createBuildCommand(): Command {
  const build = new Command('build').description('View and trigger Jenkins builds')

  registerList(build)
  registerView(build)
  registerLog(build)
  registerTrigger(build)

  return build
}
