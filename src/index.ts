import { Command } from 'commander'
import { createAuthCommand } from './commands/auth.js'
import { createJobCommand } from './commands/job/index.js'
import { createBuildCommand } from './commands/build/index.js'

import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

// Read version from package.json (avoids TS import attributes for max compat)
const __dirname = dirname(fileURLToPath(import.meta.url))
const pkg = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf-8')) as { version: string }

const program = new Command()

program
  .name('jenkins')
  .description('Jenkins CLI tool for viewing jobs, builds, and triggering builds')
  .version(pkg.version)

program.addCommand(createAuthCommand())
program.addCommand(createJobCommand())
program.addCommand(createBuildCommand())

program.parse()
