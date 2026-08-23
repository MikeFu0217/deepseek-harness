# 终端 UI

[English](terminal-ui.md) | 中文

来自 [`dsh-tui`](../../packages/ui/tui) 的交互式 pi-tui 终端前端。它渲染持久化会话 transcript、驱动一个配置好的 agent，并在不拥有 agent 生命周期的前提下提供键盘驱动的用户交互对话框。该面由 [`dsh-tui-app`](../../packages/bundle/tui-app) 组合包叠加在 [`dsh-base`](../../packages/bundle/base) 之上，是 `dsh` 默认模式。[恢复决策](../../.agents/notes/implemented/feature/2026-08-16-restore-interactive-terminal-tui-as-dsh-default.zh.md) 负责本次回归与 API 适配。

Source: [`packages/ui/tui/src/index.ts`](../../packages/ui/tui/src/index.ts)

## 服务

TUI 向挂载的树提供三个上下文服务。

### `ctx.tui` —— 终端扩展服务

插件拥有的模态覆盖层。同一时刻只显示一个覆盖层，按 FIFO 顺序；每个覆盖层是调用插件 fiber 的 effect，因此卸载会移除排队的工作或在清理落定前关闭可见工作。覆盖层状态不记录也不回放。

```ts public-api
/**
 * Optional terminal-local interaction service provided by one mounted TUI.
 *
 * The concrete provider retains pi-tui, focus, and terminal lifecycle state.
 * Plugins receive only effect-owned overlay sessions.
 */
declare abstract class TuiExtensionService extends Service {
  /** Exact agent driven by this terminal instance. */
  abstract readonly agent: Agent;

  /**
   * Queue an interactive overlay owned by the calling plugin fiber.
   *
   * The TUI displays one overlay at a time in FIFO order. Disposing the caller
   * removes a queued overlay or closes an active one before plugin teardown
   * settles. This live presentation is neither logged nor replayed.
   *
   * @param request - component factory, layout constraints, and cancellation.
   * @returns the effect-owned overlay session.
   * @throws when the TUI has begun shutting down.
   */
  abstract openOverlay(request: TuiOverlayRequest): TuiOverlaySession;
}
```

### `ctx.tuiPrompt` —— 提示符值注册表

TUI 模板渲染器消费的可变终端提示符值注册表。值是可信的呈现片段，可包含 ANSI 控制序列。

```ts type-equiv
/** One literal or variable token in a parsed TUI prompt template. */
type TuiPromptTemplateToken =
  | { readonly kind: 'literal'; readonly value: string }
  | { readonly kind: 'value'; readonly name: string }
```

### `ctx.tuiResumeHost` —— 恢复交接

由已交付 CLI 用于原子恢复交接的进程生命周期所有者：销毁当前应用，并在选中会话自己的工作区中用新运行时替换它。

```ts type-equiv
/** Process-lifecycle owner used by the shipped CLI for an atomic resume handoff. */
interface TuiResumeHost {
  /**
   * Dispose the current app and replace it with a runtime for `sessionId` in
   * `cwd`. Success does not return. A host may reject before it commits
   * teardown; after commit it owns fatal reporting and process exit.
   * @param sessionId - validated persisted session selected by the user.
   * @param cwd - the selected session's own workspace, which the replacement
   *   process must run in: process cwd, not the restored session header, is what
   *   filesystem and shell tools resolve against. It may differ from the current
   *   workspace, so a host that cannot enter it must reject before committing
   *   teardown.
   * @returns never — success replaces the process; failure is reported by the host.
   */
  handoff(sessionId: SessionId, cwd: string): Promise<never>
}
```

## Launcher 拥有的上下文值

launcher 可在树挂载前提供三个 boot 上下文值；缺失时行为回退到默认。

| 键 | 含义 |
|---|---|
| `mainSessionId` | `main` agent 会话由 launcher 选择的身份。 |
| `tuiGoodbyeMessage` | 终端释放退出时打印的行（对已交付 CLI 是 resume 命令）。 |
| `tuiInitialSkill` | 作为全新会话首个 user 回合自动调用的 skill。 |

<!-- BEGIN GENERATED cordis-surface (gen-cordis-catalog.ts) — do not edit between markers -->

<a id="cordis-surface"></a>

## Cordis API

Generated from source by `scripts/gen-cordis-catalog.ts` (verified fresh by `pnpm run verify-cordis-catalog` in doc-sync; regenerate with `pnpm run gen-cordis-catalog`) — the language sides differ only in locale-specific paired document paths. Signature blocks use a `ts cordis-catalog` fence and keep the original source JSDoc; dispatch modes are defined in the [primer](../cordis-primer.zh.md#dispatch-modes), and the framework-inherited `ctx` API lives in [cordis-api/inherited.md](../cordis-api/inherited.md).

<a id="ctxtui--tuiextensionservice-abstract-seam"></a>

### `ctx.tui` — `TuiExtensionService` (abstract seam)

Optional terminal-local interaction service provided by one mounted TUI.

The concrete provider retains pi-tui, focus, and terminal lifecycle state. Plugins receive only effect-owned overlay sessions.

```ts cordis-catalog
/**
 * Queue an interactive overlay owned by the calling plugin fiber.
 *
 * The TUI displays one overlay at a time in FIFO order. Disposing the caller
 * removes a queued overlay or closes an active one before plugin teardown
 * settles. This live presentation is neither logged nor replayed.
 *
 * @param request - component factory, layout constraints, and cancellation.
 * @returns the effect-owned overlay session.
 * @throws when the TUI has begun shutting down.
 */
abstract openOverlay(request: TuiOverlayRequest): TuiOverlaySession
```

Source: [`packages/ui/tui/src/index.ts`](../../packages/ui/tui/src/index.ts)

<a id="ctxtuiprompt--tuipromptservice"></a>

### `ctx.tuiPrompt` — `TuiPromptService`

Context-global mutable values interpolated by TUI theme prompt templates. A registration, mutation, or disposal schedules one coalesced notification to the renderer subscribed with TuiPromptService.subscribe, so a value that changes on its own schedule (not only in response to a UI event) still redraws. Notification is a direct in-service callback, not a Cordis event.

```ts cordis-catalog
/**
 * Register one globally unique template value under the calling Cordis effect.
 * @param name - Lowercase slash-separated template name.
 * @param initialValue - Initial trusted ANSI-capable fragment.
 * @returns A mutable handle whose disposal unregisters the name.
 */
register(name: string, initialValue?: string): TuiPromptValueHandle

/**
 * Read a registered fragment without evaluating plugin code.
 * @param name - Exact registered template name.
 * @returns The current fragment, or `undefined` when unknown or unavailable.
 */
get(name: string): string | undefined

/**
 * Observe registration and value changes. The listener runs after a coalesced
 * microtask following any burst of mutations; the renderer re-reads current
 * values on that callback. The subscription is owned by the calling Cordis
 * effect, so it is removed when the subscriber's fiber disposes; the returned
 * disposer removes it early. Listener failures are contained — a synchronous
 * throw or a rejected returned promise cannot starve the other observers.
 * @param listener - Invoked once per coalesced change burst. Delivery does
 *   not wait on a returned promise; its rejection is only observed and logged,
 *   never left unhandled, so an async listener cannot order later observers.
 * @returns A disposer that removes the subscription.
 */
subscribe(listener: () => unknown): TuiPromptUnsubscribe
```

Source: [`packages/ui/tui/src/prompt.ts`](../../packages/ui/tui/src/prompt.ts)

<a id="ctxtuiresumehost--tuiresumehost"></a>

### `ctx.tuiResumeHost` — `TuiResumeHost`

Process-lifecycle owner used by the shipped CLI for an atomic resume handoff.

```ts cordis-catalog
/**
 * Dispose the current app and replace it with a runtime for `sessionId` in
 * `cwd`. Success does not return. A host may reject before it commits
 * teardown; after commit it owns fatal reporting and process exit.
 * @param sessionId - validated persisted session selected by the user.
 * @param cwd - the selected session's own workspace, which the replacement
 *   process must run in: process cwd, not the restored session header, is what
 *   filesystem and shell tools resolve against. It may differ from the current
 *   workspace, so a host that cannot enter it must reject before committing
 *   teardown.
 * @returns never — success replaces the process; failure is reported by the host.
 */
handoff(sessionId: SessionId, cwd: string): Promise<never>
```

Types: [SessionId](core.zh.md)

Source: [`packages/ui/tui/src/runtime.ts`](../../packages/ui/tui/src/runtime.ts)
<!-- END GENERATED cordis-surface -->
