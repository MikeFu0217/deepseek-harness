import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { LOADER_SMOKE_TEST_TIMEOUT_MS, runLoaderSmoke } from '@deepseek-ai/dsh-loader-smoke'

const binScript = fileURLToPath(new URL('../../../packages/examples/repl-demo/src/bin.ts', import.meta.url))
const configPath = fileURLToPath(new URL('../cordis.yml', import.meta.url))
const tsconfigPath = fileURLToPath(new URL('../../../tsconfig.json', import.meta.url))

describe('repl-agent keyless smoke', () => {
  it('boots the real Loader tree and exits cleanly on stdin close', async () => {
    const { stdout, stderr } = await runLoaderSmoke({
      label: 'repl-agent',
      tempDirPrefix: 'repl-agent-smoke-',
      binScript,
      configPath,
      binArgs: [configPath],
      tsconfigPath,
    })
    expect(stderr).toBe('')
    // The repl prints the prompt before stdin closes; no model call happens.
    expect(stdout).toContain('>')
  }, LOADER_SMOKE_TEST_TIMEOUT_MS)
})
