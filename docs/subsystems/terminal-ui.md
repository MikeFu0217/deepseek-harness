# Terminal UI

English | [中文](terminal-ui.zh.md)

The interactive pi-tui terminal front door from [`dsh-tui`](../../packages/ui/tui). It renders the durable session transcript, drives one configured agent, and provides keyboard-driven user-interaction dialogs without owning agent lifecycle. The surface is composed by the [`dsh-tui-app`](../../packages/bundle/tui-app) bundle over [`dsh-base`](../../packages/bundle/base) and is the default `dsh` mode. The [restore decision](../../.agents/notes/implemented/feature/2026-08-16-restore-interactive-terminal-tui-as-dsh-default.md) owns the reintroduction and API adaptation.

Source: [`packages/ui/tui/src/index.ts`](../../packages/ui/tui/src/index.ts)

## Services

The TUI provides three context services to the mounted tree.

### `ctx.tui` — the terminal extension service

Plugin-owned modal overlays. Only one overlay shows at a time in FIFO order; each overlay is an effect of the calling plugin fiber, so unload removes queued work or closes visible work before cleanup settles. Overlay state is not logged or replayed.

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

### `ctx.tuiPrompt` — the prompt-value registry

Mutable terminal-prompt value registry consumed by the TUI template renderer. Values are trusted presentation fragments and may contain ANSI control sequences.

```ts type-equiv
/** One literal or variable token in a parsed TUI prompt template. */
type TuiPromptTemplateToken =
  | { readonly kind: 'literal'; readonly value: string }
  | { readonly kind: 'value'; readonly name: string }
```

### `ctx.tuiResumeHost` — the resume handoff

Process-lifecycle owner used by the shipped CLI for an atomic resume handoff: dispose the current app and replace it with a runtime for the selected session in its own workspace.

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

## Launcher-owned context values

The launcher may provide three boot-context values before the tree mounts; absent ones leave behavior to defaults.

| Key | Meaning |
|---|---|
| `mainSessionId` | Launcher-chosen identity for the `main` agent's session. |
| `tuiGoodbyeMessage` | Line printed once the terminal is released on exit (for the shipped CLI, the resume command). |
| `tuiInitialSkill` | Skill to auto-invoke as the fresh session's first user turn. |

<!-- BEGIN GENERATED cordis-surface (gen-cordis-catalog.ts) — do not edit between markers -->

<a id="cordis-surface"></a>

## Cordis API

Generated from source by `scripts/gen-cordis-catalog.ts` (verified fresh by `pnpm run verify-cordis-catalog` in doc-sync; regenerate with `pnpm run gen-cordis-catalog`) — the language sides differ only in locale-specific paired document paths. Signature blocks use a `ts cordis-catalog` fence and keep the original source JSDoc; dispatch modes are defined in the [primer](../cordis-primer.md#dispatch-modes), and the framework-inherited `ctx` API lives in [cordis-api/inherited.md](../cordis-api/inherited.md).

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

Types: [SessionId](core.md)

Source: [`packages/ui/tui/src/runtime.ts`](../../packages/ui/tui/src/runtime.ts)
<!-- END GENERATED cordis-surface -->
