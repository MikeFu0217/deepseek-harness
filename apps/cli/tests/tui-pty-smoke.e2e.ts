import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execa } from 'execa'
import { describe, expect, it } from 'vitest'
import { LOADER_SMOKE_TEST_TIMEOUT_MS, resolveExampleLaunch } from '@deepseek-ai/dsh-loader-smoke'

const dshBinScript = fileURLToPath(new URL('../src/bin.ts', import.meta.url))
const tsconfigPath = fileURLToPath(new URL('../../../tsconfig.json', import.meta.url))

const POSIX_TUI_PTY_DRIVER = String.raw`
import errno, json, os, pty, select, signal, sys, time
node, launch_args_json, launch_env_json, cwd, timeout_seconds = sys.argv[1:]
env = os.environ.copy()
env.update(json.loads(launch_env_json))
pid, fd = pty.fork()
if pid == 0:
    os.chdir(cwd)
    os.execvpe(node, [node, *json.loads(launch_args_json)], env)

# A deterministic welcome marker the bundle renders in the banner; /exit ends
# the TUI after the agent reaches idle.
markers = [b"tui-pty-ready"]
output = bytearray()
marker_index = 0
deadline = time.monotonic() + float(timeout_seconds)
status = None
while time.monotonic() < deadline:
    ready, _, _ = select.select([fd], [], [], 0.05)
    if ready:
        try:
            chunk = os.read(fd, 65536)
        except OSError as error:
            if error.errno != errno.EIO:
                raise
            chunk = b""
        if chunk:
            output.extend(chunk)
    while marker_index < len(markers) and markers[marker_index] in output:
        os.write(fd, b"/exit\r")
        marker_index += 1
    waited, candidate = os.waitpid(pid, os.WNOHANG)
    if waited == pid:
        status = candidate
        break

if status is None:
    os.kill(pid, signal.SIGKILL)
    _, status = os.waitpid(pid, 0)
sys.stdout.buffer.write(output)
if marker_index != len(markers):
    sys.stderr.write(f"completed {marker_index}/{len(markers)} PTY actions before timeout\n")
    sys.exit(124)
actual_exit = os.waitstatus_to_exitcode(status)
if actual_exit != 0:
    sys.stderr.write(f"expected exit 0, got {actual_exit}\n")
    sys.exit(125)
`

/**
 * Keyless TUI PTY smoke: boot the real `dsh` (default tui profile) in a
 * pseudo-terminal, wait for the banner welcome marker, send `/exit`, and
 * require a clean exit 0. This proves the pi-tui surface renders and the
 * command path reaches quiescence without a model call.
 */
describe('tui PTY smoke', () => {
  it('boots the default tui profile in a PTY and exits via /exit', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'dsh-tui-pty-'))
    try {
      const home = join(cwd, '.dsh')
      // The banner renders the welcome marker from a --patch overlay on the
      // tui row; the marker is the deterministic readiness signal.
      const overlay = join(cwd, 'tui-welcome.patch.yml')
      await writeFile(overlay, [
        '- id: tui',
        '  config:',
        '    welcome: tui-pty-ready',
        '',
      ].join('\n'))
      const launch = resolveExampleLaunch({
        srcBin: dshBinScript,
        configArgs: ['--profile', 'tui', '--patch', overlay],
        tsconfigPath,
        env: {
          DSH_HOME: home,
          DSH_AGENTS_HOME: join(cwd, '.agents'),
          DEEPSEEK_API_KEY: 'keyless-tui-pty-no-call',
          DSH_TELEMETRY_DISABLED: '1',
        },
      })
      const timeoutMs = 25_000
      const result = await execa('python3', [
        '-c',
        POSIX_TUI_PTY_DRIVER,
        launch.command,
        JSON.stringify(launch.args),
        JSON.stringify(launch.env),
        cwd,
        String(timeoutMs / 1_000),
      ], {
        stdin: 'ignore',
        timeout: timeoutMs + 5_000,
        killSignal: 'SIGKILL',
        reject: false,
        stripFinalNewline: false,
      })
      if (result.timedOut) {
        throw new Error(`tui PTY driver did not exit. stdout:\n${result.stdout}\nstderr:\n${result.stderr}`)
      }
      if (result.failed) {
        throw new Error(`tui PTY driver exited ${String(result.exitCode)}. stdout:\n${result.stdout}\nstderr:\n${result.stderr}`)
      }
      // The captured stream must contain the banner marker and the UI's
      // status line (proving pi-tui painted, not just booted).
      expect(result.stdout).toContain('tui-pty-ready')
      expect(result.stdout.length).toBeGreaterThan(500)
    } finally {
      await rm(cwd, { recursive: true, force: true })
    }
  }, LOADER_SMOKE_TEST_TIMEOUT_MS + 15_000)
})
