import { describe, expect, it } from 'vitest'
import { HeadlessTerminal } from './headless-terminal.ts'

/**
 * Infrastructure test for the headless pseudo-terminal used by TUI render
 * snapshots: it must faithfully emulate pi-tui's Terminal write contract and
 * produce the stable snapshot shape the reviewable expected outputs use.
 */
describe('HeadlessTerminal', () => {
  it('renders written text into a stable snapshot', async () => {
    const terminal = new HeadlessTerminal(40, 8)
    terminal.start(() => {}, () => {})
    terminal.write('hello dsh\x1b[?2026l')
    const snapshot = await terminal.snapshot()
    expect(snapshot).toContain('terminal 40x8')
    expect(snapshot).toContain('hello dsh')
    await terminal.dispose()
  })

  it('tracks lifecycle counters for the reviewable header', async () => {
    const terminal = new HeadlessTerminal(40, 8)
    terminal.start(() => {}, () => {})
    terminal.write('x\x1b[?2026l')
    terminal.stop()
    const snapshot = await terminal.snapshot()
    expect(snapshot).toContain('lifecycle started=1 stopped=1 progress=inactive')
    await terminal.dispose()
  })

  it('reflects window title writes', async () => {
    const terminal = new HeadlessTerminal(40, 8)
    terminal.start(() => {}, () => {})
    terminal.title = 'DeepSeek Harness'
    const snapshot = await terminal.snapshot()
    expect(snapshot).toContain('title "DeepSeek Harness"')
    await terminal.dispose()
  })
})
