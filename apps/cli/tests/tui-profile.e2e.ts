import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execa } from 'execa'
import { describe, expect, it } from 'vitest'
import { LOADER_SMOKE_TEST_TIMEOUT_MS } from '@deepseek-ai/dsh-loader-smoke'

const dshBinScript = fileURLToPath(new URL('../src/bin.ts', import.meta.url))

/**
 * Keyless tui-profile smoke: boot the shipped tui tree from a clean DSH_HOME
 * with stdin closed. The tree must assemble (base + tui-app patches, the
 * tui-startup provider, and the tui plugin) and then fail exactly at the
 * TUI's TTY guard — proving the Loader exports are valid without a terminal.
 */
describe('tui profile keyless smoke', () => {
  it('assembles the shipped tui tree and stops at the TTY guard', async () => {
    const home = await mkdtemp(join(tmpdir(), 'dsh-tui-profile-'))
    try {
      const result = await execa(
        process.execPath,
        ['--import', 'tsx/esm', dshBinScript, '--profile', 'tui'],
        {
          cwd: fileURLToPath(new URL('../../..', import.meta.url)),
          env: { ...process.env, DSH_HOME: home },
          input: '',
          timeout: LOADER_SMOKE_TEST_TIMEOUT_MS,
          killSignal: 'SIGKILL',
          reject: false,
          stripFinalNewline: false,
        },
      )
      // The TUI refuses non-TTY streams before painting; that rejection is the
      // boot path's terminal state, proving the plugin mounted.
      expect(result.stderr).toContain('ui-tui: both stdin and stdout must be TTYs')
      expect(result.exitCode).not.toBe(0)
    } finally {
      await rm(home, { recursive: true, force: true })
    }
  })
})
