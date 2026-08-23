# repl-agent

[English](README.md) | 中文

`@deepseek-ai/dsh-repl-demo` 的交互式终端 REPL 组合：DeepSeek 适配器、默认模型选择、共享 agent 主干、JSONL 持久化、文件系统工具，以及 readline 聊天前端。在仓库根目录、环境变量或 gitignore 的根 `.env` 中带有 `DEEPSEEK_API_KEY` 时运行：

```sh
pnpm dsh-repl-demo --config examples/repl-agent/cordis.yml
```

或使用工作区脚本：

```sh
pnpm run demo:repl
```

输入行并阅读流式输出的 assistant 文本；`exit` / `quit` 结束会话。恢复持久化会话（`.sessions` 下的 JSONL）：

```sh
pnpm dsh-repl-demo --config examples/repl-agent/cordis.yml --resume <sessionId>
```

面向模型的工具是工作区上的 `read`、`write` 和 `edit`，外加前台 `bash`。会话持久化在调用目录下的 `.sessions`；`DSH_SESSION_ROOT` 可重新定位。

## 运行时环境

| 变量 | 用途 |
|---|---|
| `DEEPSEEK_API_KEY` | 传给 OpenAI 兼容宿主端点的凭证 |
| `DEEPSEEK_BASE_URL` | `dsh-llm-deepseek` 使用的宿主端点 |
| `DSH_CWD` | bash 与文件系统工具的 agent 工作区 |
| `DSH_SESSION_ROOT` | JSONL 会话目录（默认 `./.sessions`） |
| `DSH_SYSTEM_PROMPT` | 部署提供的 persona |
