# @deepseek-ai/dsh-tui

English | [中文](README.zh.md)

The interactive terminal front door for DeepSeek Harness agents, built on [`@earendil-works/pi-tui`](https://www.npmjs.com/package/@earendil-works/pi-tui). It requires stdin and stdout TTYs; non-interactive execution belongs to `dsh --profile headless`.

This package owns interactive terminal presentation and input only. It injects `agents`, `commands`, `llm`, `systemPrompt`, `tokenMeter`, `tools`, `userQuestions`, and `tuiPrompt`, optionally reads a `skills` service, then drives one agent created or resumed by the surrounding composition. Agent lifecycle, persistence, and the model-facing `ask_user_question` tool remain separate entries.

After terminal startup succeeds, the package provides the terminal-local `ctx.tui` extension service for plugins to open FIFO-ordered modal overlays. Overlay state is not logged or replayed; component code is trusted but must pass untrusted text through `host.display()`.

The TUI rebuilds resumed history from the session log, renders Markdown responses and reasoning, applies each tool's `presentCall` / `presentResult` intent to terminal, diff, or generic cards, keeps the standing `todo/write` plan above the editor, and presents `ctx.userQuestions` questions inline. A surface replacement (compaction) never rewrites the rendered transcript: the shadowed conversation stays readable and a landed checkpoint adds one dim `… earlier context was compacted …` marker at its log position.

Typing `@` searches files and directories under the session working directory, and when `ctx.sessionReferenceResolver` is mounted the same menu also offers session candidates that insert structured `@[label](dsh-session:<payload>)` references.

While the agent runs, editor submissions call `agent.steer()`; otherwise they call `agent.followup()`. A leading slash enters `ctx.commands`: the TUI registers `/help`, `/model`, `/clear`, `/details`, `/palette`, `/reload`, `/resume`, `/status`, and `/exit` as agent-scoped definitions. Ctrl+C or Escape cancels a running turn; Ctrl+O cycles tool-card visibility; Ctrl+R toggles reasoning; Ctrl+L redraws; Ctrl+D exits while idle.

`/model` opens the advisory `ctx.llm` catalog as a keyboard selector with a filter box and adapter-advertised reasoning efforts. `/resume` opens a full-viewport selector over the session query service, scoped to the current workspace or all workspaces, and calls the optional host-owned `TuiRuntime.handoffResume` with the selected session id and workspace for an in-place process replacement where available.

## Config

The full `TuiConfig` (presentation, dialog geometry, file-search limits, theme) plus `welcome`, `sessionId` (default `main`), and `initialSkill` are declared in `src/config.ts` and validated by the Loader. Key defaults: `showReasoning: true`, `maxToolOutputLines: 6`, `tools` presentation `native`.

## Extension points

- `ctx.tui` (`TuiExtensionService`) — plugin-owned modal overlays.
- `TuiRuntime` — terminal, exit hook, prompt/branch overrides, and the optional resume handoff.
- `TuiResumeHost` — the app-side process replacement for `/resume`.

## Model Experience

Indirectly, through `dsh-agent-loop` and the leaf's model-facing plugins. Each editor submission becomes one ordinary logged user message via `followup()` or `steer()`; prompt sections, tool schemas, and question dialogs belong to their owning packages. The TUI adds one fixed system-prompt section when a model-facing `read` tool is registered, telling the model to read an explicit `@`-referenced path when its contents are needed.

#### KV Cache effect

Append-only per session; the TUI adds no request-prefix content itself.

## Known Limitations and Deferred Work

- **TTY-only** — refuses non-TTY streams before boot; pipes must use the headless profile.
- **Terminal state is process-local** — the live transcript is not persisted; a resumed session rebuilds it from the log.
- **Overlay state is not replayable** — plugin overlays and questions are live presentation only.
- **`/resume` in-place replacement requires `process.execve`** — absent it, the session is selectable but not resumable in place.
