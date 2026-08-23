# @deepseek-ai/dsh-tui

[English](README.md) | 中文

DeepSeek Harness agent 的交互式终端前端，基于 [`@earendil-works/pi-tui`](https://www.npmjs.com/package/@earendil-works/pi-tui)。它要求 stdin 和 stdout 都是 TTY；非交互执行属于 `dsh --profile headless`。

本包只负责交互式终端呈现与输入。它注入 `agents`、`commands`、`llm`、`systemPrompt`、`tokenMeter`、`tools`、`userQuestions` 和 `tuiPrompt`，可选读取 `skills` 服务，然后驱动由外围组合创建或恢复的一个 agent。agent 生命周期、持久化和面向模型的 `ask_user_question` 工具仍是独立的组合条目。

终端启动成功后，本包提供终端本地的 `ctx.tui` 扩展服务，供插件打开 FIFO 排序的模态覆盖层。覆盖层状态不记录也不回放；组件代码可信，但必须通过 `host.display()` 传递不受信任的文本。

TUI 从会话日志重建恢复的历史，渲染 Markdown 响应与推理，把每个工具的 `presentCall` / `presentResult` 意图应用到终端、diff 或通用卡片，在编辑器上方保留常驻的 `todo/write` 计划，并内联呈现 `ctx.userQuestions` 问题。表面替换（压缩）绝不重写已渲染的 transcript：被遮蔽的对话保持可读，落地的检查点在其日志位置添加一行暗色 `… earlier context was compacted …` 标记。

输入 `@` 会搜索会话工作目录下的文件与目录；当挂载了 `ctx.sessionReferenceResolver` 时，同一菜单还提供会话候选，插入结构化的 `@[label](dsh-session:<payload>)` 引用。

agent 运行时，编辑器提交调用 `agent.steer()`；否则调用 `agent.followup()`。行首斜杠进入 `ctx.commands`：TUI 注册 `/help`、`/model`、`/clear`、`/details`、`/palette`、`/reload`、`/resume`、`/status` 和 `/exit` 作为 agent 作用域定义。Ctrl+C 或 Escape 取消正在运行的回合；Ctrl+O 循环工具卡片可见性；Ctrl+R 切换推理；Ctrl+L 重绘；空闲时 Ctrl+D 退出。

`/model` 以键盘选择器形式打开咨询性的 `ctx.llm` 目录，带过滤框与适配器公布的推理档位。`/resume` 通过会话查询服务打开全视口选择器，限定在当前工作区或全部工作区，并在可用时调用宿主拥有的 `TuiRuntime.handoffResume`，携带选中的会话 id 与工作区以进行原地进程替换。

## 配置

完整的 `TuiConfig`（呈现、对话框几何、文件搜索上限、主题）以及 `welcome`、`sessionId`（默认 `main`）、`initialSkill` 在 `src/config.ts` 中声明并由 Loader 校验。关键默认值：`showReasoning: true`、`maxToolOutputLines: 6`、工具呈现 `native`。

## 扩展点

- `ctx.tui`（`TuiExtensionService`）——插件拥有的模态覆盖层。
- `TuiRuntime`——终端、退出钩子、提示符／分支覆盖，以及可选的恢复交接。
- `TuiResumeHost`——`/resume` 的应用侧进程替换。

## Model Experience（模型体验）

间接通过 `dsh-agent-loop` 与叶节点的面向模型插件体现。每次编辑器提交通过 `followup()` 或 `steer()` 成为一条普通记录的 user 消息；提示词分段、工具 schema 与问题对话框属于各自的拥有包。当注册了面向模型的 `read` 工具时，TUI 添加一条固定系统提示词分段，告诉模型在需要 `@` 引用路径的内容时读取该文件。

#### KV Cache effect（KV 缓存影响）

按会话仅追加；TUI 自身不向请求前缀添加内容。

## 已知限制与待办工作

- **仅限 TTY**——启动前拒绝非 TTY 流；管道必须使用 headless profile。
- **终端状态是进程本地的**——实时 transcript 不持久化；恢复的会话从日志重建。
- **覆盖层状态不可回放**——插件覆盖层与问题只是实时呈现。
- **`/resume` 原地替换需要 `process.execve`**——缺失时会话可选但无法原地恢复。
