# @deepseek-ai/dsh-repl-demo

[English](README.md) | 中文

交互式终端 REPL 应用：默认 agent 主干、通过核心注册表驱动的一个 Agent，以及一个基于 readline 的聊天前端，统一由一个 stdio bin 对外服务。人类用户在终端输入行并阅读流式输出的 assistant 文本；此包不挂载 Host、HTTP 服务器或浏览器插件。

## 组合

| 插件 | 角色 |
|---|---|
| `@deepseek-ai/dsh-agent-spine-demo` | 不含提供方且不预创建 agent 的 agent 主干；REPL 每个进程创建一个（或恢复一个）agent。 |
| `@deepseek-ai/dsh-agent-default-model` | 默认模型选择，REPL 在创建 agent 时读取。 |
| `@deepseek-ai/dsh-session-persistence-jsonl` | 持久会话日志；使用 `--resume <sessionId>` 调用时会加载其中一条。 |
| `dsh-repl-demo/startup` | 从共享命令行解析 `--resume` / `--model` 并提供 `replStartup`。 |
| `dsh-repl-demo` | `repl-runner` runner：创建／恢复 Agent，将 `assistant/chunk` 文本增量流式输出到 stdout，并把 stdin 行转换为 `followup()` 回合。 |

应用不安装命令、会话导航、配置选择器，除对话本身外也不安装 stdout logger。叶节点配置负责提供 LLM（大语言模型）适配器、执行器、沙箱、审批、文件系统和面向模型的工具插件。

## 配置

| 键 | 默认值 | 含义 |
|---|---|---|
| `resumeSessionId` | — | 要恢复的持久化会话；缺省时创建新会话。 |
| `model` | 叶节点默认值 | 在 `agentDefaultModel` 选择之上覆盖模型。 |

## Bin

`dsh-repl-demo [--config path-to-cordis.yml] [--resume <sessionId>] [--model <model>]`（默认 `./cordis.yml`）加载被 gitignore 的 `.env`、启动插件树，并把终端交给 REPL 循环。行内输入 `exit` / `quit`、stdin 上的 EOF 以及 Ctrl+C 都会结束进程；SIGTERM 会销毁插件树并以 0 退出。诊断信息走 stderr；stdout 承载对话。

```sh
dsh-repl-demo                      # fresh session
dsh-repl-demo --resume abc123      # resume the persisted session abc123
dsh-repl-demo --model deepseek-v4-pro
```

[`examples/repl-agent/cordis.yml`](../../../examples/repl-agent/cordis.yml) 叶节点添加 DeepSeek 适配器、沙箱 bash 与文件系统提供方，以及面向模型的工具。

## Model Experience（模型体验）

间接通过 `dsh-agent-spine-demo` 与叶节点的面向模型插件体现。每个 stdin 行成为一条普通记录的 user 消息；提示词通过 `followup()` 提交，且只渲染 `assistant/chunk` 文本增量。

#### KV Cache effect（KV 缓存影响）

按会话仅追加；应用自身不向请求前缀添加内容。

## 已知限制与待办工作

- **不支持回合中输入** —— 回合进行中键入的行会被忽略，直到回合结束。
- **不展示流式工具** —— 工具调用不可见地执行；只渲染 assistant 文本。
- **JSONL 持久化固定** —— 其他后端需要不同的组合。
