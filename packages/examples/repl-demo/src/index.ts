/**
 * @deepseek-ai/dsh-repl-demo — interactive terminal REPL over a live Agent.
 * The runner creates or resumes one Agent through the core registry, renders
 * assistant text deltas to stdout as they stream, and turns stdin lines into
 * ordinary follow-up turns. It mounts no Host, HTTP server, or browser plugin.
 *
 * @module @deepseek-ai/dsh-repl-demo
 */

import { randomUUID } from 'node:crypto'
import { createInterface } from 'node:readline'
import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import { installModelSelection, type ModelSelectionRef } from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-agent-default-model'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import { SessionId } from '@deepseek-ai/dsh-session'
import type { SessionEvent } from '@deepseek-ai/dsh-session'
// Empty type imports carry the loader Context merge for the settlement await
// and the cmdline Context merge for the appExit host value.
import type {} from '@deepseek-ai/cordis-plugin-loader'
import type {} from '@deepseek-ai/dsh-cmdline'

/** Stable Cordis plugin name. */
export const name = 'repl-runner'

/** Core services required before the interactive session can start. */
export const inject = ['agentDefaultModel', 'agents', 'sessions']

/** Plugin config: the resume identity resolved from the startup provider. */
export interface Config {
  /** Persisted session to resume; a fresh session is created when absent. */
  resumeSessionId?: string
  /** Model override; the leaf default applies when absent. */
  model?: string
}

export const Config: z<Config> = z.object({
  resumeSessionId: z.string(),
  model: z.string(),
})

/** Process-facing effects of the interactive loop. */
export interface ReplIo {
  stdin: NodeJS.ReadableStream
  stdout: { write(chunk: string): unknown }
  /** Request process exit with `code` after the tree disposes. */
  exit(code: number): void
}

/** The process streams and stdin the repl uses; tests substitute captures. */
export const internals: ReplIo = {
  stdin: process.stdin,
  stdout: process.stdout,
  exit: () => {},
}

/**
 * Render one durable session event as terminal text: assistant text deltas
 * stream through, every other event renders empty.
 * @param event - the durable session event to render.
 * @returns the text to write for this event.
 */
export function renderEvent(event: SessionEvent): string {
  if (event.type === 'assistant/chunk' && event.data.chunk.type === 'text-delta') {
    return event.data.chunk.text
  }
  return ''
}

/**
 * Run the interactive loop: render streamed assistant text, read lines from
 * stdin, and route each non-empty line as one follow-up turn.
 * @param ctx - plugin context carrying the Agent, default model, Session, and launcher IO services.
 * @param config - validated repl config.
 * @param io - process-facing effects; `internals` supplies the real process.
 */
export async function runRepl(ctx: Context, config: Config, io: ReplIo): Promise<void> {
  // Loader siblings mount concurrently. Await the complete application before
  // creating an Agent so its scoped tools and adapters are not half-composed.
  await ctx.get('loader')?.await()
  const agents = ctx.get('agents')
  const defaultModel = ctx.get('agentDefaultModel')
  // Early process shutdown can dispose the tree while settlement is pending.
  if (agents === undefined || defaultModel === undefined) return

  const selection = defaultModel.currentSelection()
  const agentOptions = {
    provider: selection.provider,
    model: config.model ?? selection.model,
  }
  const setup = (agentCtx: Context): void => {
    const selected: ModelSelectionRef = { current: selection, assembled: undefined }
    installModelSelection(agentCtx, selected)
  }
  // This demo composes no preset roster, so the model-facing rows sit in the
  // host plane and the agent reads them from the global layer.
  const { agent } = config.resumeSessionId !== undefined
    ? await agents.resume({ resumeSessionId: SessionId(config.resumeSessionId), agentOptions, setup })
    : await agents.create({
      sessionId: SessionId(`repl-${randomUUID()}`),
      meta: { cwd: process.cwd() },
      agentOptions,
      setup,
    })

  const sessionId = agent.id
  const unsubscribe = ctx.on('session/event', (session, event) => {
    if (session.id !== sessionId) return
    io.stdout.write(renderEvent(event))
  })

  const rl = createInterface({ input: io.stdin, output: io.stdout as never })
  rl.setPrompt('> ')
  rl.prompt()
  let busy = false
  let finished = false
  const finish = (code: number): void => {
    if (finished) return
    finished = true
    unsubscribe()
    rl.close()
    io.exit(code)
  }
  rl.on('line', (line) => {
    const text = line.trim()
    if (finished || busy) return
    if (text === 'exit' || text === 'quit') {
      finish(0)
      return
    }
    if (text === '') {
      rl.prompt()
      return
    }
    busy = true
    rl.pause()
    agent.followup(createUserMessage({
      content: [{ type: 'text', text }],
      source: { kind: 'user' },
    }))
    void agent.whenIdle().then(() => {
      if (finished) return
      busy = false
      rl.resume()
      rl.prompt()
    })
  })
  rl.on('close', () => { finish(0) })
  rl.on('SIGINT', () => { finish(130) })
}

/** Report an unexpected direct-driver failure and request a failing exit. */
function fail(io: ReplIo, error: unknown): void {
  io.stdout.write(`dsh-repl: ${error instanceof Error ? error.message : String(error)}\n`)
  io.exit(1)
}

/**
 * Mount the interactive repl.
 * @param ctx - plugin context carrying core services and the launcher-provided exit request.
 * @param config - validated repl config.
 */
export function apply(ctx: Context, config: Config): void {
  // Read through the global service store, not the property proxy: appExit is
  // an optional host value, never an injected dependency.
  const exit = ctx.get('appExit')
  if (exit === undefined) {
    throw new Error('repl-runner: the launcher must provide ctx.appExit before the tree mounts')
  }
  const io: ReplIo = { stdin: internals.stdin, stdout: internals.stdout, exit }
  void runRepl(ctx, config, io).catch((error: unknown) => { fail(io, error) })
}
