# @deepseek-ai/dsh-repl-demo

English | [中文](README.zh.md)

Interactive terminal REPL app: the default agent spine, one Agent driven through the core registry, and a readline chat front end behind one stdio bin. Human users type lines and read streamed assistant text; this package mounts no Host, HTTP server, or browser plugin.

## Composition

| Plugin | Role |
|---|---|
| `@deepseek-ai/dsh-agent-spine-demo` | Providerless agent spine with no pre-created agents; the repl creates (or resumes) one agent per process. |
| `@deepseek-ai/dsh-agent-default-model` | Default model selection read by the repl at agent creation. |
| `@deepseek-ai/dsh-session-persistence-jsonl` | Durable session logs; a `--resume <sessionId>` invocation loads one. |
| `dsh-repl-demo/startup` | Parses `--resume` / `--model` from the shared command line and provides `replStartup`. |
| `dsh-repl-demo` | The `repl-runner` runner: creates/resumes the Agent, streams `assistant/chunk` text deltas to stdout, and turns stdin lines into `followup()` turns. |

The app does not install commands, session navigation, configuration pickers, or a stdout logger besides the conversation itself. Leaf configurations supply LLM adapter, executor, sandbox, approval, filesystem, and model-facing tool plugins.

## Config

| Key | Default | Meaning |
|---|---|---|
| `resumeSessionId` | — | Persisted session to resume; a fresh session is created when absent. |
| `model` | leaf default | Model override on top of `agentDefaultModel`'s selection. |

## Bin

`dsh-repl-demo [--config path-to-cordis.yml] [--resume <sessionId>] [--model <model>]` (default `./cordis.yml`) loads the gitignored `.env`, boots the tree, and hands the terminal to the repl loop. `exit` / `quit` on a line, EOF on stdin, and Ctrl+C end the process; SIGTERM disposes the tree and exits 0. Diagnostics use stderr; stdout carries the conversation.

```sh
dsh-repl-demo                      # fresh session
dsh-repl-demo --resume abc123      # resume the persisted session abc123
dsh-repl-demo --model deepseek-v4-pro
```

The [`examples/repl-agent/cordis.yml`](../../../examples/repl-agent/cordis.yml) leaf adds the DeepSeek adapter, sandboxed bash and filesystem providers, and model-facing tools.

## Model Experience

Indirectly, through `dsh-agent-spine-demo` and the leaf's model-facing plugins. Each stdin line becomes one ordinary logged user message; the prompt is submitted with `followup()`, and only `assistant/chunk` text deltas are rendered.

#### KV Cache effect

Append-only per session; the app adds no request-prefix content itself.

## Known Limitations and Deferred Work

- **No mid-turn input** — lines typed while a turn is in flight are ignored until it ends.
- **No streaming tool presentation** — tool calls run invisibly; only assistant text is rendered.
- **JSONL persistence is fixed** — a different backend requires another composition.
