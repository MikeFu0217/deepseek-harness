/**
 * The interactive TUI's command-line provider: it parses `--resume`, then
 * publishes {@link TUI_STARTUP_SERVICE}. The tui runner row reads the resume
 * identity from that service.
 * @module @deepseek-ai/dsh-tui-app/startup
 */

import { Command } from 'commander'
import type { Context } from '@deepseek-ai/cordis'
import { parseCmdline } from '@deepseek-ai/dsh-cmdline'

/** Stable Cordis plugin name. */
export const name = 'tui-startup'

/** Services required before the resume identity can be resolved. */
export const inject = ['cmdlineArgs']

/** Service provided by this plugin and injected by the tui runner row. */
export const TUI_STARTUP_SERVICE = 'tuiStartup'

/** What the tui row reads from {@link TUI_STARTUP_SERVICE}. */
export interface TuiStartupValues {
  /** Persisted session to resume; a fresh session is created when absent. */
  resumeSessionId?: string
}

/**
 * This app's command: the resume option plus its help text.
 * @returns a fresh program, so one process can parse more than once (tests).
 */
function tuiCommand(): Command {
  return new Command()
    .name('dsh')
    .description('Start the interactive terminal chat.')
    .helpOption('-h, --help', 'show this help')
    .option('--resume <sessionId>', 'resume this persisted session instead of creating a fresh one')
    .addHelpText('after', `
Examples:
  dsh                        start a fresh interactive session
  dsh --resume <sessionId>   resume the persisted session <sessionId>
`)
}

/**
 * Parse and provide the tui invocation as an ordinary Cordis service. On
 * `--help` or a rejected argument nothing is provided, so the tui row never
 * activates.
 * @param ctx - plugin context carrying the command line.
 */
export function apply(ctx: Context): void {
  const program = tuiCommand()
  program.action(() => {
    const options = program.opts<{ resume?: string }>()
    ctx.provide(TUI_STARTUP_SERVICE, {
      ...options.resume !== undefined ? { resumeSessionId: options.resume } : {},
    } satisfies TuiStartupValues)
  })
  parseCmdline(ctx, program)
}
