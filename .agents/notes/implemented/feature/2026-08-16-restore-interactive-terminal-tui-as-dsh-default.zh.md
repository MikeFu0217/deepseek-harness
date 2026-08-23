# Agent Note: Restore the interactive terminal TUI as the dsh default

Status: implemented

[English](2026-08-16-restore-interactive-terminal-tui-as-dsh-default.md) | 中文

## Problem

[TUI 删除决策](../simplification/2026-08-04-remove-tui-package.zh.md) 删除了 `@deepseek-ai/dsh-tui`，因为终端前端没有已交付的组合：隐式的 `dsh` 终端应用已经消失，包所宣传的接口没有任何东西在使用。它的复活条件很明确——具名产品或部署、明确的包边界、具体的交互提供方、组装生命周期与 transcript 验收。与此同时 `dsh` 只提供 `web`（浏览器）与 `headless`（单次运行）两种面，无参数的 `dsh` 直接报错。用户希望有一个 pi 风格的交互式终端聊天，并与 web 面共享会话。

## Decision

**`dsh-tui` 作为 `dsh` 默认面回归，由新的 `@deepseek-ai/dsh-tui-app` 组合包叠加在 `dsh-base` 之上。** 裸 `dsh` 启动 `tui` profile；`dsh web` 与 `dsh --profile headless` 不变。组合包新增 `tui-startup` 命令行提供方（`--resume <sessionId>`）、pi-tui 聊天前端、派生会话查询索引、会话标题投影缓存与内联 ask-user 工具。会话持久化保留在 base 行（`$DSH_HOME/sessions`），因此 TUI 与 web 读写同一份语料——在一端开始的会话可在另一端恢复。

恢复的包是适配到当前 API 的历史 pi-tui 前端：`installModelSelection` 取代已删除的 `installAgentLlmTarget`；`userQuestions` 取代 `userInteraction`；`agent/pre-step` waterfall 与 `agent/inbox/*` payload 事件取代已删除的 `agent/prompt-submit`；`compaction/start`/`compaction/end` 取代 `compact/start`/`compact/end`；已删除的 `steering/message` 事件并入 `user/message`；`turn/end` 的 error reason 携带结构化 `LlmFailure`。同时恢复 `@earendil-works/pi-tui@0.80.7` patch，提供 TUI 需要的编辑器提示符与框架 API。

## Alternatives considered

**保持无参数 `dsh` 报错，新增 `dsh tui` 子命令。** 拒绝：需求是默认交互面，历史上默认 TUI 的行为正是用户所记得的。

**全新写一个最小 TUI，而非恢复历史包。** 拒绝：历史前端已用 markdown、diff、对话框、`/resume`、token 统计与终端状态快照满足"具体交互提供方"门槛；重写会丢弃这份已被接受的界面。

**通过 SDK 以进程外方式路由 TUI。** 拒绝：需求是与 web 共享语料的进程内产品面，而非独立运行时。

## Consequences

`dsh`（裸命令）启动全屏 pi-tui 聊天；`dsh --resume <id>` 恢复持久化会话；`dsh web` 与 headless 保持。TUI 与 web 共享 `$DSH_HOME/sessions`，会话可跨面。就终端前端而言，[TUI 删除决策](../simplification/2026-08-04-remove-tui-package.zh.md) 已被取代：具名部署、包边界、交互提供方与组装冒烟（keyless tui-profile 启动 + startup 提供方测试）现已齐备。被删除包的历史 notes 保持归档冻结，不构成恢复面的权威。`pi-tui` 作为 patched 依赖回归；patch 按 vendoring 政策存放在 `patches/`。
