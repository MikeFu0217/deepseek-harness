# Agent Note: Interactive terminal REPL demo bundle

Status: implemented

[English](2026-08-16-interactive-terminal-repl-demo-bundle.md) | 中文

## Problem

harness 已提供浏览器（`dsh web`）、单次运行（`dsh --profile headless`）和自动化（ACP、SDK）入口，但缺少面向人类的交互式终端聊天界面。想"为 harness 写一个 CLI"的新手只能手工逆向 headless 组合包和 readline 管线，仓库里也没有一个可运行的叶节点来演示由 stdin 驱动的长驻进程内 agent。

## Decision

**新增演示组合包 `@deepseek-ai/dsh-repl-demo` 与可运行叶节点 `examples/repl-agent`。** 该包沿用 headless 组合包的双插件形态：`repl-startup` 从 launcher 提供的 `cmdlineArgs` 解析 `--resume` / `--model` 并发布 `replStartup` 服务；`repl-runner` 等待 Loader、通过核心注册表创建或恢复一个 Agent（使用 `installModelSelection`）、订阅 `session/event`、把 `assistant/chunk` 文本增量流式输出到 stdout，并把每个 stdin 行作为普通记录的 user 消息路由到 `agent.followup()`。`dsh-repl-demo` bin 启动叶节点的 `cordis.yml`，通过 `dsh-cmdline` 提供共享命令行与有界退出请求，并拥有进程生命周期（EOF、SIGTERM、Ctrl+C）。

叶节点组合 DeepSeek 适配器、`agent-default-model`、共享的 `agent-spine-demo`、JSONL 持久化、文件系统工具与上下文压缩。`--resume <sessionId>` 重载持久化会话；`--model` 在默认模型选择之上覆盖叶节点默认值。

`repl` 命名是有意为之。此包是 readline REPL 演示，不是终端 UI：它只渲染 assistant 文本并读取行，没有渲染器、raw-mode 终端控制或 PTY 所有权，因此不会重新引入[已删除的 TUI 包](../simplification/2026-08-04-remove-tui-package.zh.md)。早前的 `examples/tui-agent` 与 `packages/examples/tui-demo` 路径因[共享 base 配置决策](../simplification/2026-07-29-shared-base-config-overlays.zh.md)而被删除——它们是把产品应用伪装成 demo；本改动刻意避开这些名字。

## Alternatives considered

**为既有 `dsh` launcher 增加 `tui` profile。** 拒绝：profile 应用运行在 `dsh-base` 之上并要求在产品 launcher 中注册组合包，属于产品面。演示组合包加叶节点把改动限制在 `packages/examples` 与 `examples/`，与既有 acp/jsonrpc 演示模式及 `-demo` 非产品约定一致。

**基于 SDK client 构建进程外 REPL。** 拒绝：SDK 路径会另起 runtime 子进程并负责 JSON-RPC 帧；本需求要演示的是产品插件使用的进程内扩展面（`ctx.agents`、`session/event`、`followup`）。

**单个插件直接解析 argv。** 拒绝：会绕过 `dsh-cmdline` 和 headless 组合包确立的 startup-provider 模式，叶节点后续增加 flag 时也无法组合。

**将包命名为 `tui-demo`。** 拒绝：`tui` 与已删除的 TUI 产品面及已删除的 `packages/examples/tui-demo` 路径冲突；readline 前端不是终端 UI。

## Consequences

`pnpm run demo:repl`（或 `dsh-repl-demo examples/repl-agent/cordis.yml`）无需浏览器即可启动终端聊天会话。包与叶节点属于演示面：JSONL 持久化固定、回合进行中的输入会被忽略直到回合结束、工具调用不渲染——均已记录在包 README 的 Known Limitations 中。注册覆盖标准的演示包接线（`tsconfig.host.json`、`knip.json`、`examples/package.json`、根 `demo:repl` 脚本，以及 `@deepseek-ai/dsh-repl-demo/startup` 子路径的 tsconfig 路径映射，与 `dsh-headless/startup` 对应）。
