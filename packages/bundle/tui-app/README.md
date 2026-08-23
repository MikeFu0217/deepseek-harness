# @deepseek-ai/dsh-tui-app

English | [中文](README.zh.md)

The dsh terminal-surface bundle: the [`dsh-tui`](../../ui/tui/README.md) patch layer over [`dsh-base`](../base/README.md), plus the `tui-startup` command-line provider. This is the bundle behind `dsh`'s default interactive mode and `dsh --profile tui`.

## Composition

| Plugin | Role |
|---|---|
| `@deepseek-ai/dsh-base` | The shared core: model adapters, tools, persistence, permission, settings, credentials. |
| `dsh-tui-app/startup` | Parses `--resume <sessionId>` from the launcher-provided command line. |
| `@deepseek-ai/dsh-tui` | The pi-tui chat front end, driven by the `main` agent. |
| `@deepseek-ai/dsh-session-query-sqlite` | The derived query index behind `/resume` and `@session` completion (first-search open). |
| `@deepseek-ai/dsh-session-projection-cache` | Durable session-title checkpoints shared with the web surface. |
| `@deepseek-ai/dsh-tool-ask-user` | The model-facing human-question tool rendered inline by the TUI. |

Session persistence stays on the base row (`$DSH_HOME/sessions`), so the TUI and the web surface read and write the same session corpus: a session started in one is resumable in the other.

## Config

The bundle's patch overrides the base `agent-loop` (one `main` agent anchored to the invoking directory), `system-prompt` (coding persona), `tools` (native presentation), and `session-query-sqlite` (`openAt: first-search`). It inserts `session-projection-cache`, `tui-prompt`, `tui-startup`, `tui` (with `sessionId` bound to the parsed `--resume` identity, default `main`), and `tool-ask-user`.

## Model Experience

Indirectly, through `dsh-base` and `dsh-tui`; the bundle itself contributes no prompt or tool.

#### KV Cache effect

None; the bundle adds no request-prefix content.

## Known Limitations and Deferred Work

- **TTY-only** — the bundle's `tui` row refuses non-TTY streams; the headless profile serves pipes.
- **The `main` agent is fixed** — a different agent id requires a profile overlay.
