# repl-agent

English | [中文](README.zh.md)

The interactive terminal REPL composition for `@deepseek-ai/dsh-repl-demo`: the DeepSeek adapter, default model selection, shared agent spine, JSONL persistence, filesystem tools, and the readline chat front end. Run it from the repository root with a `DEEPSEEK_API_KEY` in the environment or the gitignored root `.env`:

```sh
pnpm dsh-repl-demo --config examples/repl-agent/cordis.yml
```

or use the workspace script:

```sh
pnpm run demo:repl
```

Type lines and read streamed assistant text; `exit` / `quit` ends the session. Resume a persisted session (JSONL under `.sessions`):

```sh
pnpm dsh-repl-demo --config examples/repl-agent/cordis.yml --resume <sessionId>
```

The model-facing tools are `read`, `write`, and `edit` over the workspace, plus foreground `bash`. Sessions persist under `.sessions` in the invoking directory; `DSH_SESSION_ROOT` relocates them.

## Runtime environment

| Variable | Purpose |
|---|---|
| `DEEPSEEK_API_KEY` | Credential passed to the OpenAI-compatible host endpoint |
| `DEEPSEEK_BASE_URL` | Host endpoint used by `dsh-llm-deepseek` |
| `DSH_CWD` | Agent workspace for bash and filesystem tools |
| `DSH_SESSION_ROOT` | JSONL session directory (default `./.sessions`) |
| `DSH_SYSTEM_PROMPT` | Deployment-provided persona |
