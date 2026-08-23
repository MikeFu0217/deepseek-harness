/**
 * The interactive REPL's command-line provider: it parses `--resume` and
 * `--model`, then publishes {@link REPL_STARTUP_SERVICE}. The repl runner is an
 * ordinary consumer whose lazy config waits for that service.
 * @module @deepseek-ai/dsh-repl-demo/startup
 */

import { Command } from 'commander'
import type { Context } from '@deepseek-ai/cordis'
import { parseCmdline } from '@deepseek-ai/dsh-cmdline'

/** Stable Cordis plugin name. */
export const name = 'repl-startup'

/** Services required before the repl configuration can be resolved. */
export const inject = ['cmdlineArgs']

/** Service provided by this plugin and injected by the repl runner. */
export const REPL_STARTUP_SERVICE = 'replStartup'

/** What the repl runner reads from {@link REPL_STARTUP_SERVICE}. */
export interface TuiStartupValues {
  /** Persisted session to resume; a fresh session is created when absent. */
  resumeSessionId?: string
  /** Model override; the leaf's default model applies when absent. */
  model?: string
}

/**
 * This app's command: the resume and model options plus their help text.
 * @returns a fresh program, so one process can parse more than once (tests).
 */
function replCommand(): Command {
  return new Command()
    .name('dsh-repl-demo')
    .description('Chat with a harness agent in the terminal.')
    .helpOption('-h, --help', 'show this help')
    .option('--resume <sessionId>', 'resume this persisted session instead of creating a fresh one')
    .option('--model <model>', 'model to use, overriding the leaf default')
    .addHelpText('after', `
Examples:
  dsh-repl-demo                     start a fresh interactive session
  dsh-repl-demo --resume abc123     resume the persisted session abc123
  dsh-repl-demo --model deepseek-v4-pro
`)
}

/**
 * Parse and provide the repl options as an ordinary Cordis service. On `--help`
 * or a rejected argument nothing is provided, so dependent rows never activate.
 * @param ctx - plugin context carrying the command line.
 */
export function apply(ctx: Context): void {
  const program = replCommand()
  program.action(() => {
    const options = program.opts<{ resume?: string; model?: string }>()
    ctx.provide(REPL_STARTUP_SERVICE, {
      ...options.resume !== undefined ? { resumeSessionId: options.resume } : {},
      ...options.model !== undefined ? { model: options.model } : {},
    } satisfies TuiStartupValues)
  })
  parseCmdline(ctx, program)
}
