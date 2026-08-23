#!/usr/bin/env node
/**
 * Boot the interactive terminal REPL from `cordis.yml`; usage is
 * `dsh-repl-demo [--config path] [app args...]`, defaulting to
 * `./cordis.yml`. The first positional (or `--config`) selects the config
 * path. This bin is the launcher for the demo: it provides the
 * shared command line (`--resume`, `--model`) and the bounded exit request
 * before the tree mounts, then hands process lifetime to the repl loop.
 * Diagnostics go to stderr; stdout carries the conversation.
 * @module @deepseek-ai/dsh-repl-demo/bin
 */

import { existsSync } from 'node:fs'
import { boot, installFailLoud, loadEnv, resolveConfigPath } from '@deepseek-ai/dsh-app-boot'
import { provideCmdline } from '@deepseek-ai/dsh-cmdline'

const NAME = 'dsh-repl-demo'

/* v8 ignore start -- thin self-executing composition over the unit-tested
   dsh-app-boot helpers; exercised end-to-end by the keyless smoke */

/** Split the bin's own `--config` option and the first positional from the app arguments. */
function splitConfigArg(argv: string[]): { config: string | undefined; rest: string[] } {
  const rest: string[] = []
  let config: string | undefined
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === undefined) break
    if (arg === '--config' || arg === '-c') {
      config = argv[i + 1]
      i += 1
    } else if (arg.startsWith('--config=')) {
      config = arg.slice('--config='.length)
    } else if (arg.startsWith('-') || config !== undefined) {
      rest.push(arg)
    } else {
      // The first positional is the config path, mirroring the other demo bins.
      config = arg
    }
  }
  return { config, rest }
}

installFailLoud(NAME)
loadEnv(NAME)
const { config, rest } = splitConfigArg(process.argv.slice(2))
const requested = config !== undefined ? config : process.env['DSH_CORDIS_CONFIG']
const configPath = requested === undefined ? undefined : resolveConfigPath(requested, undefined)
if (configPath === undefined || !existsSync(configPath)) {
  process.stderr.write(
    `usage: ${NAME} [--config path-to-cordis.yml] [--resume <sessionId>] [--model <model>] (or set DSH_CORDIS_CONFIG=<path>)\n`,
  )
  process.exit(1)
}

let exiting = false
const ctx = await boot(NAME, configPath, undefined, (ctx) => {
  provideCmdline(ctx, {
    args: Object.freeze([...rest]),
    exit: (code) => {
      if (exiting) return
      exiting = true
      void ctx.fiber.dispose().then(() => { process.exit(code) })
    },
  })
})

process.stdin.on('end', () => {
  if (exiting) return
  exiting = true
  void ctx.fiber.dispose().then(() => { process.exit(0) })
})
process.on('SIGTERM', () => {
  if (exiting) return
  exiting = true
  void ctx.fiber.dispose().then(() => { process.exit(0) })
})
/* v8 ignore stop */
