# @deepseek-ai/dsh-tui-app

[English](README.md) | 中文

dsh 终端面组合包：在 [`dsh-tui`](../../ui/tui/README.zh.md) 之上叠加的 [`dsh-base`](../base/README.zh.md) patch 层，外加 `tui-startup` 命令行提供方。这是 `dsh` 默认交互模式与 `dsh --profile tui` 背后的组合包。

## 组合

| 插件 | 角色 |
|---|---|
| `@deepseek-ai/dsh-base` | 共享核心：模型适配器、工具、持久化、权限、设置、凭证。 |
| `dsh-tui-app/startup` | 从 launcher 提供的命令行解析 `--resume <sessionId>`。 |
| `@deepseek-ai/dsh-tui` | pi-tui 聊天前端，由 `main` agent 驱动。 |
| `@deepseek-ai/dsh-session-query-sqlite` | `/resume` 与 `@session` 补全背后的派生查询索引（首次搜索时打开）。 |
| `@deepseek-ai/dsh-session-projection-cache` | 与 web 面共享的持久会话标题检查点。 |
| `@deepseek-ai/dsh-tool-ask-user` | 由 TUI 内联渲染的面向模型人工提问工具。 |

会话持久化保留在 base 行（`$DSH_HOME/sessions`），因此 TUI 与 web 面读写同一份会话语料：在一端开始的会话可在另一端恢复。

## 配置

组合包的 patch 覆盖 base 的 `agent-loop`（一个锚定到调用目录的 `main` agent）、`system-prompt`（编码 persona）、`tools`（native 呈现）与 `session-query-sqlite`（`openAt: first-search`）。它插入 `session-projection-cache`、`tui-prompt`、`tui-startup`、`tui`（`sessionId` 绑定到解析出的 `--resume` 身份，默认 `main`）与 `tool-ask-user`。

## Model Experience（模型体验）

间接通过 `dsh-base` 与 `dsh-tui` 体现；组合包本身不贡献提示词或工具。

#### KV Cache effect（KV 缓存影响）

无；组合包不添加请求前缀内容。

## 已知限制与待办工作

- **仅限 TTY**——组合包的 `tui` 行拒绝非 TTY 流；headless profile 服务于管道。
- **`main` agent 固定**——其他 agent id 需要 profile 覆盖。
