/**
 * The dsh TUI-surface bundle: base + the terminal overlay. The bundle owns the
 * tui-startup provider; the cordis.patch.yml wires the parsed `--resume` into
 * the tui row. This module exports the provider entry only.
 * @module @deepseek-ai/dsh-tui-app
 */

export { apply, inject, name, TUI_STARTUP_SERVICE, type TuiStartupValues } from './startup.ts'
