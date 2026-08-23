# Agent Note: Interactive terminal REPL demo bundle

Status: implemented

English | [中文](2026-08-16-interactive-terminal-repl-demo-bundle.zh.md)

## Problem

The harness shipped browser (`dsh web`), one-shot (`dsh --profile headless`), and automation (ACP, SDK) surfaces, but no human-facing interactive terminal chat. Newcomers asking "how do I build a CLI for the harness" had to reverse-engineer the headless bundle and the readline plumbing by hand, and there was no runnable leaf demonstrating a long-lived in-process agent driven from stdin.

## Decision

**A new demo bundle `@deepseek-ai/dsh-repl-demo` plus a runnable leaf `examples/repl-agent`.** The package mirrors the headless bundle's two-plugin shape: `repl-startup` parses `--resume` / `--model` from the launcher-provided `cmdlineArgs` and publishes a `replStartup` service; `repl-runner` awaits the Loader, creates or resumes one Agent through the core registry (with `installModelSelection`), subscribes to `session/event`, streams `assistant/chunk` text deltas to stdout, and routes each stdin line to `agent.followup()` as an ordinary logged user message. The `dsh-repl-demo` bin boots the leaf's `cordis.yml`, provides the shared command line and bounded exit through `dsh-cmdline`, and owns process lifetime (EOF, SIGTERM, Ctrl+C).

The leaf composes the DeepSeek adapter, `agent-default-model`, the shared `agent-spine-demo`, JSONL persistence, filesystem tools, and compaction. `--resume <sessionId>` reloads a persisted session; `--model` overrides the leaf default on top of the default-model selection.

The `repl` name is deliberate. This package is a readline REPL demo, not a terminal UI: it renders assistant text and reads lines, with no renderer, raw-mode terminal control, or PTY ownership, so it does not reintroduce the [removed TUI package](../simplification/2026-08-04-remove-tui-package.md). The earlier `examples/tui-agent` and `packages/examples/tui-demo` paths were deleted by the [shared-base-config decision](../simplification/2026-07-29-shared-base-config-overlays.md) because they were product applications disguised as demos; this change deliberately avoids those names.

## Alternatives considered

**Extend the shipped `dsh` launcher with a `tui` profile.** Rejected for this change: profile apps ride on `dsh-base` and require bundle registration in the product launcher, which is product surface. The demo bundle plus leaf keeps the change in `packages/examples` and `examples/`, matching the existing acp/jsonrpc demo pattern and the `-demo` non-product contract.

**Build the REPL out-of-process on the SDK client.** Rejected: the SDK path spawns a separate runtime subprocess and owns JSON-RPC framing; the ask was to demonstrate the in-process extension surface (`ctx.agents`, `session/event`, `followup`) that product plugins use.

**A single plugin parsing argv directly.** Rejected: it would bypass `dsh-cmdline` and the startup-provider pattern the headless bundle establishes, and would not compose when the leaf later adds flags.

**Name the package `tui-demo`.** Rejected: `tui` collides with the removed TUI product surface and with the deleted `packages/examples/tui-demo` path; the readline front end is not a terminal UI.

## Consequences

`pnpm run demo:repl` (or `dsh-repl-demo examples/repl-agent/cordis.yml`) starts a terminal chat session without a browser. The package and leaf are demo surface: JSONL persistence is fixed, mid-turn input is ignored until the turn ends, and tool calls are not rendered — all recorded as Known Limitations in the package README. Registration touches the standard demo package wiring (`tsconfig.host.json`, `knip.json`, `examples/package.json`, the root `demo:repl` script, and the tsconfig path mapping for the `@deepseek-ai/dsh-repl-demo/startup` subpath, mirroring `dsh-headless/startup`).
